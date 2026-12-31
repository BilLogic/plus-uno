import React from 'react';
import PropTypes from 'prop-types';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import { DocsOverlayBoundary } from '@/storybook-docs/lib/docs-overlay-boundary.jsx';
import { SESSIONS_PAGE, SUPERVISOR } from '@/flows/toolkit/fixtures.js';
import { callOffShape, callOffTag } from '@/flows/toolkit/sessions/callOff.js';
import CallOffMenu from '@/flows/toolkit/sessions/CallOffMenu.jsx';
import CallOffModal from '@/flows/toolkit/sessions/CallOffModal.jsx';
import { TipTag } from '@/flows/shared/describedControls.jsx';
import FillInFlag, { TAKE_FILL_IN_FLAGS } from '@/flows/toolkit/sessions/FillInFlag.jsx';
import * as stories from './CallOffModal.stories.jsx';

export const ANATOMY = [
    { label: 'Form', selector: '[role="dialog"]', component: 'Modal, 8 columns', description: 'Opened from the row menu; the page behind is covered', side: 'top', at: 'start', holds: true },
    { label: 'Title', selector: '.plus-dialog-title', component: 'Heading', description: '"Can’t make it?"', side: 'start', at: 'middle' },
    { label: 'Session', selector: '.plus-dialog-description', component: 'Page-specific', description: 'Date, time and school of the session, in subtle text (--ds-text-subtle)', side: 'start', at: 'middle' },
    { label: 'Close', selector: '.plus-close-btn', component: 'CloseButton, subtle', description: 'Closes the form; nothing is sent', side: 'end', at: 'start' },
    { label: 'What do you need?', selector: '.plus-radio-group', component: 'RadioGroup', description: 'Ask for a swap, or Call off, each with one line on what happens', side: 'end', at: 'middle' },
    { label: 'Reason', selector: '.plus-select-wrapper', component: 'Select', description: 'Labeled Reason; "Choose a reason" until one is picked', side: 'start', at: 'middle' },
    { label: 'Keep session', selector: '.plus-footer-actions button:first-child', component: 'Button, default', description: 'Closes the form; nothing is sent', side: 'start', at: 'middle' },
    { label: 'Send', selector: '.plus-footer-actions button:last-child', component: 'Button, primary', description: '"Call off session", or "Ask for a swap" when swap is chosen', side: 'end', at: 'middle' },
];

export const RULES = [
    'A call-off more than 12 hours out is approved automatically; under 12 hours it waits for the supervisor.',
    'A request left open stays open, with reminders to the supervisor, until the supervisor decides.',
    'The supervisor records a late call-off as Excused or Unexcused.',
];

const NEXT_WEEK = SESSIONS_PAGE.open.mine.next[0].rows;
const THIS_WEEK = SESSIONS_PAGE.open.mine.week[0].rows;
/** Mon, Nov 23 at Westview K-8, more than 12 hours out. */
const MONDAY = NEXT_WEEK.find((row) => row.day === '2026-11-23');
/** Today's session at Lincoln Middle, under 12 hours out. */
const TODAY = THIS_WEEK.find((row) => row.day === '2026-11-19');
/** Thu, Nov 19 at 1:48 PM, when the boards send the call-off. */
const NOW = '2026-11-19T13:48:00';
const SENT_AT = NOW;
const DECIDED_AT = '2026-11-19T15:05:00';

const DEFAULT_PROPS = {
    session: MONDAY,
    show: true,
    mode: 'calloff',
    defaultReason: 'illness',
    now: NOW,
    onClose: fn(),
    onSend: fn(),
};

/** The Modal over a stand-in screen, still, as the docs draw it: it covers its positioned container. */
const Framed = (props) => (
    <div inert style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2)', width: '100%' }}>
        <CallOffModal {...props} />
    </div>
);
Framed.propTypes = CallOffModal.propTypes;

/** A row's status once its call-off is sent or decided, as its status cell draws it. */
const Status = ({ row, callOff }) => {
    const tag = callOffTag(row, callOff, SUPERVISOR.name);
    const id = `${row.id}-call-off-${callOff.decision?.outcome ?? 'sent'}`;
    return <TipTag id={id} tip={tag.tip} appearance={tag.appearance}>{tag.text}</TipTag>;
};
Status.propTypes = { row: CallOffModal.propTypes.session, callOff: callOffShape.isRequired };

const Stack = ({ children }) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--stack-md)' }}>{children}</div>
);
Stack.propTypes = { children: PropTypes.node };

/** The Flag a sent call-off leaves, held in place. */
const SentFlag = ({ result }) => (
    <FillInFlag
        containerPosition="static"
        autohide={false}
        results={[{ id: result, result, session: MONDAY, supervisor: SUPERVISOR.name }]}
        onDismiss={() => {}}
    />
);
SentFlag.propTypes = { result: PropTypes.oneOf(['calledOff', 'calledOffLate']).isRequired };

const renderPage = () => (
    <PartPage
        figmaNode="16341:48933"
        part="CallOffModal"
        flow="Toolkit"
        component={Framed}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Sessions/Call-off modal',
    component: CallOffModal,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    parameters: { redline: { gallery: true } },
    name: 'Call-off modal',
    tags: ['!dev'],
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [role="dialog"]');
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);
        expect(livePart).toHaveTextContent('Can’t make it?');
        for (const { label, selector } of ANATOMY) {
            expect(livePart.matches(selector) || livePart.querySelector(selector), `anatomy "${label}" resolves`).toBeTruthy();
        }

        // States block has the state picker combobox
        const statesPicker = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [role="combobox"]');
        expect(statesPicker).not.toBeNull();

        // Choosing Row menu shows the row menu inside its own box
        await userEvent.click(statesPicker);
        const rowMenuOpt = await within(document.body).findByRole('option', { name: 'Row menu' });
        await userEvent.click(rowMenuOpt);
        await waitFor(() => expect(canvasElement.querySelectorAll('.plus-dropdown-menu')).toHaveLength(1));
        for (const menu of canvasElement.querySelectorAll('.plus-dropdown-menu')) {
            expect(menu.closest('[data-docs-overlay-container]'), 'a row menu stays in its own box').not.toBeNull();
        }

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
        const hasRow = propsBlock.querySelector('tbody tr, tr');
        const hasGapRow = propsBlock.querySelector('.plus-docs-gap-row');
        expect(hasRow || hasGapRow, 'Properties block has either a row or the gap row').toBeTruthy();
    },
};

/* ---------- Declared state stories for the Part ---------- */

const TEST = ['!dev'];

/** Call-off form: more than 12 hours out, Mon, Nov 23. Call off chosen, Reason Illness. */
export const CallOffForm = {
    name: 'Call-off form',
    tags: TEST,
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        const dialog = canvasElement.querySelector('[role="dialog"]');
        await expect(dialog).toHaveTextContent('Mon, Nov 23 · 1:45–2:45 PM · Westview K-8, Mr. Okafor');
        await expect(dialog).not.toHaveTextContent('Starts in under 12 hours');
        await expect(dialog.querySelector('.plus-footer-actions button:last-child')).toHaveTextContent('Call off session');
    },
};

/** Late call-off: under 12 hours, today's session; a notice, then the same choices, swap chosen. */
export const LateCallOff = {
    name: 'Late call-off',
    tags: TEST,
    args: { session: TODAY, mode: 'swap' },
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        const dialog = canvasElement.querySelector('[role="dialog"]');
        await expect(dialog).toHaveTextContent('Today · 3:30–4:30 PM · Lincoln Middle, Ms. Whitaker');
        await expect(dialog).toHaveTextContent('Starts in under 12 hours');
        await expect(dialog).toHaveTextContent('Sam R. records Excused or Unexcused.');
        await expect(dialog.querySelector('.plus-footer-actions button:last-child')).toHaveTextContent('Ask for a swap');
    },
};

/**
 * A row menu held open in a box of its own: the menu draws inside it, and the
 * box grows to hold it, so the two menu states on the Part page each stay in
 * their own example rather than both opening over the page.
 */
const OpenMenu = (props) => (
    <DocsOverlayBoundary containHeight>
        {/* Room at the sides for the open menu's shadow. */}
        <div style={{ paddingInline: 'var(--pad-x-lg)' }}>
            <CallOffMenu row={MONDAY} defaultOpen {...props} />
        </div>
    </DocsOverlayBoundary>
);
OpenMenu.propTypes = { isSent: PropTypes.bool };

/** Row menu: the more-actions menu on a scheduled session. */
export const RowMenu = {
    name: 'Row menu',
    tags: TEST,
    render: () => <OpenMenu />,
    play: async ({ canvasElement }) => {
        // The menu draws inside the story's own box, not over the page.
        const canvas = within(canvasElement);
        await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Call off this session' })).toBeInTheDocument());
        await expect(canvas.getByRole('menuitem', { name: 'Ask for a swap' })).toBeInTheDocument();
        for (const menu of canvasElement.querySelectorAll('.plus-dropdown-menu')) {
            expect(menu.closest('[data-docs-overlay-container]'), 'a row menu stays in its own box').not.toBeNull();
        }
    },
};

/** Row menu after sending: only Withdraw call-off is left. */
export const RowMenuAfterSending = {
    name: 'Row menu after sending',
    tags: TEST,
    render: () => <OpenMenu isSent />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Withdraw call-off' })).toBeInTheDocument());
        await expect(canvas.queryByRole('menuitem', { name: 'Call off this session' })).toBeNull();
        for (const menu of canvasElement.querySelectorAll('.plus-dropdown-menu')) {
            expect(menu.closest('[data-docs-overlay-container]'), 'a row menu stays in its own box').not.toBeNull();
        }
    },
};

/** Sent: the Flag after a call-off more than 12 hours out. */
export const Sent = {
    name: 'Sent',
    tags: TEST,
    render: () => <SentFlag result="calledOff" />,
    play: async ({ canvasElement }) => {
        const flag = canvasElement.querySelector(`[data-testid="${TAKE_FILL_IN_FLAGS}"] .plus-flag`);
        await expect(flag).toHaveTextContent('Call-off approved');
        await expect(flag).toHaveTextContent('Sam R. is told.');
    },
};

/** Sent, late: the Flag after a late call-off; the answer comes in Slack. */
export const SentLate = {
    name: 'Sent, late',
    tags: TEST,
    render: () => <SentFlag result="calledOffLate" />,
    play: async ({ canvasElement }) => {
        const flag = canvasElement.querySelector(`[data-testid="${TAKE_FILL_IN_FLAGS}"] .plus-flag`);
        await expect(flag).toHaveTextContent('Call-off sent to Sam R.');
        await expect(flag).toHaveTextContent('You hear back in Slack.');
    },
};

/**
 * Status in the row: what the status cell shows once a call-off is sent.
 * Called off · Auto more than 12 hours out, approved automatically; Pending ·
 * Sam R. under 12 hours, until the supervisor records Excused or Unexcused;
 * Called off · Excused once recorded. Each tag's tip says when.
 */
export const StatusInTheRow = {
    name: 'Status in the row',
    tags: TEST,
    render: () => (
        <Stack>
            <Status row={MONDAY} callOff={{ sentAt: SENT_AT }} />
            <Status row={TODAY} callOff={{ sentAt: SENT_AT }} />
            <Status row={TODAY} callOff={{ sentAt: SENT_AT, decision: { outcome: 'excused', at: DECIDED_AT } }} />
        </Stack>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('Called off · Auto').closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('Sent Thu Nov 19, 1:48 PM. More than 12 hours out, so it is approved automatically. Sam R. is told.');
        await expect(canvas.getByText('Pending · Sam R.').closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('Sent Thu Nov 19, 1:48 PM. Under 12 hours: Sam R. records Excused or Unexcused. It stays open, with reminders to Sam R., until then.');
        await expect(canvas.getByText('Called off · Excused').closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('Sam R. recorded it as Excused Thu Nov 19, 3:05 PM.');
    },
};

/** Unexcused row status: after the supervisor records an unexcused late call-off. */
export const UnexcusedRowStatus = {
    name: 'Unexcused row status',
    tags: TEST,
    render: () => <Status row={TODAY} callOff={{ sentAt: SENT_AT, decision: { outcome: 'unexcused', at: DECIDED_AT } }} />,
    play: async ({ canvasElement }) => {
        const tag = within(canvasElement).getByText('Called off · Unexcused');
        await expect(tag.closest('.plus-status')).toHaveClass('plus-status--warning');
        await expect(tag.closest('[tabindex="0"]')).toHaveAccessibleDescription('Sam R. recorded it as Unexcused Thu Nov 19, 3:05 PM.');
    },
};
