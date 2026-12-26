import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import { SESSIONS } from '@/flows/admin/sessions/scheduleFixtures.js';
import {
    BEFORE_ID,
    CANCELED_ID,
    JUST_ENDED,
    JUST_STARTED,
    LIVE_ID,
    MIDWAY,
    PAST_DUE,
} from '@/flows/admin/session-view/sessionViewFixtures.js';
import { DECISION_FLAGS } from '@/flows/admin/sessions/ApprovalsTable.jsx';
import { clickWhenPointable } from '@/storybook-docs/lib/pick-option.js';
import { centerOf, pressTwice } from '@/storybook-docs/lib/test-viewport.js';

const TEST = ['!dev'];
const BEFORE = { now: '2026-11-19T13:52', defaultOpenSession: { id: BEFORE_ID } };

const bodyOf = (canvasElement) => within(canvasElement.ownerDocument.body);
const modalOf = async (canvasElement) => within(await bodyOf(canvasElement).findByRole('alertdialog', { name: 'Cancel this session?' }));
const panelOf = async (canvasElement, name) => within(await bodyOf(canvasElement).findByRole('complementary', { name }));
const flagsOf = async (canvasElement) => within(await bodyOf(canvasElement).findByTestId(DECISION_FLAGS));
/** The Sidebar's own change of content has finished: words fading in have too little contrast on the way. */
const settled = async () => {
    // It starts a frame after the press that causes it.
    await new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });
    await waitFor(() => expect((document.getAnimations?.() ?? []).filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)).toHaveLength(0));
    // Its rows fade on a spring that `getAnimations` can't see.
    await waitFor(() => expect(document.querySelector('[data-swapping="true"]')).toBeNull());
    // The selected fill glides on its own spring, and can still be crossing a section title.
    await waitFor(() => expect(document.querySelector('[data-gliding]')).toBeNull());
};
const isTitle = (canvas, name) => waitFor(() => expect(canvas.getByRole('heading', { level: 1, name })).toHaveFocus());

/**
 * Admin › Sessions › one session: where a supervisor follows it from its roster
 * to its reflections. The Sidebar lists its stages: Roster, Assignments, Work
 * with students and Reflect. It opens on what is happening now. The lead and
 * the tutors mark everything in their own view, so it is here to read; the
 * supervisor makes a lead, joins Zoom, or cancels the session before it starts
 * and takes that back until it does.
 *
 * One story per state it can rest in. Walkthroughs are `Test: …` stories kept
 * out of the sidebar via `TEST`. State lives in memory.
 */
export default {
    title: 'Screens/Admin/Sessions/Detail',
    component: SessionsPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        now: MIDWAY,
        defaultOpenSession: { id: LIVE_ID },
        onMakeLead: fn(),
        onJoinZoom: fn(),
        onCancelSession: fn(),
        onUndoCancelSession: fn(),
        onOpenTutor: fn(),
        onRetryRecord: fn(),
        onRetryUpdates: fn(),
        onTabChange: fn(),
    },
};

/** As it runs: how many of each tutor's students are here, and who has marking left. */
export const Default = {
    name: 'Running',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Garfield Middle' });
        await expect(canvas.getByText('Running now')).toBeInTheDocument();
        const table = within(canvas.getByRole('table', { name: 'Students by tutor' }));
        await expect(table.getAllByRole('link')).toHaveLength(5);
        await expect(table.getAllByText(/^\d not marked$/)).toHaveLength(2);
        await expect(canvas.getByRole('button', { name: 'Join Zoom' })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Cancel session' })).toBeNull();
    },
};

/** One tutor's students, open in the Panel. */
export const TutorsStudents = {
    name: 'A tutor’s students',
    args: { defaultOpenSession: { id: LIVE_ID, tutorId: 'amelia-blue' } },
    play: async ({ canvasElement }) => {
        const panel = await panelOf(canvasElement, 'Tutor’s students');
        await expect(panel.getByRole('heading', { name: 'Amelia Blue' })).toBeInTheDocument();
        await expect(panel.getAllByText('Not marked')).toHaveLength(2);
        await expect(panel.getByRole('button', { name: 'Open Amelia’s page' })).toBeInTheDocument();
    },
};

/** Before it starts, with its lead called off: what it needs comes first. */
export const BeforeItStarts = {
    name: 'Before it starts, no lead',
    args: { now: '2026-11-19T13:52', defaultOpenSession: { id: BEFORE_ID } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Garfield Middle' });
        await expect(canvas.getByText('Zoom opens at 2:00 PM')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Make Kofi Mensah lead' })).toBeInTheDocument();
        const table = within(canvas.getByRole('table', { name: 'Tutors on this session' }));
        await expect(table.getByText('Lead · called off')).toBeInTheDocument();
        await expect(table.queryByRole('columnheader', { name: 'Attendance' })).toBeNull();
        await expect(table.getByRole('link', { name: 'Email Kofi Mensah' })).toHaveAttribute('href', 'mailto:kofi.mensah@example.edu');
        await expect(canvas.queryByRole('button', { name: 'Join Zoom' })).toBeNull();
    },
};

/** The roster as it runs, with who the lead has marked. */
export const RosterRunning = {
    name: 'Roster, running',
    args: { defaultOpenSession: { id: LIVE_ID, stage: 'roster' } },
    play: async ({ canvasElement }) => {
        const table = within(await within(canvasElement).findByRole('table', { name: 'Tutors on this session' }));
        await expect(table.getAllByText('Present')).toHaveLength(4);
        await expect(table.getByText('Late')).toBeInTheDocument();
    },
};

/** Who works with whom, once the lead has assigned the students. */
export const Assignments = {
    name: 'Assignments',
    args: { defaultOpenSession: { id: LIVE_ID, stage: 'assignments' } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const groups = within(await canvas.findByRole('list', { name: 'Tutors and their students' }));
        await expect(groups.getAllByRole('list')).toHaveLength(5);
        await expect(canvas.getByText(/students with 5 tutors · assigned by Kofi Mensah$/)).toBeInTheDocument();
        await expect(groups.queryByRole('button')).toBeNull();
    },
};

/** Minutes in, before the lead has assigned anyone. */
export const Empty = {
    name: 'Nothing assigned yet',
    args: { now: JUST_STARTED },
    play: async ({ canvasElement }) => {
        await within(canvasElement).findByRole('heading', { name: 'Students aren’t assigned yet' });
    },
};

/** After it: who has sent a reflection and who hasn't. */
export const Reflect = {
    name: 'Reflect',
    args: { now: JUST_ENDED },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const table = within(await canvas.findByRole('table', { name: 'Reflections on this session' }));
        await expect(table.getByRole('link', { name: 'Kofi Mensah, submitted Wed 3:22 PM' })).toBeInTheDocument();
        await expect(table.getAllByText('Not submitted').length).toBeGreaterThan(0);
        await expect(canvas.getByText('Ended')).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Join Zoom' })).toBeNull();
    },
};

/** A sent reflection, open in the Panel to read. */
export const ReadAReflection = {
    name: 'Read a reflection',
    args: { now: JUST_ENDED, defaultOpenSession: { id: LIVE_ID, tutorId: 'kofi-mensah' } },
    play: async ({ canvasElement }) => {
        const panel = await panelOf(canvasElement, 'Reflection');
        await expect(panel.getByRole('heading', { name: 'Kofi Mensah · reflection' })).toBeInTheDocument();
    },
};

/** A day later: a reflection still owed is overdue. */
export const Overdue = {
    name: 'Reflections overdue',
    args: { now: PAST_DUE, reflections: [] },
    play: async ({ canvasElement }) => {
        const table = within(await within(canvasElement).findByRole('table', { name: 'Reflections on this session' }));
        await expect(table.getAllByText('Overdue')).toHaveLength(5);
        await expect(table.getByRole('link', { name: 'Email Rosa Mendez about their reflection' })).toBeInTheDocument();
    },
};

/** Before the session ends there is nothing to reflect on. */
export const ReflectEarly = {
    name: 'No reflections yet',
    args: { defaultOpenSession: { id: LIVE_ID, stage: 'reflect' } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { name: 'No reflections yet' });
        await expect(canvas.getByText('Tutors write theirs once the session ends at 3:10 PM. They are due Thu 3:10 PM.')).toBeInTheDocument();
    },
};

/** Cancel it: a reason, and a note its tutors read. */
export const CancelTheSession = {
    name: 'Cancel the session',
    args: { now: '2026-11-19T13:52', defaultOpenSession: { id: BEFORE_ID } },
    play: async ({ canvasElement }) => {
        await userEvent.click(await within(canvasElement).findByRole('button', { name: 'Cancel session' }));
        const modal = await modalOf(canvasElement);
        await expect(modal.getByText('Garfield Middle · Thu, Nov 19 · 2:10–3:10 PM')).toBeInTheDocument();
        await expect(modal.getByText('Its 5 tutors are told by email. The school isn’t, so tell Ms. Rowe yourself. You can undo this until the session starts.')).toBeInTheDocument();
        await expect(modal.getByRole('combobox', { name: /^Reason/ })).toHaveTextContent('Choose a reason');
    },
};

/** Canceled by another supervisor, who tells the school, with Undo until it would have started. */
export const Canceled = {
    name: 'Canceled',
    args: { now: '2026-11-19T13:52', defaultOpenSession: { id: CANCELED_ID } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Monroe Middle' });
        await expect(canvas.getByRole('button', { name: 'Undo cancellation' })).toBeInTheDocument();
        await expect(canvas.getByText('The supervisor who canceled it tells the school.')).toBeInTheDocument();
        await expect(canvas.queryByRole('link', { name: 'Email Ms. Hale' })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Assignments' })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Cancel session' })).toBeNull();
    },
};

/** Canceled by this supervisor, who still has to tell the teacher. */
export const CanceledByYou = {
    name: 'Canceled by you',
    args: {
        ...BEFORE,
        sessions: SESSIONS.map((session) => (session.id === BEFORE_ID ? { ...session, canceled: 'Weather', cancelNote: 'Snow day.', canceledAt: '2026-11-19T13:50' } : session)),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByText('The school isn’t told. Tell Ms. Rowe yourself.');
        await expect(canvas.getByRole('link', { name: 'Email Ms. Rowe' })).toHaveAttribute('href', expect.stringMatching(/^mailto:rowe@garfield\.example\?subject=PLUS%20tutoring%20is%20canceled/));
    },
};

/** Its live updates stopped: when it last heard, and a way to ask again. */
export const UpdatesStopped = {
    name: 'Updates stopped',
    args: { updatesStoppedAt: '2026-11-18T14:27' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByText('Last updated 2:27 PM');
        await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
        await expect(args.onRetryUpdates).toHaveBeenCalledTimes(1);
    },
};

/** What was marked is on its way: which session it is, and its stages, stay. */
export const Loading = {
    name: 'Loading',
    args: { recordStatus: 'loading' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Garfield Middle' });
        await expect(canvas.queryByRole('link', { name: /here/ })).toBeNull();
    },
};

/** What was marked did not load, with a way to ask again. */
export const Error = {
    name: 'Couldn’t load',
    args: { recordStatus: 'error' },
    play: async ({ canvasElement, args }) => {
        await userEvent.click(await within(canvasElement).findByRole('button', { name: 'Try again' }));
        await expect(args.onRetryRecord).toHaveBeenCalledTimes(1);
    },
};

/** Opens the Modal and chooses a reason. */
const chooseReason = async (canvasElement, reason) => {
    await userEvent.click(await within(canvasElement).findByRole('button', { name: 'Cancel session' }));
    const modal = await modalOf(canvasElement);
    await userEvent.click(modal.getByRole('combobox', { name: /^Reason/ }));
    await clickWhenPointable(await bodyOf(canvasElement).findByRole('option', { name: reason }));
    return modal;
};

/** Cancel with no reason, then with one; it shows canceled, its call-off leaves Approvals, and Undo brings both back. */
export const TestCancelAndUndo = {
    name: 'Test: cancel and undo',
    tags: TEST,
    args: BEFORE,
    play: async ({ canvasElement, args, step }) => {
        const canvas = within(canvasElement);
        await step('a reason is needed', async () => {
            await userEvent.click(await canvas.findByRole('button', { name: 'Cancel session' }));
            const modal = await modalOf(canvasElement);
            await userEvent.click(modal.getByRole('button', { name: 'Cancel session' }));
            await expect(modal.getByText('Choose a reason.')).toBeInTheDocument();
            await waitFor(() => expect(modal.getByRole('combobox', { name: /^Reason/ })).toHaveFocus());
            await expect(args.onCancelSession).not.toHaveBeenCalled();
            await userEvent.click(modal.getByRole('button', { name: 'Keep session' }));
            await waitFor(() => expect(canvas.getByRole('button', { name: 'Cancel session' })).toHaveFocus());
        });
        await step('it cancels', async () => {
            const modal = await chooseReason(canvasElement, 'Weather');
            await userEvent.type(modal.getByRole('textbox', { name: /^Note/ }), 'Snow day.');
            await userEvent.click(modal.getByRole('button', { name: 'Cancel session' }));
            await canvas.findByText('Weather · Snow day.');
            await isTitle(canvas, 'Garfield Middle');
            await expect(canvas.getByRole('link', { name: 'Email Ms. Rowe' })).toBeInTheDocument();
            await expect(args.onCancelSession).toHaveBeenCalledTimes(1);
            await expect(args.onCancelSession.mock.calls[0][1]).toEqual({ reason: 'Weather', note: 'Snow day.' });
            await expect(canvas.queryByRole('button', { name: 'Make Kofi Mensah lead' })).toBeNull();
        });
        await step('its call-off no longer waits', async () => {
            await userEvent.click(canvas.getByRole('button', { name: 'Sessions' }));
            await userEvent.click(await canvas.findByRole('tab', { name: 'Approvals' }));
            await canvas.findByRole('link', { name: 'Nina Becker, decide' });
            await expect(canvas.queryByRole('link', { name: 'Amelia Blue, decide' })).toBeNull();
            await userEvent.click(canvas.getByRole('tab', { name: 'Schedule' }));
            await userEvent.click(await canvas.findByRole('button', { name: /Garfield 2:10 PM.*Canceled/ }));
            await userEvent.click((await panelOf(canvasElement, 'Session')).getByRole('button', { name: 'Open session' }));
        });
        await step('Undo puts it back on', async () => {
            await userEvent.click(await canvas.findByRole('button', { name: 'Undo cancellation' }));
            await (await flagsOf(canvasElement)).findByText('Garfield 2:10 PM is back on');
            await expect(args.onUndoCancelSession).toHaveBeenCalledTimes(1);
            await expect(canvas.getByRole('button', { name: 'Make Kofi Mensah lead' })).toBeInTheDocument();
            await expect(canvas.getByRole('button', { name: 'Cancel session' })).toBeInTheDocument();
        });
    },
};

/** Other has to say why. */
export const TestOtherReason = {
    name: 'Test: another reason',
    tags: TEST,
    args: BEFORE,
    play: async ({ canvasElement, args }) => {
        const modal = await chooseReason(canvasElement, 'Other');
        await userEvent.click(modal.getByRole('button', { name: 'Cancel session' }));
        await expect(modal.getByText('Say why.')).toBeInTheDocument();
        await expect(args.onCancelSession).not.toHaveBeenCalled();
        await userEvent.type(modal.getByRole('textbox', { name: /^Note/ }), 'Power cut');
        await userEvent.click(modal.getByRole('button', { name: 'Cancel session' }));
        await within(canvasElement).findByText('Power cut');
    },
};

/** A cancellation that fails keeps the reason, and one more press sends it. */
export const TestCancelFails = {
    name: 'Test: canceling fails',
    tags: TEST,
    args: { ...BEFORE, onCancelSession: fn() },
    beforeEach: ({ args }) => {
        const { reportError } = globalThis;
        globalThis.reportError = () => {};
        args.onCancelSession.mockReset();
        args.onCancelSession.mockRejectedValueOnce(new globalThis.Error('offline'));
        return () => { globalThis.reportError = reportError; };
    },
    play: async ({ canvasElement, args }) => {
        const modal = await chooseReason(canvasElement, 'Weather');
        await userEvent.click(modal.getByRole('button', { name: 'Cancel session' }));
        await modal.findByText('The session wasn’t canceled');
        await expect(modal.getByRole('combobox', { name: /^Reason/ })).toHaveTextContent('Weather');
        await expect(within(canvasElement).queryByRole('button', { name: 'Undo cancellation' })).toBeNull();
        await new Promise((resolve) => { setTimeout(resolve, 600); });
        await userEvent.click(modal.getByRole('button', { name: 'Try again' }));
        await within(canvasElement).findByRole('button', { name: 'Undo cancellation' });
        await expect(args.onCancelSession).toHaveBeenCalledTimes(2);
    },
};

/** The Modal and the session are left while it is sent; it fails, and the Flag's Try again opens the Modal with the reason kept. */
export const TestFailsAfterLeaving = {
    name: 'Test: canceling fails after leaving',
    tags: TEST,
    args: { ...BEFORE, onCancelSession: fn() },
    beforeEach: ({ args }) => {
        const { reportError } = globalThis;
        globalThis.reportError = () => {};
        let refuse;
        args.onCancelSession.mockReset();
        args.onCancelSession.mockImplementationOnce(() => new Promise((_resolve, reject) => { refuse = () => reject(new globalThis.Error('offline')); }));
        const onRefuse = () => refuse?.();
        window.addEventListener('test-refuse', onRefuse);
        return () => {
            globalThis.reportError = reportError;
            window.removeEventListener('test-refuse', onRefuse);
        };
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const modal = await chooseReason(canvasElement, 'Weather');
        await userEvent.click(modal.getByRole('button', { name: 'Cancel session' }));
        await userEvent.click(modal.getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Cancel session' })).toHaveFocus());
        await userEvent.click(canvas.getByRole('button', { name: 'Sessions' }));
        window.dispatchEvent(new Event('test-refuse'));
        const flags = await flagsOf(canvasElement);
        await flags.findByText('Garfield 2:10 PM wasn’t canceled');
        // A second press this soon on another control is taken for a double press.
        await new Promise((resolve) => { setTimeout(resolve, 600); });
        await userEvent.click(flags.getByRole('button', { name: 'Try again' }));
        const again = await modalOf(canvasElement);
        await expect(again.getByRole('combobox', { name: /^Reason/ })).toHaveTextContent('Weather');
        await new Promise((resolve) => { setTimeout(resolve, 600); });
        await userEvent.click(again.getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(canvas.getAllByRole('button', { name: /Garfield 2:10 PM.*Canceled/ }).length).toBeGreaterThan(0));
        await expect(args.onCancelSession).toHaveBeenCalledTimes(2);
        await settled();
    },
};

/** An undo that fails leaves it canceled and says so, with Try again. */
export const TestUndoFails = {
    name: 'Test: undoing fails',
    tags: TEST,
    args: { now: '2026-11-19T13:52', defaultOpenSession: { id: CANCELED_ID }, onUndoCancelSession: fn() },
    beforeEach: ({ args }) => {
        const { reportError } = globalThis;
        globalThis.reportError = () => {};
        args.onUndoCancelSession.mockReset();
        args.onUndoCancelSession.mockRejectedValueOnce(new globalThis.Error('offline'));
        return () => { globalThis.reportError = reportError; };
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Undo cancellation' }));
        const flags = await flagsOf(canvasElement);
        await flags.findByText('Monroe 2:30 PM is still canceled');
        await expect(canvas.getByRole('button', { name: 'Undo cancellation' })).toBeInTheDocument();
        // A second press this soon on another control is taken for a double press.
        await new Promise((resolve) => { setTimeout(resolve, 600); });
        await userEvent.click(flags.getByRole('button', { name: 'Try again' }));
        // The first message has left with its list, so this one is in a new list.
        await waitFor(async () => (await flagsOf(canvasElement)).getByText('Monroe 2:30 PM is back on'));
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Undo cancellation' })).toBeNull());
    },
};

/** Two quick presses on Cancel session send one cancellation. */
export const TestPressTwice = {
    name: 'Test: press twice',
    tags: TEST,
    args: BEFORE,
    play: async ({ canvasElement, args }) => {
        if (!window.__vitest_browser__) return;
        const modal = await chooseReason(canvasElement, 'Weather');
        await pressTwice('mouse', 120, ...centerOf(modal.getByRole('button', { name: 'Cancel session' })));
        await within(canvasElement).findByRole('button', { name: 'Undo cancellation' });
        await expect(args.onCancelSession).toHaveBeenCalledTimes(1);
        await expect(args.onUndoCancelSession).not.toHaveBeenCalled();
    },
};

/** Draws the page with one thing changed from outside at a press, as the clock or another supervisor would. */
const Changing = ({ change, ...args }) => {
    const [isChanged, setChanged] = React.useState(false);
    React.useEffect(() => {
        const onChange = () => setChanged(true);
        window.addEventListener('test-change', onChange);
        return () => window.removeEventListener('test-change', onChange);
    }, []);
    return <SessionsPage {...args} {...(isChanged ? change : {})} />;
};
const happen = () => window.dispatchEvent(new Event('test-change'));

/** The start passes while the Modal is open: it can't be canceled any more, and the button is gone after. */
export const TestStartPasses = {
    name: 'Test: it starts while canceling',
    tags: TEST,
    args: BEFORE,
    render: (args) => <Changing {...args} change={{ now: '2026-11-19T14:10' }} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const modal = await chooseReason(canvasElement, 'Weather');
        happen();
        await modal.findByText('This session has started');
        await expect(modal.queryByRole('button', { name: 'Cancel session' })).toBeNull();
        await userEvent.click(modal.getAllByRole('button', { name: 'Close' }).at(-1));
        await isTitle(canvas, 'Garfield Middle');
        await expect(canvas.queryByRole('button', { name: 'Cancel session' })).toBeNull();
        await expect(canvas.getByRole('button', { name: 'Join Zoom' })).toBeInTheDocument();
        await expect(args.onCancelSession).not.toHaveBeenCalled();
    },
};

/** Another supervisor cancels it first. */
export const TestSomeoneElseCancels = {
    name: 'Test: someone else cancels it',
    tags: TEST,
    args: BEFORE,
    render: (args) => <Changing {...args} change={{ sessions: SESSIONS.map((s) => (s.id === BEFORE_ID ? { ...s, canceled: 'School closed or holiday' } : s)) }} />,
    play: async ({ canvasElement, args }) => {
        const modal = await chooseReason(canvasElement, 'Weather');
        happen();
        await modal.findByText('Another supervisor canceled it: School closed or holiday.');
        await userEvent.click(modal.getAllByRole('button', { name: 'Close' }).at(-1));
        await within(canvasElement).findByRole('button', { name: 'Undo cancellation' });
        await expect(args.onCancelSession).not.toHaveBeenCalled();
    },
};

/** Undo goes when the session would have started. */
export const TestUndoEnds = {
    name: 'Test: undo ends at the start',
    tags: TEST,
    args: { now: '2026-11-20T14:29', defaultOpenSession: { id: CANCELED_ID } },
    render: (args) => <Changing {...args} change={{ now: '2026-11-20T14:30' }} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('button', { name: 'Undo cancellation' });
        happen();
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Undo cancellation' })).toBeNull());
        await expect(canvas.getByText('Assembly at the school')).toBeInTheDocument();
    },
};

/** From the Schedule and back: the stages, another session, and the Schedule as it was. */
export const TestOpenAndGoBack = {
    name: 'Test: open and go back',
    tags: TEST,
    args: { now: '2026-11-19T13:52', defaultOpenSession: undefined, schedule: { defaultView: 'day', defaultFilters: { show: 'needs-you' } } },
    play: async ({ canvasElement, step }) => {
        const canvas = within(canvasElement);
        await step('it opens on its title', async () => {
            await userEvent.click((await canvas.findAllByRole('button', { name: /Garfield 2:10 PM/ }))[0]);
            await userEvent.click((await panelOf(canvasElement, 'Session')).getByRole('button', { name: 'Open session' }));
            await isTitle(canvas, 'Garfield Middle');
        });
        await step('a stage takes focus on its heading', async () => {
            await userEvent.click(canvas.getByRole('button', { name: 'Assignments' }));
            await waitFor(() => expect(canvas.getByRole('heading', { level: 2, name: 'Assignments' })).toHaveFocus());
            await expect(canvas.getByText('The lead assigns them once the session starts at 2:10 PM.')).toBeInTheDocument();
        });
        await step('another session of today', async () => {
            await userEvent.click(canvas.getByRole('button', { name: /^Switch session/ }));
            await clickWhenPointable(await bodyOf(canvasElement).findByRole('menuitem', { name: '8:10 AM · Garfield' }));
            await waitFor(() => expect(canvas.getByText('Ended')).toBeInTheDocument());
            await expect(canvas.getByRole('table', { name: 'Reflections on this session' })).toBeInTheDocument();
        });
        await step('Back keeps the filters', async () => {
            await userEvent.click(canvas.getByRole('button', { name: 'Sessions' }));
            await expect(await canvas.findByRole('button', { name: 'Show: Needs you' })).toBeInTheDocument();
            await waitFor(() => expect(canvas.getByRole('tab', { name: 'Schedule' })).toHaveFocus());
        });
        await settled();
    },
};

/** A lead made in the session shows in the Schedule: both read the same record. */
export const TestMakeLead = {
    name: 'Test: make a lead',
    tags: TEST,
    args: BEFORE,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Make Kofi Mensah lead' }));
        await expect(args.onMakeLead).toHaveBeenCalledTimes(1);
        await expect(canvas.getByText('5 of 5 tutors · 1 called off · Kofi Mensah leads')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Decide call-off' }));
        const panel = await panelOf(canvasElement, 'Decide a call-off');
        await expect(panel.getByRole('heading', { name: 'Amelia Blue · call-off' })).toBeInTheDocument();
        await settled();
    },
};
