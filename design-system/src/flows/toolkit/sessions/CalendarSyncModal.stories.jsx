import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import CalendarSyncModal, {
    ALERT_MS,
    APPLE_FALLBACK_ALERT,
    APPLE_FALLBACK_ALERT_NO_CLIPBOARD,
    DELAY_CAVEAT,
    GOOGLE_ADD_BY_URL,
    GOOGLE_ALERT,
    GOOGLE_ALERT_NO_CLIPBOARD,
    HANDOFF_MS,
    TOOLTIP_GCAL,
    TOOLTIP_ICAL,
} from './CalendarSyncModal.jsx';
import * as stories from './CalendarSyncModal.stories.jsx';

export const ANATOMY = [
    { label: 'Modal', selector: '[role="dialog"]', component: 'Modal, 6 columns', description: 'Covers the page with the Blanket; escape or close button closes it', side: 'top', at: 'start', holds: true },
    { label: 'Title', selector: '.plus-dialog-title', component: 'Heading', description: '"Calendar sync"', side: 'start', at: 'middle' },
    { label: 'Subtitle', selector: '.plus-dialog-description', component: 'Page-specific', description: 'Explanation with "Learn more" link opening help article', side: 'start', at: 'middle' },
    { label: 'Close', selector: '.plus-close-btn', component: 'CloseButton, subtle', description: 'Closes the modal; focus returns to the control that opened it', side: 'end', at: 'start' },
    { label: 'Google Calendar choice', selector: '[data-testid="calendar-sync-gcal"]', component: 'Card with Button', description: 'Google Calendar choice with Copy link button', side: 'start', at: 'middle' },
    { label: 'Apple Calendar choice', selector: '[data-testid="calendar-sync-ical"]', component: 'Card with Button', description: 'Apple Calendar choice with Open in Apple button', side: 'end', at: 'middle' },
    { label: 'Delay line', selector: '.plus-dialog-content p:last-of-type', component: 'Page-specific', description: 'Visible line noting update intervals', side: 'start', at: 'middle' },
];

export const RULES = [
    'Calendar sync subscribes the user to all sessions via an unguessable feed token.',
    'Google updates every 8 to 24 hours and Apple about hourly.',
    'When Apple Calendar does not take the link, the modal falls back to copying the feed link.',
];

const DEFAULT_PROPS = {
    isOpen: true,
    show: true,
    feedHref: 'https://app.example.edu/calendar/feed/sample-token.ics',
    helpHref: 'https://help.example.edu/calendar-sync',
    onClose: fn(),
    copy: fn(() => Promise.resolve()),
    openApple: fn(),
    alertMs: ALERT_MS,
    handoffMs: HANDOFF_MS,
};

/** The Modal over a stand-in screen, still, as the docs draw it: it covers its positioned container. */
const Framed = (props) => (
    <div style={{ position: 'relative', minHeight: 'var(--size-4000)', width: '100%' }}>
        <CalendarSyncModal {...props} />
    </div>
);
Framed.propTypes = CalendarSyncModal.propTypes;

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

/** Default subscribe-only state with Google Calendar and Apple Calendar tiles. */
export const Default = {
    name: 'Default',
    tags: ['!dev'],
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement, args }) => {
        const dialog = canvasElement.querySelector('[role="dialog"]');
        expect(dialog).not.toBeNull();
        const dlg = within(dialog);

        // Fixed copy checks
        await expect(dialog).toHaveTextContent('Calendar sync');
        await expect(dialog).toHaveTextContent('Automatically sync all of your sessions to your favorite calendar app.');
        const learnMore = dlg.getByRole('link', { name: 'Learn more' });
        await expect(learnMore).toHaveAttribute('href', 'https://help.example.edu/calendar-sync');
        await expect(learnMore).toHaveAttribute('target', '_blank');
        await expect(learnMore).toHaveAttribute('rel', expect.stringContaining('noopener'));

        await expect(dlg.getByText('Google Calendar')).toBeInTheDocument();
        await expect(dlg.getByText('Apple Calendar')).toBeInTheDocument();
        const copyBtn = dlg.getByRole('button', { name: 'Copy link' });
        const appleBtn = dlg.getByRole('button', { name: 'Open in Apple' });
        await expect(copyBtn).toBeEnabled();
        await expect(appleBtn).toBeEnabled();

        await expect(dialog).toHaveTextContent(DELAY_CAVEAT);

        // Tooltips on hover and keyboard focus
        copyBtn.focus();
        await userEvent.hover(copyBtn);
        await waitFor(() => expect(document.body.querySelector('[role="tooltip"]')).toHaveTextContent(TOOLTIP_GCAL));
        await userEvent.unhover(copyBtn);

        appleBtn.focus();
        await userEvent.hover(appleBtn);
        await waitFor(() => expect(document.body.querySelector('[role="tooltip"]')).toHaveTextContent(TOOLTIP_ICAL));
        await userEvent.unhover(appleBtn);

        // Escape closes
        copyBtn.focus();
        await userEvent.keyboard('{Escape}');
        await expect(args.onClose).toHaveBeenCalled();

        // Close button calls onClose
        const closeBtn = dlg.getByRole('button', { name: 'Close' });
        await userEvent.click(closeBtn);
        await expect(args.onClose).toHaveBeenCalled();
    },
};

/** Link copied confirmation message inside the modal after Copy link is clicked. */
export const LinkCopied = {
    name: 'Link copied',
    tags: ['!dev'],
    render: (args) => <Framed {...args} alertMs={80} />,
    play: async ({ canvasElement }) => {
        const dialog = canvasElement.querySelector('[role="dialog"]');
        const dlg = within(dialog);

        const copyBtn = dlg.getByRole('button', { name: 'Copy link' });
        await userEvent.click(copyBtn);

        // SectionMessage appears with success copy
        const successMsg = await dlg.findByText('Link copied');
        await expect(successMsg).toBeInTheDocument();
        await expect(dialog).toHaveTextContent(GOOGLE_ALERT);
        const gcalLink = dlg.getByRole('link', { name: 'Open Google Calendar' });
        await expect(gcalLink).toHaveAttribute('href', GOOGLE_ADD_BY_URL);
        await expect(gcalLink).toHaveAttribute('target', '_blank');

        // Hover or focus stays while active
        await userEvent.hover(successMsg);
        await new Promise((resolve) => { setTimeout(resolve, 150); });
        await expect(dlg.getByText('Link copied')).toBeInTheDocument();
        await userEvent.unhover(successMsg);

        // Leaves after its shortened alert time
        await waitFor(() => expect(dlg.queryByText('Link copied')).not.toBeInTheDocument());
        await expect(copyBtn).toBeEnabled();
    },
};

/** Clipboard blocked: read-only selectable TextField is shown with the link and message does not auto-leave. */
export const ClipboardBlocked = {
    name: 'Clipboard blocked',
    tags: ['!dev'],
    render: (args) => (
        <Framed
            {...args}
            copy={fn(() => Promise.reject(new Error('Permission denied')))}
        />
    ),
    play: async ({ canvasElement }) => {
        const dialog = canvasElement.querySelector('[role="dialog"]');
        const dlg = within(dialog);

        const copyBtn = dlg.getByRole('button', { name: 'Copy link' });
        await userEvent.click(copyBtn);

        // Title is Copy the link, body is GOOGLE_ALERT_NO_CLIPBOARD
        await expect(await dlg.findByText('Copy the link')).toBeInTheDocument();
        await expect(dialog).toHaveTextContent(GOOGLE_ALERT_NO_CLIPBOARD);
        await expect(dlg.queryByText('Link copied')).not.toBeInTheDocument();

        // Read-only selectable TextField
        const input = dlg.getByRole('textbox', { name: 'Calendar link' });
        await expect(input).toHaveValue('https://app.example.edu/calendar/feed/sample-token.ics');
        await expect(input).toHaveAttribute('readonly');
    },
};

/** Apple did not open: falls back to Copy link behavior and shows the fallback message. */
export const AppleDidNotOpen = {
    name: 'Apple did not open',
    tags: ['!dev'],
    render: (args) => (
        <Framed
            {...args}
            handoffMs={40}
            alertMs={80}
            openApple={fn()}
        />
    ),
    play: async ({ canvasElement }) => {
        const dialog = canvasElement.querySelector('[role="dialog"]');
        const dlg = within(dialog);

        const appleBtn = dlg.getByRole('button', { name: 'Open in Apple' });
        await userEvent.click(appleBtn);

        // Fallback message shows
        await expect(await dlg.findByText('Link copied')).toBeInTheDocument();
        await expect(dialog).toHaveTextContent(APPLE_FALLBACK_ALERT);

        // Leaves after alertMs
        await waitFor(() => expect(dlg.queryByText('Link copied')).not.toBeInTheDocument());
    },
};

/** Apple did not open and clipboard blocked: shows read-only field with no copied claim. */
export const AppleDidNotOpenClipboardBlocked = {
    name: 'Apple did not open, clipboard blocked',
    tags: ['!dev'],
    render: (args) => (
        <Framed
            {...args}
            handoffMs={40}
            openApple={fn()}
            copy={fn(() => Promise.reject(new Error('Clipboard denied')))}
        />
    ),
    play: async ({ canvasElement }) => {
        const dialog = canvasElement.querySelector('[role="dialog"]');
        const dlg = within(dialog);

        const appleBtn = dlg.getByRole('button', { name: 'Open in Apple' });
        await userEvent.click(appleBtn);

        await expect(await dlg.findByText('Copy the link')).toBeInTheDocument();
        await expect(dialog).toHaveTextContent(APPLE_FALLBACK_ALERT_NO_CLIPBOARD);
        await expect(dlg.queryByText('Link copied')).not.toBeInTheDocument();

        const input = dlg.getByRole('textbox', { name: 'Calendar link' });
        await expect(input).toHaveValue('https://app.example.edu/calendar/feed/sample-token.ics');
        await expect(input).toHaveAttribute('readonly');
    },
};

/* ---------- Fit tests at 1280 and 1024 ---------- */

/** Fit test at 1280 screen width: nothing clipped, Buttons on one line. */
export const TestModalFitAt1280 = {
    name: 'Test: modal fits at 1280',
    tags: ['!dev', 'measures-layout'],
    render: (args) => (
        <div style={{ inlineSize: 1280, blockSize: 800 }}>
            <Framed {...args} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const dialog = canvasElement.querySelector('[role="dialog"]');
        expect(dialog).not.toBeNull();
        const copyBtn = within(dialog).getByRole('button', { name: 'Copy link' });
        const appleBtn = within(dialog).getByRole('button', { name: 'Open in Apple' });

        // Buttons must be on one line (same vertical position)
        const copyRect = copyBtn.getBoundingClientRect();
        const appleRect = appleBtn.getBoundingClientRect();
        expect(Math.abs(copyRect.top - appleRect.top)).toBeLessThan(5);

        // Nothing clipped
        expect(dialog.scrollWidth).toBeLessThanOrEqual(dialog.clientWidth + 1);
        expect(copyBtn.scrollWidth).toBeLessThanOrEqual(copyBtn.clientWidth + 1);
        expect(appleBtn.scrollWidth).toBeLessThanOrEqual(appleBtn.clientWidth + 1);
    },
};

/** Fit test at 1024 screen width: nothing clipped, Buttons on one line. */
export const TestModalFitAt1024 = {
    name: 'Test: modal fits at 1024',
    tags: ['!dev', 'measures-layout'],
    render: (args) => (
        <div style={{ inlineSize: 1024, blockSize: 800 }}>
            <Framed {...args} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const dialog = canvasElement.querySelector('[role="dialog"]');
        expect(dialog).not.toBeNull();
        const copyBtn = within(dialog).getByRole('button', { name: 'Copy link' });
        const appleBtn = within(dialog).getByRole('button', { name: 'Open in Apple' });

        // Buttons must be on one line (same vertical position)
        const copyRect = copyBtn.getBoundingClientRect();
        const appleRect = appleBtn.getBoundingClientRect();
        expect(Math.abs(copyRect.top - appleRect.top)).toBeLessThan(5);

        // Nothing clipped
        expect(dialog.scrollWidth).toBeLessThanOrEqual(dialog.clientWidth + 1);
        expect(copyBtn.scrollWidth).toBeLessThanOrEqual(copyBtn.clientWidth + 1);
        expect(appleBtn.scrollWidth).toBeLessThanOrEqual(appleBtn.clientWidth + 1);
    },
};
