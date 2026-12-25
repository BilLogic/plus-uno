import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * The shell's side of the step contract (`steps.js`), with stand-in steps: a
 * step's gaps hold Next, show the summary and move focus to the first marked field, a gap on another step sends
 * Submit there, a story can open with gaps marked, Saved shows once an answer
 * changes, `titleAside` sits beside the title, and a submitted reflection
 * opens read-only only on a step with a `View`. The real steps' own states
 * are tested in their stories.
 */
const stand = vi.hoisted(() => ({
    noteDone: false,
    sessionGaps: null,
    wrapUpGaps: null,
    contexts: [],
}));

vi.mock('./SessionInformationStep.jsx', () => ({
    default: {
        id: 'session-information',
        label: 'Session information',
        title: 'Session information',
        help: '',
        initialAnswers: () => ({ attached: false }),
        Screen: ({ answers, onAnswersChange, showErrors }) => (
            <div>
                <button type="button" id="recording-zone" aria-invalid={(showErrors && !answers.attached) || undefined} onClick={() => onAnswersChange({ attached: true })}>
                    {answers.attached ? 'Attached' : 'Attach the recording'}
                </button>
                <input id="extra-field" aria-label="Extra field" />
            </div>
        ),
        validate: (answers, context) => {
            stand.contexts.push(context);
            if (stand.sessionGaps) return stand.sessionGaps(answers, context);
            return answers.attached ? [] : [{ id: 'recording-zone', label: 'Recording: attach the Zoom recording' }];
        },
    },
}));

vi.mock('./StudentsStep.jsx', () => ({
    default: {
        id: 'students',
        label: 'Students',
        title: 'How did each student do?',
        titleAside: <span>Who sees what</span>,
        help: '',
        Screen: () => <input aria-label="A student's answer" />,
        View: () => <p>The submitted answers</p>,
        validate: () => [],
    },
}));

vi.mock('./WrapUpStep.jsx', () => ({
    default: {
        id: 'wrap-up',
        label: 'Wrap-up',
        title: 'Wrap-up',
        help: '',
        Screen: () => null,
        validate: (answers, context) => {
            stand.contexts.push(context);
            if (stand.wrapUpGaps) return stand.wrapUpGaps(answers, context);
            const { flowAnswers } = context ?? {};
            return [
                ...(stand.noteDone ? [] : [{ id: 'whole-session', label: 'Whole session: 1 question left' }]),
                ...(flowAnswers?.['session-information']?.attached ? [] : [{ id: 'recording-zone', label: 'Recording: attach the Zoom recording', step: 'session-information' }]),
            ];
        },
    },
}));

const { default: ReflectionFlow } = await import('./ReflectionFlow.jsx');
const { REFLECTION_SESSION } = await import('../fixtures.js');

afterEach(() => {
    cleanup();
    stand.noteDone = false;
    stand.sessionGaps = null;
    stand.wrapUpGaps = null;
    stand.contexts = [];
});

const title = (name) => screen.findByRole('heading', { level: 1, name });

describe('ReflectionFlow, the shell', () => {
    it('holds Next on a step with gaps, names them and moves focus to the first', async () => {
        const user = userEvent.setup();
        render(<ReflectionFlow />);
        await title('Session information');
        expect(screen.queryByRole('alert')).toBeNull();

        await user.click(screen.getByRole('button', { name: 'Next: Students' }));
        const summary = await screen.findByRole('alert');
        expect(summary).toHaveTextContent('Fix 1 thing to continue');
        const recording = screen.getByRole('button', { name: 'Attach the recording' });
        await waitFor(() => expect(recording).toHaveFocus());
        expect(screen.getByRole('heading', { level: 1, name: 'Session information' })).toBeInTheDocument();

        screen.getByRole('textbox', { name: 'Extra field' }).focus();
        await user.click(within(summary).getByRole('link', { name: 'Recording: attach the Zoom recording' }));
        await waitFor(() => expect(recording).toHaveFocus());
    });

    it('a gap with summary: false blocks Next and shows no alert, and focus goes to the field', async () => {
        const user = userEvent.setup();
        stand.sessionGaps = () => [{ id: 'recording-zone', summary: false }];
        render(<ReflectionFlow />);
        await title('Session information');

        await user.click(screen.getByRole('button', { name: 'Next: Students' }));
        expect(screen.getByRole('heading', { level: 1, name: 'Session information' })).toBeInTheDocument();
        expect(screen.queryByRole('alert')).toBeNull();
        await waitFor(() => expect(screen.getByRole('button', { name: 'Attach the recording' })).toHaveFocus());
    });

    it('submitTried is false in validate\'s context before a failed Submit and true after', async () => {
        const user = userEvent.setup();
        render(<ReflectionFlow initialScreen="wrap-up" />);
        await title('Wrap-up');

        expect(stand.contexts.every((c) => c?.submitTried === false)).toBe(true);

        await user.click(screen.getByRole('button', { name: 'Submit' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Answer 1 question to submit');
        expect(stand.contexts[0]?.submitTried).toBe(false);
        expect(stand.contexts.at(-1)?.submitTried).toBe(true);
    });

    it('a mix of summary and no-summary gaps counts only the summary ones in the title', async () => {
        const user = userEvent.setup();
        stand.sessionGaps = () => [
            { id: 'recording-zone', summary: false },
            { id: 'extra-field', label: 'Extra: fill this in' },
        ];
        render(<ReflectionFlow />);
        await title('Session information');

        await user.click(screen.getByRole('button', { name: 'Next: Students' }));
        const summary = await screen.findByRole('alert');
        expect(summary).toHaveTextContent('Fix 1 thing to continue');
        expect(within(summary).getByRole('link', { name: 'Extra: fill this in' })).toBeInTheDocument();
        expect(within(summary).queryByRole('link', { name: /recording/i })).toBeNull();
    });

    it('sends Submit to the step a gap names once the shown step has none', async () => {
        const user = userEvent.setup();
        render(<ReflectionFlow initialScreen="wrap-up" />);
        await title('Wrap-up');

        await user.click(screen.getByRole('button', { name: 'Submit' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Answer 1 question to submit');
        expect(screen.getByRole('alert')).toHaveTextContent('Whole session: 1 question left');
        expect(screen.getByRole('alert')).not.toHaveTextContent('Recording');

        stand.noteDone = true;
        await user.click(screen.getByRole('button', { name: 'Submit' }));
        await title('Session information');
        expect(await screen.findByRole('alert')).toHaveTextContent('Recording: attach the Zoom recording');
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('adds a session that is not among today\'s to the switcher, and selects it', async () => {
        const session = { ...REFLECTION_SESSION, id: 'lincoln-middle-wed-nov-18', startLabel: 'Wed Nov 18 3:30' };
        render(<ReflectionFlow session={session} />);
        await title('Session information');
        expect(screen.getByRole('button', { name: /^Switch session: / }))
            .toHaveAccessibleName('Switch session: Ms. Whitaker · Wed Nov 18 3:30');
    });

    it('opens with gaps marked when a story asks', async () => {
        render(<ReflectionFlow initialTried={['session-information']} />);
        expect(await screen.findByRole('alert')).toHaveTextContent('Fix 1 thing to continue');
    });

    it('shows Saved once an answer changes, beside Save and exit', async () => {
        const user = userEvent.setup();
        render(<ReflectionFlow />);
        await title('Session information');
        expect(screen.queryByText('Saved')).toBeNull();
        await user.click(screen.getByRole('button', { name: 'Attach the recording' }));
        expect(screen.getByRole('status')).toHaveTextContent('Saved');
    });

    it('reports the draft to a host as it changes: the screen and the answers, not on opening', async () => {
        const user = userEvent.setup();
        const onDraftChange = vi.fn();
        render(<ReflectionFlow onDraftChange={onDraftChange} />);
        await title('Session information');
        expect(onDraftChange).not.toHaveBeenCalled();

        await user.click(screen.getByRole('button', { name: 'Attach the recording' }));
        expect(onDraftChange).toHaveBeenLastCalledWith({
            screen: 'session-information',
            answers: expect.objectContaining({ 'session-information': { attached: true } }),
        });

        await user.click(screen.getByRole('button', { name: 'Next: Students' }));
        await title('How did each student do?');
        expect(onDraftChange).toHaveBeenLastCalledWith(expect.objectContaining({ screen: 'students' }));
    });

    it('draws a step\'s titleAside beside its title, and Back to Reflections when opened from there', async () => {
        render(<ReflectionFlow initialScreen="students" from="reflections" />);
        const heading = await title('How did each student do?');
        expect(heading.parentElement).toHaveTextContent('Who sees what');
        expect(screen.getByRole('button', { name: 'Reflections' })).toBeInTheDocument();
    });

    it('opens a submitted reflection on a step with a View read-only, and keeps it submitted after Edit reflection', async () => {
        const user = userEvent.setup();
        render(<ReflectionFlow initialScreen="students" from="reflections" readOnly />);
        await title('How did each student do?');
        expect(screen.getByText('The submitted answers')).toBeInTheDocument();
        expect(screen.queryByRole('textbox')).toBeNull();
        const tracker = screen.getByRole('navigation', { name: 'Reflection steps' });
        const current = within(tracker).getByText('Students').closest('[aria-current]');
        expect(current, 'Students is the current step').toHaveAttribute('aria-current', 'step');
        expect(within(current).getByRole('img', { name: 'Completed' }), 'and announced completed').toBeInTheDocument();
        expect(tracker.querySelectorAll('[aria-current]'), 'no other step is current').toHaveLength(1);
        expect(within(tracker).getAllByRole('img', { name: 'Completed' }), 'every step is done').toHaveLength(3);
        expect(within(tracker).queryAllByRole('button'), 'no step navigates').toHaveLength(0);
        expect(screen.queryByText(/· due /)).toBeNull();

        await user.click(screen.getByRole('button', { name: 'Edit reflection' }));
        expect(await screen.findByRole('textbox', { name: "A student's answer" })).toBeInTheDocument();
        const editing = within(tracker).getByText('Students').closest('[aria-current]');
        expect(editing, 'Students is still the current step').toHaveAttribute('aria-current', 'step');
        expect(within(editing).queryByRole('img', { name: 'Completed' }), 'and, under edit, no longer announced completed').toBeNull();
        expect(screen.queryByText(/· due /), 'still a submitted reflection: no due line').toBeNull();
        expect(screen.getByRole('status')).toHaveTextContent('Saved');
        const reflect = within(screen.getByRole('list', { name: 'Session stages' })).getByText('Reflect').closest('li');
        expect(reflect, 'the Sidebar keeps Reflect done').toHaveTextContent('Done');
    });

    it('ignores readOnly on a step without a View: its form keeps the usual footer', async () => {
        render(<ReflectionFlow initialScreen="session-information" readOnly />);
        await title('Session information');
        expect(screen.getByRole('button', { name: 'Attach the recording' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Edit reflection' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Next: Students' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save and exit' })).toBeInTheDocument();
        expect(screen.getByText(/· due /)).toBeInTheDocument();
    });

    it('under 1024 puts the Sidebar toggle in the step band, on the line with Reflect', async () => {
        const wide = window.innerWidth;
        Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 800 });
        try {
            render(<ReflectionFlow />);
            await title('Session information');
            const toggles = screen.getAllByRole('button', { name: 'Open sidebar' });
            expect(toggles).toHaveLength(1);
            expect(toggles[0].parentElement).toHaveTextContent(/^Reflect/);
            expect(document.querySelector('.plus-frame__head')).toBeNull();
        } finally {
            Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: wide });
        }
    });
});
