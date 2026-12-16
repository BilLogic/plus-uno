import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import CalendarSyncModal, { DELAY_LINE, GOOGLE_ADD_BY_URL, TOOLTIP_APPLE, TOOLTIP_GOOGLE } from './CalendarSyncModal.jsx';
import * as stories from './CalendarSyncModal.stories.jsx';

export const ANATOMY = [
    { label: 'Modal', selector: '[role="dialog"]', component: 'Modal, 6 columns', description: 'Passive: Close only. Opens the same from every entry point', side: 'top', at: 'start', holds: true },
    { label: 'Title', selector: '.plus-dialog-title', component: 'Heading', description: '"Calendar sync"', side: 'start', at: 'middle' },
    { label: 'Subtitle', selector: '.plus-dialog-description', component: 'Page-specific', description: 'What syncing does, ending in Learn more, which opens the help article in a new tab', side: 'start', at: 'middle' },
    { label: 'When calendars update', selector: '[aria-label="When calendars update"]', component: 'IconButton, subtle, compact', description: 'Its Tooltip gives how often each calendar updates and that Sessions always shows the latest', side: 'end', at: 'start' },
    { label: 'Close', selector: '.plus-close-btn', component: 'CloseButton, subtle', description: 'Closes the Modal; focus returns to the control that opened it', side: 'end', at: 'start' },
    { label: 'Google Calendar', selector: '.plus-template-card:first-child', component: 'Card with Image and Button, compact', description: 'The Google Calendar mark above the name. Copy link copies the feed link; its Tooltip gives how often Google updates', side: 'start', at: 'middle' },
    { label: 'Apple Calendar', selector: '.plus-template-card:last-child', component: 'Card with Image and Button, compact', description: 'The Apple Calendar mark above the name. Open in Apple hands the link to the system; its Tooltip gives how often Apple updates', side: 'end', at: 'middle' },
];

export const RULES = [
    'The link subscribes a calendar to all of the tutor’s sessions; there is no way to add one session.',
    'A message claims a copy only when the link was copied; when the clipboard is refused the link shows in a field to copy by hand.',
    'When Apple Calendar does not take the link, the link is copied instead.',
    'A message stays until it is dismissed or the Modal closes.',
];

const FEED = 'https://app.example.edu/calendar/feed/sample-token.ics';

const DEFAULT_PROPS = {
    show: true,
    feedHref: FEED,
    helpHref: 'https://help.example.edu/calendar-sync',
    onClose: fn(),
    copy: fn(() => Promise.resolve()),
    openApple: fn(() => Promise.resolve(true)),
};

/** The Modal over a stand-in screen, still, as the docs draw it: it covers its positioned container. */
const Framed = (props) => (
    <div inert style={{ position: 'relative', minHeight: 'var(--size-4000)', width: '100%' }}>
        <CalendarSyncModal {...props} />
    </div>
);
Framed.propTypes = CalendarSyncModal.propTypes;

/** The same, live, for the stories that press its buttons. */
const Live = (props) => (
    <div style={{ position: 'relative', minHeight: 'var(--size-4000)', width: '100%' }}>
        <CalendarSyncModal {...props} />
    </div>
);
Live.propTypes = CalendarSyncModal.propTypes;

const renderPage = () => (
    <PartPage
        statePicker
        part="CalendarSyncModal"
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
    title: 'Flows/Toolkit/Parts/Sessions/Calendar sync',
    component: CalendarSyncModal,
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
    name: 'Calendar sync',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [role="dialog"]');
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);
        expect(livePart).toHaveTextContent('Calendar sync');
        for (const { label, selector } of ANATOMY) {
            expect(livePart.matches(selector) || livePart.querySelector(selector), `anatomy "${label}" resolves`).toBeTruthy();
        }

        const statesPicker = canvasElement.querySelector('section[aria-labelledby="heading-states"] [role="combobox"]');
        expect(statesPicker).not.toBeNull();

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
        const hasRow = propsBlock.querySelector('tbody tr, tr');
        const hasGapRow = propsBlock.querySelector('.plus-docs-gap-row');
        expect(hasRow || hasGapRow, 'Properties block has either a row or the gap row').toBeTruthy();
    },
};

/* ---------- Declared state stories for the Part ---------- */

const TEST = ['!dev'];

const dialogOf = (canvasElement) => canvasElement.querySelector('[role="dialog"]');

/** Default: the two calendars with their marks, as every entry point opens it. */
export const Default = {
    name: 'Default',
    tags: TEST,
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog).toHaveTextContent('Automatically sync all of your sessions to your favorite calendar app. Learn more');
        const learnMore = within(dialog).getByRole('link', { name: /Learn more/ });
        await expect(learnMore).toHaveAttribute('href', 'https://help.example.edu/calendar-sync');
        await expect(learnMore).toHaveAttribute('target', '_blank');
        await expect(learnMore).toHaveAttribute('rel', expect.stringContaining('noopener'));
        await expect(within(dialog).getAllByRole('button').map((button) => button.textContent || button.getAttribute('aria-label')))
            .toEqual(['When calendars update', 'Close', 'Copy link', 'Open in Apple']);
        // The delays sit behind the info button, described by it, not as a line of text.
        await expect(within(dialog).getByRole('button', { name: 'When calendars update' })).toHaveAccessibleDescription(DELAY_LINE);
        await expect(within(dialog).queryByText(DELAY_LINE, { selector: 'p' })).toBeNull();
        // Each mark sits in its Card's title, decorative: the name beside it says which calendar.
        const cards = dialog.querySelectorAll('.plus-template-card');
        await expect([...cards].map((card) => card.querySelector('img')?.getAttribute('alt'))).toEqual(['', '']);
        await expect(within(dialog).getByRole('heading', { name: 'Google Calendar' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('heading', { name: 'Apple Calendar' })).toBeInTheDocument();
        await expect(dialog.querySelector('[data-testid="calendar-sync-message"]')).toBeNull();
    },
};

/** Link copied: after Copy link, the steps for Google Calendar and a link to its From URL box. */
export const LinkCopied = {
    name: 'Link copied',
    tags: TEST,
    args: { initialMessage: 'copied' },
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog).toHaveTextContent('Link copied');
        await expect(dialog).toHaveTextContent('In Google Calendar, open Other calendars, choose +, then From URL, and paste it.');
        const google = within(dialog).getByRole('link', { name: /Open Google Calendar/ });
        await expect(google).toHaveAttribute('href', GOOGLE_ADD_BY_URL);
        await expect(google).toHaveAttribute('target', '_blank');
        await expect(within(dialog).queryByRole('textbox')).toBeNull();
    },
};

/** Clipboard blocked: no copy is claimed; the link shows in a field to copy by hand. */
export const ClipboardBlocked = {
    name: 'Clipboard blocked',
    tags: TEST,
    args: { initialMessage: 'copyByHand' },
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog).toHaveTextContent('Copy the link');
        await expect(dialog).toHaveTextContent('Copy the link below. In Google Calendar, open Other calendars, choose +, then From URL, and paste it.');
        await expect(dialog).not.toHaveTextContent('Link copied');
        const field = within(dialog).getByRole('textbox', { name: 'Calendar link' });
        await expect(field).toHaveValue(FEED);
        await expect(field).toHaveAttribute('readonly');
    },
};

/** Apple did not open: nothing took the link, so it was copied instead. */
export const AppleDidNotOpen = {
    name: 'Apple did not open',
    tags: TEST,
    args: { initialMessage: 'appleCopied' },
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog).toHaveTextContent('Link copied');
        await expect(dialog).toHaveTextContent('Apple Calendar did not open. Add the link in Apple Calendar as a new calendar subscription.');
        await expect(within(dialog).queryByRole('link', { name: /Open Google Calendar/ })).toBeNull();
    },
};

/** Apple did not open, clipboard blocked: nothing took the link and it could not be copied, so it shows in a field. */
export const AppleDidNotOpenClipboardBlocked = {
    name: 'Apple did not open, clipboard blocked',
    tags: TEST,
    args: { initialMessage: 'appleCopyByHand' },
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog).toHaveTextContent('Apple Calendar did not open. Copy the link below, then add it in Apple Calendar as a new calendar subscription.');
        await expect(dialog).not.toHaveTextContent('Link copied');
        await expect(within(dialog).getByRole('textbox', { name: 'Calendar link' })).toHaveValue(FEED);
    },
};

/* ---------- Walks ---------- */

/** Opening puts focus on Close; each button's Tooltip shows on keyboard focus alone; Escape and Close each close. */
export const TestFocusTooltipsAndClose = {
    name: 'Test: focus, Tooltips, Escape and Close',
    tags: TEST,
    render: (args) => <Live {...args} />,
    play: async ({ canvasElement, args }) => {
        const dialog = dialogOf(canvasElement);
        const close = within(dialog).getByRole('button', { name: 'Close' });
        await waitFor(() => expect(close).toHaveFocus());

        await userEvent.tab({ shift: true });
        await expect(within(dialog).getByRole('button', { name: 'When calendars update' })).toHaveFocus();
        await waitFor(() => expect(document.body.querySelector('[role="tooltip"]')).toHaveTextContent(DELAY_LINE));
        await userEvent.tab();
        await expect(close).toHaveFocus();

        await userEvent.tab();
        await expect(within(dialog).getByRole('button', { name: 'Copy link' })).toHaveFocus();
        await waitFor(() => expect(document.body.querySelector('[role="tooltip"]')).toHaveTextContent(TOOLTIP_GOOGLE));
        await userEvent.tab();
        await expect(within(dialog).getByRole('button', { name: 'Open in Apple' })).toHaveFocus();
        await waitFor(() => expect(document.body.querySelector('[role="tooltip"]')).toHaveTextContent(TOOLTIP_APPLE));

        args.onClose.mockClear();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(args.onClose).toHaveBeenCalledTimes(1));
        await userEvent.click(close);
        await expect(args.onClose).toHaveBeenCalledTimes(2);
    },
};

/** Copy link copies the feed link, says so, and stays; Dismiss puts focus back on Copy link. */
export const TestCopyLink = {
    name: 'Test: Copy link, then Dismiss',
    tags: TEST,
    render: (args) => <Live {...args} />,
    play: async ({ canvasElement, args }) => {
        const dialog = dialogOf(canvasElement);
        args.copy.mockClear();
        const copyLink = within(dialog).getByRole('button', { name: 'Copy link' });
        await userEvent.click(copyLink);
        await expect(args.copy).toHaveBeenCalledWith(FEED);
        await expect(await within(dialog).findByText('Link copied')).toBeInTheDocument();

        const message = dialog.querySelector('[data-testid="calendar-sync-message"]');
        await userEvent.click(within(message).getByRole('button'));
        await waitFor(() => expect(dialog.querySelector('[data-testid="calendar-sync-message"]')).toBeNull());
        await waitFor(() => expect(copyLink).toHaveFocus());
    },
};

/** Copy link with the clipboard refused: no copy is claimed and the link shows in a field. */
export const TestCopyLinkRefused = {
    name: 'Test: Copy link, clipboard refused',
    tags: TEST,
    args: { copy: fn(() => Promise.reject(new Error('refused'))) },
    render: (args) => <Live {...args} />,
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Copy link' }));
        await expect(await within(dialog).findByText('Copy the link')).toBeInTheDocument();
        await expect(dialog).not.toHaveTextContent('Link copied');
        await expect(within(dialog).getByRole('textbox', { name: 'Calendar link' })).toHaveValue(FEED);
    },
};

/** Open in Apple, taken: the system gets the `webcal://` link, nothing is copied and no message shows. */
export const TestAppleOpens = {
    name: 'Test: Open in Apple, taken',
    tags: TEST,
    render: (args) => <Live {...args} />,
    play: async ({ canvasElement, args }) => {
        const dialog = dialogOf(canvasElement);
        args.copy.mockClear();
        args.openApple.mockClear();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Open in Apple' }));
        await waitFor(() => expect(args.openApple).toHaveBeenCalledWith('webcal://app.example.edu/calendar/feed/sample-token.ics'));
        await expect(dialog.querySelector('[data-testid="calendar-sync-message"]')).toBeNull();
        await expect(args.copy).not.toHaveBeenCalled();
    },
};

/** Open in Apple, not taken: the link is copied instead and the message says both; Dismiss puts focus back on Open in Apple. */
export const TestAppleDoesNotOpen = {
    name: 'Test: Open in Apple, not taken',
    tags: TEST,
    args: { openApple: fn(() => Promise.resolve(false)) },
    render: (args) => <Live {...args} />,
    play: async ({ canvasElement, args }) => {
        const dialog = dialogOf(canvasElement);
        args.copy.mockClear();
        const openInApple = within(dialog).getByRole('button', { name: 'Open in Apple' });
        await userEvent.click(openInApple);
        await expect(await within(dialog).findByText('Link copied')).toBeInTheDocument();
        await expect(dialog).toHaveTextContent('Apple Calendar did not open.');
        await expect(args.copy).toHaveBeenCalledWith(FEED);

        const message = dialog.querySelector('[data-testid="calendar-sync-message"]');
        await userEvent.click(within(message).getByRole('button'));
        await waitFor(() => expect(openInApple).toHaveFocus());
    },
};

/* ---------- Fit ---------- */

/** What the open Modal gets wrong: anything clipped, a Button on two lines, the two Buttons off one line. */
const fitFaults = (dialog) => {
    const clipped = [...dialog.querySelectorAll('*')]
        .filter((el) => !el.closest('.visually-hidden') && el.tagName !== 'INPUT')
        .filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible')
        .map((el) => `clipped: ${el.textContent.trim().slice(0, 40)}`);
    const buttons = ['Copy link', 'Open in Apple'].map((name) => within(dialog).getByRole('button', { name }));
    const wrapped = buttons
        .filter((button) => button.getBoundingClientRect().height > 1.5 * parseFloat(getComputedStyle(button).lineHeight) + 16)
        .map((button) => `button on two lines: ${button.textContent}`);
    const [first, second] = buttons.map((button) => Math.round(button.getBoundingClientRect().top));
    const outside = dialog.getBoundingClientRect().right > dialog.parentElement.closest('[data-fit]').getBoundingClientRect().right
        ? ['Modal wider than the screen'] : [];
    return [...new Set([...clipped, ...wrapped, ...(first === second ? [] : ['Buttons off one line']), ...outside])];
};

const fitStory = (width) => ({
    name: `Test: Modal fits at ${width}`,
    tags: [...TEST, 'measures-layout'],
    // The widest state: a message and the link in its field.
    args: { initialMessage: 'copyByHand' },
    render: (args) => (
        <div data-fit style={{ inlineSize: width, blockSize: 800 }}>
            <Framed {...args} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await document.fonts.ready;
        await expect(fitFaults(dialogOf(canvasElement))).toEqual([]);
    },
});

export const TestModalFitAt1280 = fitStory(1280);
export const TestModalFitAt1024 = fitStory(1024);
