import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Button, ButtonItem, DropdownMenu, Select } from '@/components';
import { expectFocusRing, expectOverlayFocusWithoutRing } from '@/storybook-docs/lib/button-states.js';
import { expectNoStateChange, expectNotAControl } from '@/storybook-docs/lib/label-states.js';
import { LiveAnatomy } from '@/storybook-docs/lib/docs-page-parts.jsx';
import { fitsCanvas, leadersCrossNoOtherPart, markersLevelWithParts } from '@/storybook-docs/lib/anatomy-asserts.js';
import { settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays';
import { expectFullScale, expectNotInert } from '@/storybook-docs/lib/live-example-asserts.js';
import { FitStage, ScrollStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { BAR_TOKEN, WINDOW_HEIGHT } from '@/storybook-docs/lib/multi-step-task.jsx';
import { computedShadow, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { FRAME_LAYOUT } from '../Frame/frameLayout';
import { footerTracks } from '@/storybook-docs/lib/full-bleed-footer.jsx';
import { InAppFrame } from '@/storybook-docs/lib/docs-demo-parts.jsx';
import { FormInPanel } from '@/storybook-docs/patterns/Forms/formHosts.jsx';
import { DetailsFrame, DetailsPanel, FLOAT_STAGE, GoneFrame, InboxFrame, PanelFrame, SessionsBehind } from './panelDemo.jsx';
import { INBOX_STAGE } from '@/storybook-docs/lib/inbox-demo.jsx';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import { PanelActionGroup, PanelBackAction, PanelBody, PanelCloseAction, PanelContainer, PanelDisclaimer, PanelFooter, PanelHeader, PanelMoreAction, PanelOverlay, PanelProvider, PanelSubheader } from './Panel';
import PanelDrawer, { PanelDrawerClose } from './PanelDrawer';
import { fullSizeStory } from '@/storybook-docs/lib/full-size.jsx';
import * as FullSizeCases from './PanelCases.jsx';

/**
 * Panel: the Panel page's examples, run in the Storybook tests. They compose
 * the real Frame, Panel parts, Table and EmptyState. Each type asserts the
 * ruling that defines it: a floating Panel sits on the overlay surface and shadow,
 * draws no Blanket, and leaves the page reachable.
 *
 * Run: npx vitest run --project=storybook design-system/src/components/containers/Panel/Panel.stories.jsx
 */
/** These stories read settled layouts, so the Frame's space motion is held off; its own motion stories live in Frame.stories. */
const settledLayout = (Story) => <MotionPreferenceContext.Provider value><Story /></MotionPreferenceContext.Provider>;

export default {
    decorators: [settledLayout],
    // The page's figures and tests: `!dev` keeps them out of the sidebar. Panel.mdx attaches to this meta, so the page is Components/Containers/Panel.
    title: 'Components/Containers/Panel',
    component: PanelContainer,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'padded' },
};

const rect = (el) => el.getBoundingClientRect();

/** The stage under which the Panel cannot dock beside 720 of content, so it floats. */
const sized = (story, width = FLOAT_STAGE) => <FitStage width={width} scrollable>{story}</FitStage>;

const frameParts = (canvasElement) => {
    const frame = canvasElement.querySelector('.plus-frame');
    return {
        frame,
        panel: () => frame.querySelector('.plus-frame__panel'),
        surface: frame.querySelector('.plus-frame__surface'),
        canvas: within(canvasElement),
    };
};

/** A floating Panel: the overlay surface and shadow over the page, full height at the right edge, and no Blanket layer anywhere. */
const expectFloating = async (canvasElement) => {
    await expectNotInert(canvasElement);
    await expectFullScale(canvasElement);
    const { frame, panel, surface } = frameParts(canvasElement);
    await waitFor(() => expect(panel(), 'the Panel is open').not.toBeNull());
    const el = panel();
    await expect(getComputedStyle(el).position, 'over the page').toBe('absolute');
    await expect(getComputedStyle(el).backgroundColor, 'the overlay surface').toBe(tokenColor(frame, '--ds-surface-overlay'));
    await expect(getComputedStyle(el).borderInlineStartColor, 'the material edge').toBe(tokenColor(frame, '--ds-border-material'));
    await expect(getComputedStyle(el).boxShadow, 'the overlay shadow').toBe(computedShadow(frame, 'var(--ds-shadow-overlay)'));
    await expect(rect(el).top, 'full height, from the top').toBeCloseTo(rect(frame).top, 0);
    await expect(rect(el).right, 'at the right edge').toBeCloseTo(rect(frame).right, 0);
    await expect(canvasElement.querySelector('.plus-frame__blanket, .plus-modal-blanket'), 'a Panel never has a Blanket').toBeNull();
    // The page under it is not covered by a layer of its own: only the Panel stands over it.
    const hit = document.elementFromPoint(rect(surface).left + 40, rect(surface).top + 40);
    await expect(frame.contains(hit) && !hit.closest('.plus-frame__panel'), 'a point on the page lands on the page').toBe(true);
    await fitsCanvas(canvasElement);
};

/* ------------------------------------------------------------------ types */

/** Details: a quick look at a row, floating over the right of the page. */
export const TypeDetails = {
    name: 'Type: Details',
    render: () => sized(<DetailsFrame />),
    play: async ({ canvasElement }) => {
        await expectFloating(canvasElement);
        const { frame, panel } = frameParts(canvasElement);
        await expect(panel(), 'named for the record').toHaveAccessibleName('Session details');
        const splitter = within(panel()).getByRole('separator', { name: /resize/i });
        await expect(Number(splitter.getAttribute('aria-valuemin')), 'it resizes from no narrower than 320').toBeGreaterThanOrEqual(FRAME_LAYOUT.panelMin);
        await expect(Number(splitter.getAttribute('aria-valuemax')), 'to no wider than 640').toBeLessThanOrEqual(FRAME_LAYOUT.panelMax);
        const row = frame.querySelector('tbody tr:nth-child(2)');
        await expect(row.className, 'the picked row stays highlighted').toMatch(/highlighted/);
        const header = panel().querySelector('.plus-panel-header');
        const body = panel().querySelector('[data-probe="body"]');
        const footer = panel().querySelector('.plus-panel-footer');
        await expect(within(header).getByRole('button', { name: 'Close' })).toHaveClass('plus-btn--subtle');
        await expect(within(header).queryByRole('button', { name: 'Edit' }), 'Edit moved out of the header').toBeNull();
        await expect(within(header).queryByRole('button', { name: 'Previous' }), 'Previous moved out of the header').toBeNull();
        await expect(within(header).queryByRole('button', { name: 'Next' }), 'Next moved out of the header').toBeNull();
        await expect(within(header).queryByRole('button', { name: 'More actions' }), 'empty More is hidden').toBeNull();
        await expect(within(body).getByRole('button', { name: 'Edit' }), 'Edit sits with the Session block').toBeInTheDocument();
        await expect(footer, 'a stepping panel has a footer even while reading').not.toBeNull();
        await expect(within(footer).getByRole('button', { name: 'Previous' })).toHaveClass('plus-btn--subtle');
        await expect(within(footer).getByRole('button', { name: 'Next' })).toHaveClass('plus-btn--subtle');
        await userEvent.click(within(body).getByRole('button', { name: 'Edit' }));
        await expect(within(panel()).getByRole('button', { name: 'Save' })).toBeInTheDocument();
        await userEvent.click(within(panel()).getByRole('button', { name: 'Save' }));
        await waitFor(() => expect(within(panel()).queryByRole('button', { name: 'Save' })).toBeNull());
    },
};

/** Notifications: the Inbox, a start-side `PanelOverlay` opened from the bell beside the account name: beside the Sidebar, 360 wide, over the page with no Blanket. Escape and an outside press close it and focus returns to the bell. */
export const TypeNotifications = {
    name: 'Type: Notifications',
    render: () => sized(<InboxFrame />, INBOX_STAGE),
    play: async ({ canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const canvas = within(canvasElement);
        const inbox = canvas.getByRole('complementary', { name: 'Inbox' });
        const sidebar = canvasElement.querySelector('.plus-frame__sidebar');
        await expect(rect(inbox).width, '360 wide (--inbox-width)').toBeCloseTo(tokenLength(canvasElement, '--inbox-width'), 0);
        await expect(rect(inbox).left, 'docked beside the Sidebar, on its end edge').toBeCloseTo(rect(sidebar).right, 0);
        await expect(canvasElement.querySelector('.plus-frame__blanket, .plus-modal-blanket'), 'no Blanket').toBeNull();
        const page = canvasElement.querySelector('.plus-frame__surface');
        await expect(rect(inbox).left < rect(page).right && rect(inbox).right > rect(page).left, 'over the page, not beside it').toBe(true);
        const bell = canvas.getByRole('button', { name: /^Inbox/ });
        await expect(bell, 'the bell is pressed while the Inbox is open').toHaveAttribute('aria-pressed', 'true');

        const p = within(inbox);
        await expect(p.getByRole('tab', { name: /Unread/ })).toBeInTheDocument();
        await expect(p.getByRole('tab', { name: 'All' })).toBeInTheDocument();
        await expect(p.getByRole('button', { name: 'Mark all as read' })).toBeInTheDocument();
        await expect(p.queryByRole('button', { name: /^Show/ }), 'no Show filter').toBeNull();
        await expect(p.queryByRole('button', { name: 'Archive all' }), 'no Archive all').toBeNull();
        await expect(p.getByRole('button', { name: /settings/i }), 'the settings gear stays').toBeInTheDocument();

        // Escape closes it and returns focus to the bell.
        p.getByRole('tab', { name: /Unread/ }).focus();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.queryByRole('complementary', { name: 'Inbox' })).toBeNull());
        await expect(bell, 'Escape returns focus to the bell').toHaveFocus();

        // A press on the bell opens it again; a press outside closes it and leaves focus where it landed.
        await userEvent.click(bell);
        await expect(canvas.getByRole('complementary', { name: 'Inbox' })).toBeInTheDocument();
        await expect(bell, 'the bell is its own toggle, not an outside press').toHaveAttribute('aria-pressed', 'true');
        await userEvent.click(canvas.getByRole('heading', { name: 'Sessions' }));
        await waitFor(() => expect(canvas.queryByRole('complementary', { name: 'Inbox' })).toBeNull());
        await expect(bell, 'an outside press does not pull focus back').not.toHaveFocus();

        // From the keyboard it opens with no animation, and Close returns focus to the bell.
        bell.focus();
        await userEvent.keyboard('{Enter}');
        const opened = await canvas.findByRole('complementary', { name: 'Inbox' });
        await expect(opened, 'a keyboard open is unanimated').toHaveAttribute('data-instant', 'keyboard');
        await userEvent.click(within(opened).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(canvas.queryByRole('complementary', { name: 'Inbox' })).toBeNull());
        await expect(bell, 'Close returns focus to the bell').toHaveFocus();
    },
};

/* ---------------------------------------------------------------- anatomy */

const ANATOMY_DETAILS_PARTS = [
    { selector: '.plus-frame__splitter', label: 'Splitter', side: 'top', at: 'start' },
    { selector: '[data-probe="head"]', label: 'Header', side: 'end', at: 'middle', outset: -4, outsetX: -10 },
    { selector: '[data-probe="body"]', label: 'Body', side: 'end', at: 'middle', outset: -4, outsetX: -10 },
];

export const AnatomyDetails = {
    name: 'Anatomy: Details',
    render: () => (
        <LiveAnatomy live scrollable width={FLOAT_STAGE} title="Details with its parts numbered" parts={ANATOMY_DETAILS_PARTS}>
            <DetailsFrame />
        </LiveAnatomy>
    ),
    play: async ({ canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        await markersLevelWithParts(canvasElement, ANATOMY_DETAILS_PARTS);
        leadersCrossNoOtherPart(canvasElement, ANATOMY_DETAILS_PARTS);
        const { panel } = frameParts(canvasElement);
        await userEvent.click(within(panel()).getByRole('button', { name: 'Edit' }));
        await expect(within(panel()).getByRole('button', { name: 'Save' })).toBeInTheDocument();
        await userEvent.click(within(panel()).getByRole('button', { name: 'Discard' }));
        await waitFor(() => expect(within(panel()).queryByRole('button', { name: 'Save' })).toBeNull());
    },
};

const ANATOMY_INBOX_PARTS = [
    { selector: '.plus-panel-header', label: 'Header', side: 'end', at: 'middle', outset: -4 },
    { selector: '.plus-tabs-list', label: 'Tabs', side: 'end', at: 'middle', outset: -3 },
    { selector: '.plus-panel-body', label: 'Items', side: 'end', at: 'middle', outset: -4 },
];

export const AnatomyNotifications = {
    name: 'Anatomy: Notifications',
    render: () => (
        <LiveAnatomy live scrollable width={INBOX_STAGE} title="Notifications with its parts numbered" parts={ANATOMY_INBOX_PARTS}>
            <InboxFrame />
        </LiveAnatomy>
    ),
    play: async ({ canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        await markersLevelWithParts(canvasElement, ANATOMY_INBOX_PARTS);
        leadersCrossNoOtherPart(canvasElement, ANATOMY_INBOX_PARTS);
        const inbox = within(canvasElement).getByRole('complementary', { name: 'Inbox' });
        const p = within(inbox);
        await userEvent.click(p.getByRole('tab', { name: 'All' }));
        await waitFor(() => expect(inbox.querySelectorAll('.plus-notification-item')).toHaveLength(4));
        await userEvent.click(p.getByRole('tab', { name: /Unread/ }));
        await waitFor(() => expect(inbox.querySelectorAll('.plus-notification-item')).toHaveLength(3));
        await userEvent.click(p.getByRole('button', { name: 'Mark all as read' }));
        await expect(p.getByRole('heading', { name: 'You are all caught up.' })).toBeInTheDocument();
    },
};

/* ------------------------------------------------------------ width story */

/** The stage renders full size at `width` and scrolls horizontally if wider than the docs column: the Panel is always in view. Details is open on Ben Okafor's row. */
const WidthStage = ({ width }) => (
    <ScrollStage width={width} height={WINDOW_HEIGHT} data-probe="stage">
        <InAppFrame height="100%" panel={<DetailsPanel />} panelLabel="Session details" panelStorageKey={null} panelOpen>
            <SessionsBehind />
        </InAppFrame>
    </ScrollStage>
);

/** Lay the stage out at `px`: the Frame measures its own box, so resizing the holder is what a width drag does. */
const setStageWidth = (canvasElement, px) => {
    canvasElement.querySelector('[data-probe="stage"]').style.inlineSize = `${px}px`;
};

const panelMode = (canvasElement, mode) => waitFor(() => expect(
    canvasElement.querySelector('.plus-frame__panel')?.className ?? '',
    `the Panel is ${mode}`,
).toContain(`plus-frame__panel--${mode}`));

const expectNoBlanket = (canvasElement) => expect(
    canvasElement.querySelector('.plus-frame__blanket, .plus-modal-blanket'),
    'no Blanket at any width',
).toBeNull();

/** Floating: over the Page on the overlay surface and shadow, keeping the picked row highlighted. */
const expectOverlay = async (canvasElement) => {
    await expectNotInert(canvasElement);
    await expectFullScale(canvasElement);
    const { frame, panel } = frameParts(canvasElement);
    await panelMode(canvasElement, 'overlay');
    await expect(getComputedStyle(panel()).position, 'floating over the Page').toBe('absolute');
    await expect(getComputedStyle(panel()).boxShadow, 'floating: the overlay shadow').toBe(computedShadow(frame, 'var(--ds-shadow-overlay)'));
    await expect(getComputedStyle(panel()).backgroundColor, 'floating: the overlay surface').toBe(tokenColor(frame, '--ds-surface-overlay'));
    await expect(frame.querySelector('tbody tr:nth-child(2)').className, 'Ben Okafor\'s row stays highlighted').toMatch(/highlighted/);
    await expectNoBlanket(canvasElement);
};

/** Width behavior: Details floats over the Page at every width with no Blanket, capped at 320 under 1024 and full width under 768. */
export const ResponsiveWidth = {
    name: 'Width behavior',
    args: { width: 1440 },
    parameters: { fullPage: true, layout: 'padded', controls: { include: ['width'] } },
    argTypes: {
        width: { control: { type: 'range', min: 600, max: 1600, step: 8 }, description: 'The Frame\'s own width, in px.', table: { category: 'Docs' } },
    },
    render: WidthStage,
    play: async ({ canvasElement }) => {
        const { frame } = frameParts(canvasElement);
        await expectOverlay(canvasElement);
        await expect(frame.querySelector('.plus-frame__sidebar--docked'), 'at 1440 the Sidebar stays docked').not.toBeNull();
        await expect(frameParts(canvasElement).panel().offsetWidth, 'at 1440 Details opens at 400').toBeCloseTo(FRAME_LAYOUT.panelDefault, 0);

        setStageWidth(canvasElement, FRAME_LAYOUT.contentFloor + FRAME_LAYOUT.panelDefault - 64);
        await expectOverlay(canvasElement);

        setStageWidth(canvasElement, FRAME_LAYOUT.dockMin - 64);
        await panelMode(canvasElement, 'overlay');
        // Read the token once: a probe inside waitFor mutates the DOM, which re-runs waitFor forever.
        const narrowest = tokenLength(frame, '--panel-min-width');
        await waitFor(() => expect(frameParts(canvasElement).panel().offsetWidth, 'under 1024 the Panel is capped at its narrowest').toBeCloseTo(narrowest, 0));
        await expectNoBlanket(canvasElement);

        const narrow = FRAME_LAYOUT.fullWidthBelow - 128;
        setStageWidth(canvasElement, narrow);
        await panelMode(canvasElement, 'overlay');
        await waitFor(() => expect(frameParts(canvasElement).panel().offsetWidth, 'under 768 the Panel is full width').toBeCloseTo(narrow, 0));
        await expectNoBlanket(canvasElement);
    },
};

/** At 1440 Details floats over the Page at 400 on the overlay surface and shadow, with the Sidebar docked and no Blanket. */
export const Width = {
    parameters: { fullPage: true },
    name: 'Width: 1440',
    args: { width: 1440 },
    render: WidthStage,
    play: async ({ canvasElement }) => {
        setStageWidth(canvasElement, 1440); // docs-literal
        await expectOverlay(canvasElement);
        const { frame, panel } = frameParts(canvasElement);
        await expect(frame.querySelector('.plus-frame__sidebar--docked'), 'the Sidebar stays docked').not.toBeNull();
        await expect(panel().offsetWidth, 'default 400 width').toBeCloseTo(FRAME_LAYOUT.panelDefault, 0);
    },
};

/** The title's level follows what the Panel is: beside the page it is an h2, under the page's h1. */
export const TitleBesidePageIsH2 = {
    parameters: { fullPage: true },
    name: 'Heading: beside the page',
    args: { width: 1440 },
    render: WidthStage,
    play: async ({ canvasElement }) => {
        setStageWidth(canvasElement, 1440); // docs-literal
        await expectOverlay(canvasElement);
        const { panel } = frameParts(canvasElement);
        await expect(panel(), 'a Panel beside the page is not a dialog').toHaveAttribute('role', 'complementary');
        await expect(within(panel()).getByRole('heading', { level: 2, name: /Ben Okafor/ })).toBeVisible();
        await expect(within(panel()).queryByRole('heading', { level: 1 }), 'the page keeps the only h1').toBeNull();
    },
};

/** A Panel that blocks the page is a dialog of its own, so its title is the h1. Under 768 it takes the whole width and does. */
export const TitleBlockingIsH1 = {
    parameters: { fullPage: true },
    name: 'Heading: blocking the page',
    args: { width: 1440 },
    render: WidthStage,
    play: async ({ canvasElement }) => {
        setStageWidth(canvasElement, FRAME_LAYOUT.fullWidthBelow - 128);
        await waitFor(() => expect(frameParts(canvasElement).panel(), 'a blocking Panel is a dialog').toHaveAttribute('role', 'dialog'));
        const { panel } = frameParts(canvasElement);
        await expect(within(panel()).getByRole('heading', { level: 1, name: /Ben Okafor/ })).toBeVisible();
    },
};

/* ------------------------------------------------------------- key states */

/** Editing: the same Panel with the form open and its 4-track footer; Save returns to reading with no footer. */
export const KeyEditing = {
    name: 'Key state: Editing',
    render: () => sized(<DetailsFrame editing />),
    play: async ({ canvasElement }) => {
        await expectFloating(canvasElement);
        const { panel } = frameParts(canvasElement);
        await expect(panel().offsetWidth, 'narrow Panel is 400 wide').toBeCloseTo(FRAME_LAYOUT.panelDefault, 0);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        await expect(rect(footer).height, 'the footer is 48 high').toBeCloseTo(tokenLength(footer, BAR_TOKEN), 0);
        await expect(within(footer).queryByRole('button', { name: 'Cancel' }), 'no Cancel in footers').toBeNull();
        const discard = within(footer).getByRole('button', { name: 'Discard' });
        const save = within(footer).getByRole('button', { name: 'Save' });
        await expect(rect(discard).left, 'Discard starts on track 1').toBeCloseTo(tracks.span(1, 2).left, 0);
        await expect(rect(discard).right, 'Discard ends on track 2').toBeCloseTo(tracks.span(1, 2).right, 0);
        await expect(rect(save).left, 'Save starts on track 3').toBeCloseTo(tracks.span(3, 4).left, 0);
        await expect(rect(save).right, 'Save ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
        await userEvent.click(save);
        await waitFor(() => expect(canvasElement.querySelector('[data-probe="footer"]'), 'reading shows no footer').toBeNull());
    },
};

/** With a form: a short edit of a row, the page still in view, the Panel's own footer under the fields. */
export const KeyWithForm = {
    name: 'Key state: With a form',
    render: () => <FitStage width={1024} scrollable><FormInPanel /></FitStage>, // docs-literal
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const discard = within(footer).getByRole('button', { name: 'Discard' });
        const save = within(footer).getByRole('button', { name: 'Save' });
        await expect(rect(footer).height, 'the Panel’s footer is 48 high').toBeCloseTo(tokenLength(footer, BAR_TOKEN), 0);
        await expect(within(footer).queryByRole('button', { name: 'Cancel' }), 'Close in the header dismisses, so no Cancel').toBeNull();
        await expect(rect(discard).left, 'Discard starts on track 1').toBeCloseTo(tracks.span(1, 2).left, 0);
        await expect(rect(save).right, 'Save ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
        await expect(canvas.getByText('Sessions'), 'the page stays in view beside the edit').toBeVisible();
        const student = canvas.getByLabelText(/Student/);
        await userEvent.type(student, 'Ana Ruiz');
        await expect(student).toHaveValue('Ana Ruiz');
    },
};

/** Record gone: the row no longer exists, so the body shows its empty state and a way back. */
export const KeyRecordGone = {
    name: 'Key state: Record gone',
    render: () => sized(<GoneFrame />),
    play: async ({ canvasElement }) => {
        await expectFloating(canvasElement);
        const { panel } = frameParts(canvasElement);
        // The Panel fades in under reduced motion, so wait for it to finish.
        await waitFor(() => expect(within(panel()).getByText('This session no longer exists')).toBeVisible());
        await waitFor(() => expect(within(panel()).getByRole('button', { name: 'Back to sessions' }), 'a way back').toBeVisible());
    },
};

/** Under 1024: too narrow to float beside the table, so the Panel is capped at its narrowest, still with no Blanket. */
export const KeyUnder1024 = {
    name: 'Key state: Under 1024',
    render: () => sized(<PanelFrame label="Session details" panel={<DetailsPanel />} />, FRAME_LAYOUT.dockMin - 124),
    play: async ({ canvasElement }) => {
        // The Frame measures itself on mount and its Sidebar leaves; a leaving Sidebar is inert.
        await waitFor(() => expect(canvasElement.querySelector('.plus-frame__sidebar[data-leaving]'), 'the Sidebar has left').toBeNull());
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const { frame, panel } = frameParts(canvasElement);
        await waitFor(() => expect(panel()).not.toBeNull());
        const narrowest = tokenLength(frame, '--panel-min-width');
        await waitFor(() => expect(panel().offsetWidth, 'capped at its narrowest').toBeCloseTo(narrowest, 0));
        await expect(canvasElement.querySelector('.plus-frame__blanket, .plus-modal-blanket'), 'no Blanket').toBeNull();
        await fitsCanvas(canvasElement);
    },
};

/* ------------------------------------------------------- the parts alone */

/** The parts on their own, outside a Frame: a standalone Panel sits on the page ground at the width it is given. */
const SESSION_NOTE = "Review warm-up problems and practice goals before Thursday's math session.";

/** A two-line title keeps the plain Close button level with the first line. */
export const TwoLineTitle = {
    render: () => (
        <PanelContainer width="var(--panel-min-width)" id="panel-two-line-title">
            <PanelHeader
                title="Alexandria Bartholomew · weekly slot change"
                actions={<PanelCloseAction />}
            />
            <PanelBody>{SESSION_NOTE}</PanelBody>
        </PanelContainer>
    ),
    play: async ({ canvasElement }) => {
        const panel = canvasElement.querySelector('#panel-two-line-title');
        const header = panel.querySelector('.plus-panel-header');
        const heading = within(header).getByRole('heading');
        const close = within(header).getByRole('button', { name: 'Close' });
        await expect(close).toHaveClass('plus-btn--subtle');
        if (navigator.userAgent.includes('jsdom')) return;
        const range = document.createRange();
        range.selectNodeContents(heading.firstChild);
        const lines = [...range.getClientRects()].filter((r) => r.width > 0);
        await expect(lines.length, 'the title wraps onto two lines').toBeGreaterThanOrEqual(2);
        const firstLineCenter = lines[0].top + lines[0].height / 2;
        const closeBox = rect(close);
        const closeCenter = closeBox.top + closeBox.height / 2;
        await expect(Math.abs(closeCenter - firstLineCenter), 'Close stays level with the first line').toBeLessThanOrEqual(3);
    },
};

/** Full composition: back, title and actions in the header, a subheader, the body, and a footer with its disclaimer. */
export const FullComposition = () => (
    <PanelContainer width="var(--panel-width-default)" id="panel-full">
        <PanelHeader
            backAction={<PanelBackAction />}
            title="Session details"
            actions={<PanelActionGroup><PanelMoreAction /><PanelCloseAction /></PanelActionGroup>}
        />
        <PanelSubheader>Thursday, 4:00 PM</PanelSubheader>
        <PanelBody>{SESSION_NOTE}</PanelBody>
        <PanelFooter>
            <PanelDisclaimer>Changes save automatically.</PanelDisclaimer>
            <Button appearance="primary" text="Done" />
        </PanelFooter>
    </PanelContainer>
);

FullComposition.play = async ({ canvasElement }) => {
    const panel = canvasElement.querySelector('#panel-full');
    await expect(getComputedStyle(panel).width, 'opens at the default width').toBe(`${tokenLength(panel, '--panel-width-default')}px`);
    const canvas = within(panel);
    await expect(canvas.getByRole('heading', { name: 'Session details' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Back' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'More actions' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Close' })).toBeVisible();
    await expect(canvas.getByText('Thursday, 4:00 PM')).toBeVisible();
    await expect(canvas.getByText('Changes save automatically.')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Done' })).toBeVisible();
};

/** The smallest Panel: a header and a body. */
export const MinimalHeaderAndBody = () => (
    <PanelContainer id="panel-minimal">
        <PanelHeader title="Quick notes" />
        <PanelBody>Worked through two-step equations and checked three exit-ticket problems.</PanelBody>
    </PanelContainer>
);

MinimalHeaderAndBody.play = async ({ canvasElement }) => {
    const panel = canvasElement.querySelector('#panel-minimal');
    await expect(within(panel).getByRole('heading', { name: 'Quick notes' })).toBeVisible();
    await expect(panel.querySelector('.plus-panel-footer'), 'no footer unless one is given').toBeNull();
    await expect(getComputedStyle(panel).width, 'with no width given, the default').toBe(`${tokenLength(panel, '--panel-width-default')}px`);
};

/** Width from the provider: a Panel with no width of its own takes `PanelProvider`'s, shared by every Panel under it. */
export const WidthFromProvider = () => (
    <PanelProvider defaultWidth="480px" /* demo frame */>
        <PanelContainer id="panel-provider-width">
            <PanelHeader title="Wide Panel" />
            <PanelBody>Session notes and lesson materials follow the PanelProvider width.</PanelBody>
        </PanelContainer>
    </PanelProvider>
);

WidthFromProvider.play = async ({ canvasElement }) => {
    const panel = canvasElement.querySelector('#panel-provider-width');
    await expect(getComputedStyle(panel).width).toBe(`${tokenLength(panel, '--width-3000')}px`);
};

const PLAYGROUND_WIDTHS = ['var(--panel-min-width)', 'var(--panel-width-default)', 'var(--panel-max-width)'];

/** Playground: set the width from the table, then change the title and the body. */
export const Playground = {
    args: {
        width: 'var(--panel-width-default)',
        title: 'Session details',
        body: SESSION_NOTE,
    },
    argTypes: {
        width: { control: 'select', options: PLAYGROUND_WIDTHS, description: 'The Panel\'s width: the narrowest, the default or the widest its splitter allows.' },
        title: { control: 'text', table: { disable: true } },
        body: { control: 'text', table: { disable: true } },
    },
    render: ({ width, title, body }) => (
        <PanelContainer width={width} id="panel-playground">
            <PanelHeader title={title} actions={<PanelActionGroup><PanelCloseAction /></PanelActionGroup>} />
            <PanelBody>{body}</PanelBody>
        </PanelContainer>
    ),
    play: async ({ canvasElement, args }) => {
        const panel = canvasElement.querySelector('#panel-playground');
        await expect(getComputedStyle(panel).width).toBe(`${tokenLength(panel, '--panel-width-default')}px`);
        await expect(within(panel).getByRole('heading', { name: args.title })).toBeVisible();
    },
};

/* ------------------------------------------------------------------- states */

const Subject = () => (
    <PanelContainer width="var(--panel-width-default)">
        <PanelHeader title="Session details" actions={<PanelActionGroup><PanelCloseAction /></PanelActionGroup>} />
        <PanelBody>{SESSION_NOTE}</PanelBody>
    </PanelContainer>
);
const root = (canvasElement) => canvasElement.querySelector('.plus-panel');

/** Rest: the Panel at its width, named by its title. */
export const Rest = {
    render: () => <Subject />,
    play: async ({ canvasElement }) => {
        await expect(getComputedStyle(root(canvasElement)).width).toBe(`${tokenLength(root(canvasElement), '--panel-width-default')}px`);
        await expect(within(canvasElement).getByText('Session details')).toBeVisible();
    },
};

/** Hovered: a Panel has no hover layer, so nothing moves. */
export const Hovered = {
    render: () => <Subject />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(root(canvasElement), ':hover', 'panel');
    },
};

/** Pressed: no pressed layer either. */
export const Pressed = {
    render: () => <Subject />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(root(canvasElement), ':active', 'panel');
    },
};

/** Focused: not a control, so Tab skips it. */
export const Focused = {
    render: () => <Subject />,
    play: async ({ canvasElement }) => {
        await expectNotAControl(root(canvasElement), 'panel');
    },
};

/** Full size: each screen-sized Do/Don't example of the Panel page, at its own width in a page view. The pair's "Open full size" link opens these. */
export const FullSizeFloatsNoBlanket = fullSizeStory(FullSizeCases.FloatsNoBlanket, 1024, 'FloatsNoBlanket');
export const FullSizePanelOnBlanket = fullSizeStory(FullSizeCases.PanelOnBlanket, 1024, 'PanelOnBlanket');
export const FullSizeOneFloatingPanel = fullSizeStory(FullSizeCases.OneFloatingPanel, 1024, 'OneFloatingPanel');
export const FullSizeTwoFloatingPanels = fullSizeStory(FullSizeCases.TwoFloatingPanels, 1024, 'TwoFloatingPanels');
export const FullSizeBesideAiPanel = fullSizeStory(FullSizeCases.BesideAiPanel, 1024, 'BesideAiPanel');
export const FullSizeCoversAiPanel = fullSizeStory(FullSizeCases.CoversAiPanel, 1024, 'CoversAiPanel');

/** A trigger that toggles a floating Panel in a positioned host, with a menu and a Select inside. `scrolls` puts both in a page half as tall, where the trigger stays in view. */
const OverlayToggleDemo = ({ scrolls = false, children }) => {
    const [open, setOpen] = React.useState(false);
    const [host, setHost] = React.useState(null);
    const triggerRef = React.useRef(null);
    return (
        <div data-testid="page" style={{ display: 'grid', gap: 'var(--stack-md)', padding: 'var(--page-pad)', justifyItems: 'start', ...(scrolls ? { blockSize: FLOAT_STAGE / 2, overflow: 'auto' } : null) }}>
            <div style={scrolls ? { position: 'sticky', insetBlockStart: 0 } : undefined}>
                <Button ref={triggerRef} text="Open details" onClick={() => setOpen((value) => !value)} />
            </div>
            <div ref={setHost} style={{ position: 'relative', inlineSize: '100%', blockSize: FLOAT_STAGE, border: 'var(--border-width-default) solid var(--ds-border)' }}>
                <PanelOverlay open={open} onOpenChange={setOpen} placement="end" label="Details" container={host} triggerRef={triggerRef}>
                    {children ?? (
                        <PanelContainer>
                            <PanelHeader title="Details" actions={<PanelCloseAction onClick={() => setOpen(false)} />} />
                            <PanelBody>
                                <DropdownMenu trigger={<Button text="More" />}>
                                    <ButtonItem>Edit</ButtonItem>
                                </DropdownMenu>
                                <Select label="Role" options={[{ value: 'a', label: 'Tutor' }]} />
                            </PanelBody>
                        </PanelContainer>
                    )}
                </PanelOverlay>
            </div>
        </div>
    );
};

/** A press opens the floating Panel, it stays on top with the page usable, a menu opens above it, and Escape closes the menu and then the Panel. */
export const OverlayOpensAndCloses = {
    render: () => <OverlayToggleDemo />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const trigger = canvas.getByRole('button', { name: 'Open details' });
        await userEvent.click(trigger);
        const panel = await canvas.findByRole('complementary', { name: 'Details' });
        await waitFor(() => expect(panel.contains(document.activeElement), 'focus is inside').toBe(true));
        const box = rect(panel);
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        await expect(panel.contains(hit), 'the Panel is on top at its center').toBe(true);
        await expect(document.querySelector('[inert]'), 'the page has no inert part').toBeNull();
        await userEvent.click(within(panel).getByRole('button', { name: 'More' }));
        const item = await within(document.body).findByRole('menuitem', { name: 'Edit' });
        const itemBox = rect(item);
        const above = document.elementFromPoint(itemBox.left + itemBox.width / 2, itemBox.top + itemBox.height / 2);
        await expect(item.contains(above), 'the menu opens above the Panel').toBe(true);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(within(document.body).queryByRole('menuitem', { name: 'Edit' })).toBeNull());
        await expect(canvas.getByRole('complementary', { name: 'Details' }), 'the first Escape closed only the menu').toBeInTheDocument();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.queryByRole('complementary', { name: 'Details' })).toBeNull());
        await expect(trigger, 'focus is back on the trigger').toHaveFocus();
        await userEvent.click(trigger);
        await canvas.findByRole('complementary', { name: 'Details' });
        await userEvent.click(canvasElement);
        await waitFor(() => expect(canvas.queryByRole('complementary', { name: 'Details' })).toBeNull());
    },
};

/** Opened from a page that has been scrolled down, the floating Panel comes into view with its header. */
export const OverlayOpensInView = {
    render: () => <OverlayToggleDemo scrolls />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const page = canvas.getByTestId('page');
        page.scrollTop = page.scrollHeight;
        await userEvent.click(canvas.getByRole('button', { name: 'Open details' }));
        const panel = await canvas.findByRole('complementary', { name: 'Details' });
        await waitFor(() => expect(panel.contains(document.activeElement), 'focus is inside').toBe(true));
        const header = within(panel).getByRole('heading', { name: 'Details' });
        await waitFor(() => expect(rect(header).top, 'the header is in view').toBeGreaterThanOrEqual(rect(page).top));
        await expect(rect(header).bottom, 'the header is in view').toBeLessThanOrEqual(rect(page).bottom);
    },
};

/** Holding only text, the floating Panel takes focus itself and draws no ring: it is not a control. */
export const OverlayTextOnlyFocus = {
    render: () => (
        <OverlayToggleDemo>
            <PanelContainer>
                <PanelHeader title="Details" />
                <PanelBody>Ran 45 minutes over.</PanelBody>
            </PanelContainer>
        </OverlayToggleDemo>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectOverlayFocusWithoutRing(canvas.getByRole('button', { name: 'Open details' }), () => canvas.queryByRole('complementary', { name: 'Details' }), 'panel');
    },
};

/** Close inside takes the focus instead, and shows the ring. */
export const OverlayControlFocus = {
    render: () => <OverlayToggleDemo />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        canvas.getByRole('button', { name: 'Open details' }).focus({ focusVisible: true });
        await userEvent.keyboard('{Enter}');
        const close = await canvas.findByRole('button', { name: 'Close' });
        await waitFor(() => expect(close).toHaveFocus());
        await expectFocusRing(canvasElement, close, 'close in the panel');
    },
};

/**
 * A body keeps the bar's place on the Panel's own pad. A body with its own pad
 * keeps none. Either way both sides look even before anything scrolls.
 */
export const TestEvenSides = {
    name: 'Test: a body has even sides with its own pad or the Panel’s',
    render: () => (
        <>
            {[undefined, { paddingInline: 'var(--pad-x-xs)' }].map((style, i) => (
                <PanelContainer key={i} aria-label={`Panel ${i + 1}`}>
                    <PanelBody style={style}>Ran 45 minutes over.</PanelBody>
                </PanelContainer>
            ))}
        </>
    ),
    play: async ({ canvasElement }) => {
        const bodies = [...canvasElement.querySelectorAll('.plus-panel-body')];
        await expect(bodies).toHaveLength(2);
        await waitFor(() => bodies.forEach((body) => {
            const { paddingLeft, paddingRight } = getComputedStyle(body);
            expect(parseFloat(paddingRight) + body.offsetWidth - body.clientWidth, 'kept place and end pad make the start pad').toBe(parseFloat(paddingLeft));
        }));
    },
};

const filtersDrawer = (side, extra) => (
    <PanelDrawer label="Session filters" side={side} trigger={<Button text={`Filters from the ${side}`} />} {...extra}>
        <PanelHeader title="Session filters" actions={<PanelDrawerClose><PanelCloseAction /></PanelDrawerClose>} />
        <PanelBody>Show sessions from this week, for your own students.</PanelBody>
        <PanelFooter>
            <span />
            <PanelDrawerClose><Button text="Apply" /></PanelDrawerClose>
        </PanelFooter>
    </PanelDrawer>
);

export const AsADrawer = () => (
    <div style={{ display: 'flex', gap: 'var(--stack-lg)', flexWrap: 'wrap' }}>
        {filtersDrawer('end')}
        {filtersDrawer('start')}
        {filtersDrawer('bottom', { snapPoints: [0.5, 0.9] })}
    </div>
);

AsADrawer.play = async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    const trigger = within(canvasElement).getByRole('button', { name: 'Filters from the end' });
    await userEvent.click(trigger);
    await waitFor(() => expect(page.getByRole('dialog', { name: 'Session filters' })).toBeVisible());
    // The drawer is on screen a moment before focus moves in, and Escape pressed in between does nothing.
    await waitFor(() => expect(page.getByRole('dialog').contains(document.activeElement)).toBe(true));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
    trigger.blur();
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Filters from the bottom' }));
    // Resting at half height, the footer is still on screen.
    await waitFor(() => expect(rect(page.getByRole('button', { name: 'Apply' })).bottom).toBeLessThanOrEqual(window.innerHeight + 1));
    await waitFor(() => expect(page.getByRole('dialog').contains(document.activeElement)).toBe(true));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
    document.activeElement.blur();
};

const PageHeldDrawer = () => {
    const [open, setOpen] = React.useState(false);
    return (
        <>
            <Button text="Open from the page" onClick={() => setOpen(true)} />
            <PanelDrawer label="Session filters" side="bottom" snapPoints={[0.5, 0.9]} open={open} onOpenChange={setOpen}>
                <PanelHeader title="Session filters" />
            </PanelDrawer>
        </>
    );
};

export const DrawerReopenedByThePage = () => <PageHeldDrawer />;

DrawerReopenedByThePage.play = async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    const opener = within(canvasElement).getByRole('button', { name: 'Open from the page' });
    const height = () => canvasElement.ownerDocument.querySelector('.plus-panel-drawer-view').style.height;
    await userEvent.click(opener);
    const handle = await waitFor(() => page.getByRole('button', { name: 'Resize Session filters' }));
    handle.focus();
    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() => expect(height()).toBe('90dvh'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
    await userEvent.click(opener);
    await waitFor(() => expect(height()).toBe('50dvh'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
    document.activeElement.blur();
};
