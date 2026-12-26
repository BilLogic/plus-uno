import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { REFLECTION_SESSION } from '../fixtures.js';
import { escalationsOf } from './escalations.js';
import StudentsStep from './StudentsStep.jsx';
import * as stories from '@/screens/toolkit/reflection/Reflection.stories.jsx';

/**
 * Flows › Toolkit › Reflection › Students on jsdom: the screen opens on its own,
 * and every story in `Students.stories.jsx` that has a play (the happy path and
 * each drawn error or validation state) runs here as its own test. Then what
 * the confirmation names as sent on to the supervisor.
 */
// The canned AI work runs on a test clock: a tenth of a second, not seconds.
vi.mock('./StudentsStep.fixtures.js', async (original) => ({
    ...(await original()),
    TIMING: { tidyFixing: 100, tidyReview: 200, followUpRead: 50 },
}));

const composed = composeStories(stories);

// Each test walks the flow on jsdom; the stories ran under this limit before the test clock.
vi.setConfig({ testTimeout: 20000 });

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.Students.load();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Reflection › Students', () => {
    it('opens on its own', async () => {
        render(<composed.Students />);
        expect(await screen.findByRole('heading', { level: 1, name: 'How did each student do?' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (key.startsWith("Students") && Story.play) it(Story.storyName ?? key, async () => { await Story.run(); });
    }

    it('opens the editable step from the view with the submitted answers in place', async () => {
        const user = userEvent.setup();
        render(<composed.StudentsView />);
        await user.click(await screen.findByRole('button', { name: 'Edit reflection' }));
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Save changes' })));
        const iris = within(await screen.findByRole('region', { name: /^Iris Calloway/ }));
        expect(iris.getByRole('radio', { name: 'Needs support' })).toBeChecked();
        expect(iris.getByRole('radio', { name: 'Gave up quickly' })).toBeChecked();
        expect(iris.getByRole('checkbox', { name: 'No' })).toBeChecked();
        await user.click(screen.getByRole('button', { name: /^Mateo Brandt/ }));
        const mateo = within(await screen.findByRole('region', { name: /^Mateo Brandt/ }));
        expect(mateo.getByRole('radio', { name: 'Ahead of goal' })).toBeChecked();
        expect(mateo.getByRole('radio', { name: 'Went above and beyond' })).toBeChecked();
        expect(screen.queryByRole('button', { name: 'Edit reflection' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Save and exit' })).toBeInTheDocument();
        expect(screen.queryByText(/· due /), 'still a submitted reflection: no due line').toBeNull();
        await user.click(within(screen.getByRole('navigation', { name: 'Reflection steps' })).getByRole('button', { name: /Wrap-up/ }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Wrap-up' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Whole session/ })).toHaveAttribute('aria-expanded', 'true');
        expect(await screen.findByRole('radio', { name: 'Rate 2' }), 'Wrap-up holds its submitted answers').toBeChecked();
        expect(screen.getByRole('checkbox', { name: 'Tech friction' })).toBeChecked();
        expect(within(screen.getByRole('group', { name: /^Anything your supervisor should know about this session\?/ })).getByRole('checkbox', { name: 'No' })).toBeChecked();
        await user.click(screen.getByRole('button', { name: 'Save changes' }));
        expect(await screen.findByRole('button', { name: 'Edit reflection' }), 'Save changes finds no gaps and returns to the view').toBeInTheDocument();
        expect(screen.queryByRole('dialog', { name: 'Reflection submitted' })).toBeNull();
    });

    it("follows a gap summary link to the student's section and its header", async () => {
        const user = userEvent.setup();
        render(<composed.StudentsErrors />);
        await user.click(await screen.findByRole('link', { name: 'Wren: 3 questions left' }));
        const wrenHeader = screen.getByRole('button', { name: /^Wren Haddad/ });
        await waitFor(() => expect(wrenHeader).toHaveAttribute('aria-expanded', 'true'));
        await waitFor(() => expect(document.activeElement).toBe(wrenHeader));
        const wren = within(await screen.findByRole('region', { name: /^Wren Haddad/ }));
        expect(wren.getAllByText('Choose one')).toHaveLength(2);
        expect(wren.getAllByText('Select at least one option.')).toHaveLength(1);
    });

    it('opens the first student with a question left on every press of Next, and goes to that question', async () => {
        const user = userEvent.setup();
        render(<composed.StudentsErrors />);
        const mateo = await screen.findByRole('button', { name: /^Mateo Brandt/ });
        for (let press = 0; press < 2; press += 1) {
            await user.click(screen.getByRole('button', { name: /^Tobias/ }));
            await waitFor(() => expect(mateo).toHaveAttribute('aria-expanded', 'false'));
            await user.click(screen.getByRole('button', { name: 'Next: Wrap-up' }));
            expect(mateo).toHaveAttribute('aria-expanded', 'true');
            const panel = await screen.findByRole('region', { name: /^Mateo Brandt/ });
            await waitFor(() => expect(within(panel).getByText('Choose one').closest('fieldset')).toContainElement(document.activeElement));
        }
    });

    it('goes on to Wrap-up once the missing Other note is written', async () => {
        const user = userEvent.setup();
        render(<composed.StudentsErrorsOtherNote />);
        const iris = within(await screen.findByRole('region', { name: /^Iris Calloway/ }));
        await user.type(iris.getByRole('textbox', { name: 'Other, please specify' }), 'Switched to fractions halfway through.');
        await user.click(screen.getByRole('button', { name: 'Next: Wrap-up' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Wrap-up' })).toBeInTheDocument();
    });

    it('goes on to Wrap-up once what happened is said', async () => {
        const user = userEvent.setup();
        render(<composed.StudentsErrorsConcernDescription />);
        const iris = within(await screen.findByRole('region', { name: /^Iris Calloway/ }));
        await user.type(iris.getByRole('textbox', { name: 'What happened?' }), "Said it's loud at home and she isn't sleeping.");
        await user.click(screen.getByRole('button', { name: 'Next: Wrap-up' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Wrap-up' })).toBeInTheDocument();
    });

    it('writes the first follow-up after reading its sources, then takes an answer', async () => {
        const user = userEvent.setup();
        render(<composed.Students />);
        const iris = within(await screen.findByRole('region', { name: /^Iris Calloway/ }));
        await user.click(iris.getByRole('radio', { name: 'Needs support' }));
        await user.click(iris.getByRole('radio', { name: 'Gave up quickly' }));
        const block = within(iris.getByRole('group', { name: 'AI question about Iris' }));
        expect(block.getByText('Your notes on Iris')).toBeInTheDocument();
        expect(block.queryByRole('textbox')).toBeNull();
        const answer = await block.findByRole('textbox', { name: /What do you think is getting in her way\? \(optional\)/ }, { timeout: 5000 });
        await user.type(answer, 'She writes it all out first, then runs out of time.');
        expect(answer).toHaveValue('She writes it all out first, then runs out of time.');
    });

    it("shows an option's definition while its radio has keyboard focus", async () => {
        const user = userEvent.setup();
        render(<composed.Students />);
        const iris = within(await screen.findByRole('region', { name: /^Iris Calloway/ }));
        expect(iris.getByRole('group', { name: 'Session note' })).toHaveAccessibleDescription('Fellow tutors and supervisors can read this note and see who wrote it.');
        iris.getByRole('textbox', { name: /Session note/ }).focus();
        await user.tab();
        await user.tab();
        expect(document.activeElement).toBe(iris.getByRole('radio', { name: 'Ahead of goal' }));
        expect(await screen.findByRole('tooltip', { name: 'Finished the weekly goal early or exceeded it.' })).toBeInTheDocument();
        await user.keyboard('{ArrowRight}');
        expect(await screen.findByRole('tooltip', { name: 'Progressing as planned toward the weekly goal.' })).toBeInTheDocument();
    });

    it('shows no definition for an option without one, and the right one for its neighbor', async () => {
        const user = userEvent.setup();
        render(<composed.Students />);
        const iris = within(await screen.findByRole('region', { name: /^Iris Calloway/ }));
        iris.getByRole('radio', { name: 'Went above and beyond' }).focus();
        await user.tab();
        expect(document.activeElement).toBe(iris.getByRole('checkbox', { name: 'No' }));
        await new Promise((resolve) => { setTimeout(resolve, 50); });
        expect(screen.queryByRole('tooltip', { name: "A concern about the student's behavior." })).toBeNull();
        await user.tab();
        expect(document.activeElement).toBe(iris.getByRole('checkbox', { name: 'Behavioral concern' }));
        expect(await screen.findByRole('tooltip', { name: "A concern about the student's behavior." })).toBeInTheDocument();
    });

    it("follows a summary link only in its own flow", async () => {
        const user = userEvent.setup();
        const first = render(<composed.StudentsErrors />);
        const second = render(<composed.StudentsErrors />);
        const inFirst = within(first.container);
        const inSecond = within(second.container);
        await user.click(await inFirst.findByRole('link', { name: 'Wren: 3 questions left' }));
        await waitFor(() => expect(inFirst.getByRole('button', { name: /^Wren Haddad/ })).toHaveAttribute('aria-expanded', 'true'));
        expect(inSecond.getByRole('button', { name: /^Wren Haddad/ })).toHaveAttribute('aria-expanded', 'false');
        expect(inSecond.getByRole('button', { name: /^Mateo Brandt/ })).toHaveAttribute('aria-expanded', 'true');
    });

    it('hides what happened while no concern is raised, and brings it back with the concern', async () => {
        const user = userEvent.setup();
        render(<composed.StudentsErrorsConcernDescription />);
        const iris = within(await screen.findByRole('region', { name: /^Iris Calloway/ }));
        await user.type(iris.getByRole('textbox', { name: 'What happened?' }), 'Said it is loud at home.');
        await user.click(iris.getByRole('checkbox', { name: 'No' }));
        expect(iris.queryByRole('textbox', { name: 'What happened?' })).toBeNull();
        await user.click(iris.getByRole('checkbox', { name: 'Well-being concern' }));
        expect(iris.getByRole('textbox', { name: 'What happened?' })).toHaveValue('Said it is loud at home.');
    });

    it('returns to the note when Tidy up has nothing to fix', async () => {
        const user = userEvent.setup();
        render(<composed.Students />);
        await user.click(await screen.findByRole('button', { name: /^Mateo Brandt/ }));
        const mateo = within(await screen.findByRole('region', { name: /^Mateo Brandt/ }));
        await user.click(mateo.getByRole('button', { name: 'Tidy up' }));
        // Tidy up works, then finds nothing: the note comes back as written, no longer busy.
        await waitFor(() => expect(mateo.getByRole('textbox', { name: /Session note/ })).not.toHaveAttribute('aria-busy'));
        expect(mateo.getByRole('textbox', { name: /Session note/ })).toHaveValue('Finished early, so we tried a harder ratio problem.');
        expect(mateo.getByRole('button', { name: 'Tidy up' })).toBeInTheDocument();
        expect(mateo.queryByRole('group', { name: 'Session note, suggested changes' })).toBeNull();
    });

    it('starts a blank follow-up answer when a new Goal progress changes the question, and brings each answer back with its question', async () => {
        const user = userEvent.setup();
        render(<composed.StudentsMiddle />);
        const mateo = within(await screen.findByRole('region', { name: /^Mateo Brandt/ }));
        await user.click(mateo.getByRole('radio', { name: 'Ahead of goal' }));
        await user.click(mateo.getByRole('radio', { name: 'Consistent' }));
        const block = () => within(mateo.getByRole('group', { name: 'AI question about Mateo' }));
        await user.type(block().getByRole('textbox', { name: /What helped Mateo pull ahead this week\?/ }), 'A head start on ratios.');
        await user.click(mateo.getByRole('radio', { name: 'Needs support' }));
        const answer = block().getByRole('textbox', { name: /Where did Mateo first get stuck/ });
        expect(answer).toHaveValue('');
        await user.type(answer, 'Setting up the ratio.');
        await user.click(mateo.getByRole('radio', { name: 'Ahead of goal' }));
        expect(block().getByRole('textbox', { name: /What helped Mateo pull ahead this week\?/ })).toHaveValue('A head start on ratios.');
        await user.click(mateo.getByRole('radio', { name: 'Needs support' }));
        expect(block().getByRole('textbox', { name: /Where did Mateo first get stuck/ })).toHaveValue('Setting up the ratio.');
    });

    it('a last pick is ticked while its section folds', async () => {
        const user = userEvent.setup();
        render(<composed.Students />);
        const section = within(await screen.findByRole('region', { name: /^Iris Calloway/ }));
        await user.click(section.getByRole('radio', { name: 'On track' }));
        await user.click(section.getByRole('radio', { name: 'Consistent' }));
        const no = section.getByRole('checkbox', { name: 'No' });
        await user.click(no);
        expect(screen.getByRole('button', { name: /^Iris Calloway/ })).toHaveAttribute('aria-expanded', 'false');
        expect(no).toBeInTheDocument();
        expect(no).toBeChecked();
    });

    it('commits note changes only once when resolving Tidy up', async () => {
        const user = userEvent.setup();
        const onAnswersChange = vi.fn();
        render(
            <StudentsStep.Screen
                session={REFLECTION_SESSION}
                answers={{}}
                flowAnswers={{}}
                onAnswersChange={onAnswersChange}
            />,
        );
        const iris = within(await screen.findByRole('region', { name: /^Iris Calloway/ }));
        await user.click(iris.getByRole('button', { name: 'Tidy up' }));
        await iris.findByRole('group', { name: 'Session note, suggested changes' }, { timeout: 5000 });

        onAnswersChange.mockClear();
        await user.click(iris.getByRole('button', { name: 'Undo all' }));

        expect(onAnswersChange).toHaveBeenCalledTimes(1);
    });
});

describe('escalationsOf', () => {
    const concern = (choices, description = 'Said it is loud at home.') => ({ choices, description });

    it('names nothing when no concern was raised', () => {
        expect(escalationsOf({}, REFLECTION_SESSION)).toEqual([]);
        expect(escalationsOf({
            students: { concerns: { 'iris-calloway': concern(['No'], '') } },
        }, REFLECTION_SESSION)).toEqual([]);
    });

    it('names one student a concern was raised about', () => {
        expect(escalationsOf({
            students: { concerns: { 'iris-calloway': concern(['Well-being concern']) } },
        }, REFLECTION_SESSION)).toEqual(['Your escalation about Iris went to Sam R.']);
    });

    it('names two students in roster order', () => {
        expect(escalationsOf({
            students: { concerns: { 'tobias-kerr': concern(['Other concern']), 'iris-calloway': concern(['Behavioral concern']) } },
        }, REFLECTION_SESSION)).toEqual(['Your escalation about Iris and Tobias went to Sam R.']);
    });

    it('names three students joined with "and"', () => {
        expect(escalationsOf({
            students: {
                concerns: {
                    'iris-calloway': concern(['Behavioral concern']),
                    'mateo-brandt': concern(['Well-being concern']),
                    'tobias-kerr': concern(['Other concern']),
                },
            },
        }, REFLECTION_SESSION)).toEqual(['Your escalation about Iris and Mateo and Tobias went to Sam R.']);
    });

    it('leaves out a student marked absent after the concern was answered', () => {
        expect(escalationsOf({
            'session-information': { attendance: { 'iris-calloway': { attendance: 'Absent', engagement: null } } },
            students: { concerns: { 'iris-calloway': concern(['Well-being concern']) } },
        }, REFLECTION_SESSION)).toEqual([]);
    });

    it('counts a student only when a concern other than "No" was chosen', () => {
        expect(escalationsOf({
            students: { concerns: { 'iris-calloway': concern([], ''), 'mateo-brandt': concern(['Behavioral concern']) } },
        }, REFLECTION_SESSION)).toEqual(['Your escalation about Mateo went to Sam R.']);
    });

    it('says a Wrap-up concern about the session went too, after the students', () => {
        const wrapUp = { concern: { choices: ['School staff behavior'], description: 'The lead tutor joined late.' } };
        expect(escalationsOf({
            students: { concerns: { 'mateo-brandt': concern(['Behavioral concern']) } },
            'wrap-up': wrapUp,
        }, REFLECTION_SESSION)).toEqual(['Your escalation about Mateo went to Sam R.', 'Your concern about the session went to Sam R.']);
        expect(escalationsOf({ 'wrap-up': wrapUp }, REFLECTION_SESSION)).toEqual(['Your concern about the session went to Sam R.']);
        expect(escalationsOf({ 'wrap-up': { concern: { choices: ['No'], description: '' } } }, REFLECTION_SESSION)).toEqual([]);
    });

    it('names nothing for a session with no supervisor', () => {
        const flow = { students: { concerns: { 'iris-calloway': concern(['Well-being concern']) } } };
        expect(escalationsOf(flow, { ...REFLECTION_SESSION, supervisor: undefined })).toEqual([]);
        expect(escalationsOf(flow, { ...REFLECTION_SESSION, supervisor: { name: '' } })).toEqual([]);
        expect(escalationsOf(flow, undefined)).toEqual([]);
    });

    it('draws a student in the one color every person has in Session information and Students', async () => {
        render(<composed.SessionInformation />);
        await screen.findByRole('heading', { level: 1, name: 'Session information' });
        const infoRow = (name) => screen.getAllByTestId('session-info-student').find((el) => el.textContent.includes(name));
        expect(infoRow('Mateo Brandt').querySelector('.plus-avatar')).toHaveClass('plus-avatar--blue');
        expect(infoRow('Tobias Kerr').querySelector('.plus-avatar')).toHaveClass('plus-avatar--blue');

        cleanup();
        render(<composed.Students />);
        await screen.findByRole('heading', { level: 1, name: 'How did each student do?' });
        const stepHeader = (name) => screen.getByRole('button', { name: new RegExp(`^${name}`) });
        expect(stepHeader('Mateo Brandt').querySelector('.plus-avatar')).toHaveClass('plus-avatar--blue');
        expect(stepHeader('Tobias Kerr').querySelector('.plus-avatar')).toHaveClass('plus-avatar--blue');
    });
});
