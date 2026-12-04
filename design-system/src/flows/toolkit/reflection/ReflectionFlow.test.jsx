import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * The shell's side of the step contract (`steps.js`), with stand-in steps: a
 * step's gaps hold Next and show the summary, a gap on another step sends
 * Submit there, a story can open with gaps marked, Saved shows once an answer
 * changes, and `titleAside` sits beside the title. The real steps' own states
 * are tested in their stories.
 */
const stand = vi.hoisted(() => ({ noteDone: false }));

vi.mock('./SessionInformationStep.jsx', () => ({
    default: {
        id: 'session-information',
        label: 'Session information',
        title: 'Session information',
        help: '',
        initialAnswers: () => ({ attached: false }),
        Screen: ({ answers, onAnswersChange }) => (
            <button type="button" id="recording-zone" onClick={() => onAnswersChange({ attached: true })}>
                {answers.attached ? 'Attached' : 'Attach the recording'}
            </button>
        ),
        validate: (answers) => (answers.attached ? [] : [{ id: 'recording-zone', label: 'Recording: attach the Zoom recording' }]),
    },
}));

vi.mock('./StudentsStep.jsx', () => ({
    default: {
        id: 'students',
        label: 'Students',
        title: 'How did each student do?',
        titleAside: <span>Who sees what</span>,
        help: '',
        Screen: () => null,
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
        validate: (answers, { flowAnswers }) => [
            ...(stand.noteDone ? [] : [{ id: 'whole-session', label: 'Whole session: 1 question left' }]),
            ...(flowAnswers['session-information'].attached ? [] : [{ id: 'recording-zone', label: 'Recording: attach the Zoom recording', step: 'session-information' }]),
        ],
    },
}));

const { default: ReflectionFlow } = await import('./ReflectionFlow.jsx');

afterEach(() => {
    cleanup();
    stand.noteDone = false;
});

const title = (name) => screen.findByRole('heading', { level: 1, name });

describe('ReflectionFlow, the shell', () => {
    it('holds Next on a step with gaps, names them and focuses the summary', async () => {
        const user = userEvent.setup();
        render(<ReflectionFlow />);
        await title('Session information');
        expect(screen.queryByRole('alert')).toBeNull();

        await user.click(screen.getByRole('button', { name: 'Next: Students' }));
        const summary = await screen.findByRole('alert');
        expect(summary).toHaveTextContent('Fix 1 thing to continue');
        await waitFor(() => expect(summary).toHaveFocus());
        expect(screen.getByRole('heading', { level: 1, name: 'Session information' })).toBeInTheDocument();

        await user.click(within(summary).getByRole('link', { name: 'Recording: attach the Zoom recording' }));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Attach the recording' })).toHaveFocus());
    });

    it('sends Submit to the step a gap names once the shown step has none', async () => {
        const user = userEvent.setup();
        render(<ReflectionFlow initialScreen="wrap-up" />);
        await title('Wrap-up');

        await user.click(screen.getByRole('button', { name: 'Submit' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Fix 1 thing to continue');
        expect(screen.getByRole('alert')).toHaveTextContent('Whole session: 1 question left');
        expect(screen.getByRole('alert')).not.toHaveTextContent('Recording');

        stand.noteDone = true;
        await user.click(screen.getByRole('button', { name: 'Submit' }));
        await title('Session information');
        expect(await screen.findByRole('alert')).toHaveTextContent('Recording: attach the Zoom recording');
        expect(screen.queryByRole('dialog')).toBeNull();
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

    it('draws a step\'s titleAside beside its title, and Back to Reflections when opened from there', async () => {
        render(<ReflectionFlow initialScreen="students" from="reflections" />);
        const heading = await title('How did each student do?');
        expect(heading.parentElement).toHaveTextContent('Who sees what');
        expect(screen.getByRole('button', { name: 'Reflections' })).toBeInTheDocument();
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
