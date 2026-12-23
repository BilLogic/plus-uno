import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { deriveLessonsCount } from './LessonsPage.jsx';
import { useLessonSession } from './useLessonSession.js';

const section = (id, done = false) => ({ id, title: id, done });
const question = (id) => ({ id, title: `${id}?` });

/** Two lessons: `partway` is two sections in with both questions open; `fresh` was never opened. */
const CONTENT = {
    partway: {
        lesson: { id: 'partway', title: 'Partway', sections: [section('one', true), section('two', true), section('three'), section('four'), section('five')], currentSectionId: 'three' },
        questions: { two: question('two'), three: question('three'), four: question('four') },
        doneFeedback: { whatYouDidWell: 'Sample feedback' },
        doneRating: 'helpful',
    },
    fresh: {
        lesson: { id: 'fresh', title: 'Fresh', sections: [section('alpha'), section('beta'), section('gamma')] },
        questions: { alpha: question('alpha'), beta: question('beta') },
    },
};
const LESSONS = [
    { id: 'partway', status: 'in-progress', minutes: 14, progress: 40, timeLeft: 'about 9 min left', source: 'From your November feedback' },
    { id: 'fresh', status: null, minutes: 12 },
];
const ASSIGNED = [{ id: 'fresh', source: 'Assigned by Sam R. · Nov 17' }];

const feedback = (text) => ({ whatYouDidWell: text });

/** The hook with replies the test sends itself, in any order. */
const setUp = (props = {}) => {
    const asked = [];
    const onFeedbackError = vi.fn();
    const getFeedback = (answer) => new Promise((resolve, reject) => { asked.push({ answer, resolve, reject }); });
    const hook = renderHook((changed) => useLessonSession({
        lessons: LESSONS, assigned: ASSIGNED, lessonContent: CONTENT, defaultAnswer: 'sample words', getFeedback, onFeedbackError, ...props, ...changed,
    }));
    const now = () => hook.result.current;
    return {
        asked,
        onFeedbackError,
        now,
        rerender: hook.rerender,
        run: (name, ...args) => act(async () => { now()[name](...args); }),
        reply: (at, text) => act(async () => { asked[at].resolve(feedback(text)); }),
        fail: (at) => act(async () => { asked[at].reject(new Error('offline')); }),
    };
};

const shown = ({ activeSectionId, currentAnswer, currentFeedbackStatus, currentFeedback, currentFeedbackUsed }) => (
    [activeSectionId, currentAnswer, currentFeedbackStatus, currentFeedback?.whatYouDidWell ?? null, currentFeedbackUsed]
);

describe('useLessonSession: replies from AI', () => {
    it('lands two replies on their own questions when they come back out of order', async () => {
        const { now, run, reply } = setUp();
        await run('openLesson', 'partway');
        await run('handleAnswerChange', 'about three');
        await run('handleGetFeedback', 'about three');
        await run('handleBack');
        await run('handleAnswerChange', 'about two');
        await run('handleGetFeedback', 'about two');

        await reply(1, 'for two');
        expect(shown(now())).toEqual(['two', 'about two', 'shown', 'for two', 1]);
        await reply(0, 'for three');
        expect(shown(now())).toEqual(['two', 'about two', 'shown', 'for two', 1]);
        await run('handleOpenSection', 'three');
        expect(shown(now())).toEqual(['three', 'about three', 'shown', 'for three', 1]);
    });

    it('never lands a reply on another lesson', async () => {
        const { now, run, reply } = setUp();
        await run('openLesson', 'partway');
        await run('handleGetFeedback', 'sample words');
        await run('handleSaveAndExit');
        await run('openLesson', 'fresh');
        await run('handleAnswerChange', 'about alpha');
        await run('handleGetFeedback', 'about alpha');

        await reply(1, 'for alpha');
        await reply(0, 'for three');
        expect(shown(now())).toEqual(['alpha', 'about alpha', 'shown', 'for alpha', 1]);
        await run('openLesson', 'partway');
        expect(shown(now())).toEqual(['three', 'sample words', 'shown', 'for three', 1]);
    });

    it('keeps waiting when the tutor moves between questions and back before the reply', async () => {
        const { now, run, reply } = setUp();
        await run('openLesson', 'partway');
        await run('handleGetFeedback', 'sample words');
        await run('handleBack');
        await run('handleOpenSection', 'three');
        expect(now().currentFeedbackStatus).toBe('reading');
        await reply(0, 'for three');
        expect(now().currentFeedbackStatus).toBe('shown');
    });

    it('ends the wait when the lesson opens again: the answer is ready to edit, and the old reply or failure changes nothing', async () => {
        const { now, run, reply, fail, onFeedbackError } = setUp();
        await run('openLesson', 'partway');
        await run('handleGetFeedback', 'sample words');
        await run('handleBack');
        await run('handleGetFeedback', 'about two');
        await run('handleSaveAndExit');
        await run('openLesson', 'partway');
        // Every question of the lesson is free, not only the one in view
        expect(shown(now())).toEqual(['two', '', 'idle', null, 0]);
        await run('handleOpenSection', 'three');
        expect(shown(now())).toEqual(['three', 'sample words', 'idle', null, 0]);

        await run('handleAnswerChange', 'edited');
        await reply(0, 'very late');
        await fail(1);
        expect(shown(now())).toEqual(['three', 'edited', 'idle', null, 0]);
        expect(onFeedbackError).not.toHaveBeenCalled();

        // Asking again works, and only the new reply counts
        await run('handleGetFeedback', 'edited');
        await reply(2, 'for edited');
        expect(shown(now())).toEqual(['three', 'edited', 'shown', 'for edited', 1]);
    });

    it('keeps waiting in one lesson while another opens', async () => {
        const { now, run, reply } = setUp();
        await run('openLesson', 'partway');
        await run('handleGetFeedback', 'sample words');
        await run('handleExitToLessons');
        await run('openLesson', 'fresh');
        await reply(0, 'for three');
        await run('openLesson', 'partway');
        expect(shown(now())).toEqual(['three', 'sample words', 'shown', 'for three', 1]);
    });

    it('leaves the answer ready to edit, with nothing used, when the reply fails while the tutor is away', async () => {
        const { now, run, fail, onFeedbackError } = setUp();
        await run('openLesson', 'partway');
        await run('handleGetFeedback', 'sample words');
        await run('handleBack');
        await fail(0);
        expect(onFeedbackError).toHaveBeenCalledTimes(1);
        await run('handleOpenSection', 'three');
        expect(shown(now())).toEqual(['three', 'sample words', 'failed', null, 0]);
    });

    it('drops a reply that comes after the session is reset', async () => {
        const { now, run, reply } = setUp();
        await run('openLesson', 'partway');
        await run('handleGetFeedback', 'sample words');
        await run('resetSession');
        await run('openLesson', 'partway');
        await reply(0, 'from before');
        expect(shown(now())).toEqual(['three', 'sample words', 'idle', null, 0]);
    });
});

describe('useLessonSession: work kept by lesson', () => {
    it('brings back each lesson’s own answers, feedback, rating, finished sections and place', async () => {
        const { now, run, reply } = setUp();
        await run('openLesson', 'partway');
        await run('handleAnswerChange', 'my own words');
        await run('handleGetFeedback', 'my own words');
        await reply(0, 'for three');
        await run('handleSubmitRating', { rating: 'not-helpful', comment: 'Too long' });
        await run('handleNext');
        await run('handleSaveAndExit');

        await run('openLesson', 'fresh');
        await run('handleAnswerChange', 'about alpha');
        await run('handleSaveAndExit');

        await run('openLesson', 'partway');
        expect(now().activeSectionId).toBe('four');
        expect(now().sectionsList.map((s) => Boolean(s.done))).toEqual([true, true, true, false, false]);
        await run('handleBack');
        expect(shown(now())).toEqual(['three', 'my own words', 'rated', 'for three', 1]);
        expect(now().currentRating).toBe('not-helpful');

        await run('openLesson', 'fresh');
        expect(now().currentAnswer).toBe('about alpha');
    });

    it('reopens a finished lesson read-only on its first question, with what the tutor wrote and no feedback they never got', async () => {
        const { now, run } = setUp();
        await run('openLesson', 'partway');
        await run('handleAnswerChange', 'my own words');
        await run('handleNext');
        await run('handleAnswerChange', 'about four');
        await run('handleNext');
        await run('handleNext');
        expect(now().lessonsList[0]).toMatchObject({ status: 'done', progress: undefined, timeLeft: undefined });

        await run('openLesson', 'partway');
        expect(now().isReadOnly).toBe(true);
        expect(shown(now())).toEqual(['three', 'my own words', 'idle', null, 0]);
        await run('handleNext');
        expect(shown(now())).toEqual(['four', 'about four', 'idle', null, 0]);
    });

    it('shows feedback in a finished lesson only on the answer it was about', async () => {
        const finish = async (revised) => {
            const { now, run, reply } = setUp();
            await run('openLesson', 'partway');
            await run('handleGetFeedback', 'sample words');
            await reply(0, 'for three');
            await run('handleSubmitRating', { rating: 'helpful' });
            await run('handleRevise');
            await run('handleAnswerChange', revised);
            await run('handleNext');
            await run('handleNext');
            await run('handleNext');
            await run('openLesson', 'partway');
            return shown(now()).slice(1, 4);
        };
        expect(await finish('other words')).toEqual(['other words', 'idle', null]);
        expect(await finish('sample words')).toEqual(['sample words', 'idle', 'for three']);
    });

    it('shows its content’s sample answer and feedback for a lesson finished before this visit', async () => {
        const { now, run } = setUp({ lessons: [{ id: 'partway', status: 'done' }] });
        await run('openLesson', 'partway');
        expect(shown(now())).toEqual(['three', 'sample words', 'rated', 'Sample feedback', 1]);
        expect(now().currentRating).toBe('helpful');
    });

    it('moves the lists on as sections are finished, once each', async () => {
        const { now, run } = setUp();
        await run('openLesson', 'partway');
        await run('handleNext');
        expect(now().lessonsList[0]).toMatchObject({ status: 'in-progress', progress: 60, timeLeft: 'about 6 min left' });
        await run('handleBack');
        await run('handleNext');
        expect(now().lessonsList[0].progress).toBe(60);

        // An assigned lesson started here says who assigned it, and is counted once
        const before = deriveLessonsCount({ lessons: now().lessonsList.slice(1), assigned: now().assignedList });
        await run('openLesson', 'fresh');
        await run('handleNext');
        expect(now().lessonsList[1]).toMatchObject({ status: 'in-progress', progress: 33, timeLeft: 'about 8 min left', source: ASSIGNED[0].source });
        expect(deriveLessonsCount({ lessons: now().lessonsList.slice(1), assigned: now().assignedList })).toBe(before);
    });

    it('forgets everything on reset', async () => {
        const { now, run } = setUp();
        await run('openLesson', 'partway');
        await run('handleAnswerChange', 'my own words');
        await run('handleNext');
        await run('resetSession');
        expect(now().lessonsList).toEqual(LESSONS);
        await run('openLesson', 'partway');
        expect(shown(now())).toEqual(['three', 'sample words', 'idle', null, 0]);
    });
});

describe('useLessonSession: sections past the tutor’s answers', () => {
    it('are off with a reason, cannot be opened, and open one at a time', async () => {
        const { now, run } = setUp();
        await run('openLesson', 'partway');
        const off = () => now().sectionsList.filter((s) => s.disabled).map((s) => s.id);
        expect(off()).toEqual(['four', 'five']);
        expect(now().sectionsList[3].disabledText).toBe('Finish the earlier steps first.');
        await run('handleOpenSection', 'five');
        expect(now().activeSectionId).toBe('three');
        await run('handleNext');
        expect(off()).toEqual(['five']);
        await run('handleOpenSection', 'one');
        expect(off()).toEqual(['five']);
    });

    it('are all open in a finished lesson', async () => {
        const { now, run } = setUp({ lessons: [{ id: 'partway', status: 'done' }] });
        await run('openLesson', 'partway');
        expect(now().sectionsList.some((s) => s.disabled)).toBe(false);
    });
});

describe('useLessonSession: a save that fails', () => {
    it('is forgotten once the lesson is finished', async () => {
        const { now, run } = setUp({ saveOutcome: 'failure' });
        await run('openLesson', 'partway');
        await run('handleSaveAndExit');
        expect(now().saved).toBe(false);
        await run('handleNext');
        await run('handleNext');
        await run('handleNext');
        expect([now().saved, now().saveFailed]).toEqual([true, false]);
    });

    it('is told again each time, and Saved comes back only once a save works', async () => {
        const seen = [];
        const { result, rerender } = renderHook(({ saveOutcome }) => {
            const session = useLessonSession({ lessons: LESSONS, lessonContent: CONTENT, saveOutcome });
            seen.push(session.saveFailed);
            return session;
        }, { initialProps: { saveOutcome: 'failure' } });
        act(() => { result.current.openLesson('partway'); });
        expect(result.current.saved).toBe(true);

        act(() => { result.current.handleSaveAndExit(); });
        expect([result.current.saved, result.current.saveFailed]).toEqual([false, true]);
        seen.length = 0;
        act(() => { result.current.handleSaveAndExit(); });
        // Gone for a moment, then back as a new message
        expect(seen).toEqual([false, true]);
        expect(result.current.saved).toBe(false);

        // Another lesson is not blamed, and this one still is after leaving by the Sidebar
        act(() => { result.current.handleExitToLessons(); });
        act(() => { result.current.openLesson('fresh'); });
        expect([result.current.saved, result.current.saveFailed]).toEqual([true, false]);
        act(() => { result.current.openLesson('partway'); });
        expect([result.current.saved, result.current.saveFailed]).toEqual([false, true]);

        rerender({ saveOutcome: 'success' });
        act(() => { result.current.handleSaveAndExit(); });
        act(() => { result.current.openLesson('partway'); });
        expect([result.current.saved, result.current.saveFailed]).toEqual([true, false]);
    });
});
