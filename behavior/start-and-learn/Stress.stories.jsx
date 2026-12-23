/**
 * Throwaway stories for the stress test (#4246). Not part of the product: copy this file into
 * `design-system/src/screens/training/` of a scratch checkout and build Storybook there (see README.md).
 *
 * `window.stress` lets a script hold, fail or reorder replies and change props while the page is open:
 *   stress.calls            every AI feedback request: { answer, resolve(feedback), reject(error) }
 *   stress.log              every callback the page made: [name, ...args]
 *   stress.set({ ... })     changes props on the open page
 */
import React, { useEffect, useState } from 'react';

import { Field as UiSdkField } from '@ui-sdk/react/field';
import { Textarea as UiSdkTextarea } from '@ui-sdk/react/textarea';
import { TextArea, TextField } from '@/components';
import BeforeYouStartPage from '@/flows/login/BeforeYouStartPage.jsx';
import DemoPage from '@/flows/login/DemoPage.jsx';
import LoginFlow from '@/flows/login/LoginFlow.jsx';
import LoginView from '@/flows/login/LoginView.jsx';
import ClipsPage from '@/flows/training/clips/ClipsPage.jsx';
import { CLIPS } from '@/flows/training/clips/fixtures.js';
import LessonsFlow from '@/flows/training/lessons/LessonsFlow.jsx';
import LessonsPage from '@/flows/training/lessons/LessonsPage.jsx';
import LessonView from '@/flows/training/lessons/LessonView.jsx';
import { ASSIGNED_16_ASSIGNED, JOURNEY_ASSIGNED, JOURNEY_LESSONS, SKILL_GROUPS, TUTOR } from '@/flows/training/lessons/fixtures.js';
import { DRAWN_ANSWER, DRAWN_CHECK_YOURSELF_QUESTION, DRAWN_LESSON, JOURNEY_LESSON_CONTENT } from '@/flows/training/lessons/lessonFixtures.js';
import OnboardingFlow from '@/flows/training/onboarding/OnboardingFlow.jsx';
import OnboardingModuleView from '@/flows/training/onboarding/OnboardingModuleView.jsx';
import OnboardingPage from '@/flows/training/onboarding/OnboardingPage.jsx';
import { HELPING_STUDENTS, MODULE_CONTENT, PROFILE_LIVE } from '@/flows/training/onboarding/moduleFixtures.js';

const stress = { calls: [], log: [], set: () => {} };
if (typeof window !== 'undefined') window.stress = stress;

const heard = (...names) => Object.fromEntries(names.map((name) => [name, (...args) => { stress.log.push([name, ...args.filter((a) => typeof a !== 'object' || a === null || !a.nativeEvent)]); }]));

/** Holds a story's props so a script can change them with `stress.set`. */
const Live = ({ of: Part, start }) => {
    const [props, setProps] = useState(start);
    useEffect(() => { stress.set = (patch) => setProps((all) => ({ ...all, ...patch })); }, []);
    return <div style={{ blockSize: '100vh' }}><Part {...props} /></div>;
};
// eslint-disable-next-line react/prop-types
const live = (of, start) => ({ render: () => <Live of={of} start={start} /> });

export default {
    title: 'Stress/Start and learn',
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true, a11y: { disable: true } },
};

/** Lessons and a lesson. AI feedback waits until a script answers it. */
export const Lessons = live(LessonsFlow, {
    lessons: JOURNEY_LESSONS,
    assigned: JOURNEY_ASSIGNED,
    groups: SKILL_GROUPS,
    account: TUTOR,
    lessonContent: JOURNEY_LESSON_CONTENT,
    defaultAnswer: DRAWN_ANSWER,
    getFeedback: (answer) => new Promise((resolve, reject) => { stress.calls.push({ answer, resolve, reject }); }),
    ...heard('onDone', 'onExit', 'onLessonUnavailable', 'onFeedbackError'),
});

/** The same, where the lesson's third and fourth sections are both written questions. */
export const LessonsTwoQuestions = live(LessonsFlow, {
    ...(() => {
        const id = 'using-motivational-strategies';
        const content = JOURNEY_LESSON_CONTENT[id];
        const drawn = content.questions['try-it-why-do-we-even-need-this'];
        return {
            lessonContent: {
                ...JOURNEY_LESSON_CONTENT,
                [id]: {
                    ...content,
                    questions: {
                        ...content.questions,
                        'try-it-a-student-who-gives-up': { ...drawn, id: 'second', title: 'What would you say to a student who gives up?', sectionTitle: 'Try it: a student who gives up', sectionMeta: 'Section 4 of 5' },
                        'wrap-up': { ...DRAWN_CHECK_YOURSELF_QUESTION, sectionTitle: 'Wrap-up', sectionMeta: 'Section 5 of 5' },
                    },
                },
            },
        };
    })(),
    lessons: JOURNEY_LESSONS,
    assigned: JOURNEY_ASSIGNED,
    groups: SKILL_GROUPS,
    account: TUTOR,
    defaultAnswer: DRAWN_ANSWER,
    getFeedback: (answer) => new Promise((resolve, reject) => { stress.calls.push({ answer, resolve, reject }); }),
    ...heard('onDone', 'onExit', 'onLessonUnavailable', 'onFeedbackError'),
});

/** Three hundred lessons, sixteen assigned, and one very long title. */
export const LessonsMany = live(LessonsPage, {
    lessons: Array.from({ length: 300 }, (_, i) => ({
        ...JOURNEY_LESSONS[i % JOURNEY_LESSONS.length],
        id: `many-${i}`,
        title: i === 1 ? 'Responding when a student says they have never been good at fractions and would rather do anything else today' : `${JOURNEY_LESSONS[i % JOURNEY_LESSONS.length].title} ${i}`,
        status: i % 3 ? 'todo' : 'done',
        progress: undefined,
    })),
    assigned: ASSIGNED_16_ASSIGNED,
    groups: SKILL_GROUPS,
    account: TUTOR,
    ...heard('onResume', 'onStart', 'onOpenLesson', 'onFilterChange'),
});

/** Onboarding with content for the current module and the next one, so Start next module opens. */
export const Onboarding = live(OnboardingFlow, {
    moduleContent: {
        ...MODULE_CONTENT,
        [HELPING_STUDENTS.next.id]: { ...HELPING_STUDENTS, id: HELPING_STUDENTS.next.id, number: HELPING_STUDENTS.number + 1, title: HELPING_STUDENTS.next.title, next: null },
    },
    profile: PROFILE_LIVE,
    ...heard('onExit', 'onModuleUnavailable'),
});

/** The log-in Flow. */
export const Login = live(LoginFlow, { email: 'jordan.diaz@example.edu', firstName: 'Jordan', ...heard('onDone') });

/** The log-in page alone, for a slow provider. */
export const LoginSlow = live(LoginView, { email: 'jordan.diaz@example.edu', ...heard('onGoogle', 'onClever', 'onDemo', 'onDismissNotice') });

/** Before you start alone, for a slow or failed save. */
export const Agreements = live(BeforeYouStartPage, { firstName: 'Jordan', ...heard('onSubmit', 'onDismissFailed') });

/** Try a demo alone: Continue is heard, and nothing opens. */
export const Demo = live(DemoPage, heard('onContinue', 'onBack'));

/** Four hundred clips. */
export const ClipsMany = live(ClipsPage, {
    clips: Array.from({ length: 400 }, (_, i) => ({ ...CLIPS[i % CLIPS.length], id: `clip-${i}`, title: `${CLIPS[i % CLIPS.length].title} ${i}` })),
    ...heard('onSuggest', 'onOpenClip', 'onOpenLessons', 'onRetry'),
});

/** A lesson and a module alone, for a slow or failed load, and the Onboarding page in every state. */
export const LessonLoad = live(LessonView, { lesson: DRAWN_LESSON, status: 'error', ...heard('onRetry') });
export const ModuleLoad = live(OnboardingModuleView, { module: HELPING_STUDENTS, profile: PROFILE_LIVE, status: 'error', ...heard('onRetry') });
export const OnboardingPageAlone = live(OnboardingPage, { state: 'modules', ...heard('onOpenModule', 'onContinueModule', 'onOpenLesson', 'onStartLesson', 'onPickFirstSession', 'onStartLeadModule') });

/** The same controlled box in every wiring, for fast typing: the browser's, ui-sdk's alone and in its Field, and PLUS's. */
const Boxes = () => {
    const [v, set] = useState({ plain: '', sdk: '', both: '', infield: '', area: '', areavalue: '', field: '', own: '' });
    const put = (key) => (e) => set((all) => ({ ...all, [key]: e.target.value }));
    return (
        <div>
            <h1>Boxes</h1>
            <textarea aria-label="plain" value={v.plain} onChange={put('plain')} />
            <UiSdkTextarea aria-label="sdk" value={v.sdk} onChange={put('sdk')} />
            <UiSdkTextarea aria-label="both" value={v.both} onChange={put('both')} onValueChange={() => {}} />
            <UiSdkField><UiSdkTextarea aria-label="infield" value={v.infield} onChange={put('infield')} /></UiSdkField>
            <TextArea label="areavalue" value={v.areavalue} onValueChange={(next) => set((all) => ({ ...all, areavalue: next }))} />
            <TextArea label="area" value={v.area} onChange={put('area')} />
            <TextField label="field" value={v.field} onChange={put('field')} />
            <TextArea label="own" />
            <UiSdkTextarea aria-label="sdkvalue" value={v.own} onValueChange={(next) => set((all) => ({ ...all, own: next }))} />
        </div>
    );
};
export const TextBoxes = { render: () => <Boxes /> };
