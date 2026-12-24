import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import CalendarSyncModal, { GOOGLE_ADD_BY_URL, TOOLTIP_APPLE, TOOLTIP_GOOGLE } from '@/flows/toolkit/sessions/CalendarSyncModal.jsx';
import * as stories from './CalendarSyncModal.stories.jsx';

export const ANATOMY = [
    { label: 'Modal', selector: '[role="dialog"]', component: 'Modal, 6 columns', description: 'Passive: Close only. Opens the same from every entry point', side: 'top', at: 'start', holds: true },
    { label: 'Title', selector: '.plus-dialog-title', component: 'Heading', description: '"Calendar sync"', side: 'start', at: 'middle' },
    { label: 'Subtitle', selector: '.plus-dialog-description', component: 'Page-specific', description: 'What syncing does, ending in Learn more, which opens the help article in a new tab', side: 'start', at: 'middle' },
    { label: 'Close', selector: '.plus-close-btn', component: 'CloseButton, subtle', description: 'Closes the Modal; focus returns to the control that opened it', side: 'end', at: 'start' },
    { label: 'Google Calendar', selector: '[data-calendar="google"]', component: 'Card, default, clickable as a whole, with its mark as a decorative Image at --image-xl', description: 'The Google Calendar mark, Use GCal, then what choosing it does: Copy link copies the feed link. Its Tooltip gives how often Google updates', side: 'start', at: 'middle' },
    { label: 'Apple Calendar', selector: '[data-calendar="apple"]', component: 'Card, default, clickable as a whole, with its mark as a decorative Image at --image-xl', description: 'The Apple Calendar mark, Use iCal, then what choosing it does: Open in Apple hands the link to the system. Its Tooltip gives how often Apple updates', side: 'end', at: 'middle' },
];

export const RULES = [
    'The link subscribes a calendar to all of the tutor’s sessions; there is no way to add one session.',
    'A message claims a copy only when the link was copied; when the clipboard is refused the link shows in a field to copy by hand.',
    'When Apple Calendar does not take the link, the link is copied instead.',
    'A message stays until it is dismissed or the Modal closes.',
    'One press hands the link over once. With both calendars under way, the message is about the one chosen last.',
];

/** Each calendar's button, by the name its mark, label and action line give it. */
const GOOGLE = 'Use GCal Copy link';
const APPLE = 'Use iCal Open in Apple';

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
    <div inert style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2)', width: '100%' }}>
        <CalendarSyncModal {...props} />
    </div>
);
Framed.propTypes = CalendarSyncModal.propTypes;

/** The same, live, for the stories that press its buttons. */
const Live = (props) => (
    <div style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2)', width: '100%' }}>
        <CalendarSyncModal {...props} />
    </div>
);
Live.propTypes = CalendarSyncModal.propTypes;

const renderPage = () => (
    <PartPage
        figmaNode="16341:49795"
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
    title: 'Screens/Toolkit/Sessions/Calendar sync modal',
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
    parameters: { redline: { gallery: true } },
    name: 'Calendar sync modal',
    tags: ['!dev'],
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
        await expect(within(dialog).getAllByRole('button').length).toBe(3);
        await expect(within(dialog).getByRole('button', { name: 'Close' })).toBeInTheDocument();
        // No delay line: each tile's Tooltip gives its calendar's delay, and Learn more the rest.
        await expect(dialog).not.toHaveTextContent('Sessions always shows the latest');
        // Each calendar is one button: its mark (decorative, the name says which calendar), its name and what it does.
        const tiles = [GOOGLE, APPLE].map((name) => within(dialog).getByRole('button', { name }));
        // Each tile's delay, its Tooltip on hover and focus, is also its description for screen readers.
        await expect(tiles[0]).toHaveAccessibleDescription(TOOLTIP_GOOGLE);
        await expect(tiles[1]).toHaveAccessibleDescription(TOOLTIP_APPLE);
        for (const tile of tiles) {
            await expect(tile).toHaveClass('plus-container-card');
            await expect(tile.tagName).toBe('BUTTON');
            await expect(tile.querySelector('img')).toHaveAttribute('alt', '');
        }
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

        await userEvent.tab();
        await expect(within(dialog).getByRole('button', { name: GOOGLE })).toHaveFocus();
        await waitFor(() => expect(document.body.querySelector('[role="tooltip"]')).toHaveTextContent(TOOLTIP_GOOGLE));
        await userEvent.tab();
        await expect(within(dialog).getByRole('button', { name: APPLE })).toHaveFocus();
        await waitFor(() => expect(document.body.querySelector('[role="tooltip"]')).toHaveTextContent(TOOLTIP_APPLE));

        args.onClose.mockClear();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(args.onClose).toHaveBeenCalledTimes(1));
        await userEvent.click(close);
        await expect(args.onClose).toHaveBeenCalledTimes(2);
    },
};

/** Copy link copies the feed link, says so, and stays; Dismiss puts focus back on the Google tile. */
export const TestCopyLink = {
    name: 'Test: Copy link, then Dismiss',
    tags: TEST,
    render: (args) => <Live {...args} />,
    play: async ({ canvasElement, args }) => {
        const dialog = dialogOf(canvasElement);
        args.copy.mockClear();
        const copyLink = within(dialog).getByRole('button', { name: GOOGLE });
        // The tile is a button as a whole: Enter chooses it.
        copyLink.focus();
        await userEvent.keyboard('{Enter}');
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
        await userEvent.click(within(dialog).getByRole('button', { name: GOOGLE }));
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
        // Space chooses the tile too.
        within(dialog).getByRole('button', { name: APPLE }).focus();
        await userEvent.keyboard(' ');
        await waitFor(() => expect(args.openApple).toHaveBeenCalledWith('webcal://app.example.edu/calendar/feed/sample-token.ics'));
        await expect(dialog.querySelector('[data-testid="calendar-sync-message"]')).toBeNull();
        await expect(args.copy).not.toHaveBeenCalled();
    },
};

/** Open in Apple, not taken: the link is copied instead and the message says both; Dismiss puts focus back on the Apple tile. */
export const TestAppleDoesNotOpen = {
    name: 'Test: Open in Apple, not taken',
    tags: TEST,
    args: { openApple: fn(() => Promise.resolve(false)) },
    render: (args) => <Live {...args} />,
    play: async ({ canvasElement, args }) => {
        const dialog = dialogOf(canvasElement);
        args.copy.mockClear();
        const openInApple = within(dialog).getByRole('button', { name: APPLE });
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

/** What the open Modal gets wrong: anything clipped, a tile's name or action on two lines, the two tiles off one line. */
const fitFaults = (dialog) => {
    const clipped = [...dialog.querySelectorAll('*')]
        .filter((el) => !el.closest('.visually-hidden') && el.tagName !== 'INPUT')
        .filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible')
        .map((el) => `clipped: ${el.textContent.trim().slice(0, 40)}`);
    const buttons = [GOOGLE, APPLE].map((name) => within(dialog).getByRole('button', { name }));
    const wrapped = buttons
        .flatMap((button) => [...button.querySelectorAll('.body-default, .body-sm')])
        .filter((line) => line.getBoundingClientRect().height > 1.5 * parseFloat(getComputedStyle(line).lineHeight))
        .map((line) => `on two lines: ${line.textContent}`);
    const [first, second] = buttons.map((button) => Math.round(button.getBoundingClientRect().top));
    const outside = dialog.getBoundingClientRect().right > dialog.parentElement.closest('[data-fit]').getBoundingClientRect().right
        ? ['Modal wider than the screen'] : [];
    return [...new Set([...clipped, ...wrapped, ...(first === second ? [] : ['tiles off one line']), ...outside])];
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

// Tags written here: Storybook reads a story's tags statically and cannot see them through fitStory().
export const TestModalFitAt1280 = { ...fitStory(1280), tags: ['!dev', 'measures-layout'] };
export const TestModalFitAt1024 = { ...fitStory(1024), tags: ['!dev', 'measures-layout'] };
