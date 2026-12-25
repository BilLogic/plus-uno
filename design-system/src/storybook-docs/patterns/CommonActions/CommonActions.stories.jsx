import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays';
import { BAR_TOKEN, TASK_BAR_TOKEN, TASK_STAGE } from '@/storybook-docs/lib/multi-step-task.jsx';
import { fitsCanvas } from '@/storybook-docs/lib/anatomy-asserts.js';
import { expectSectionHeader } from '@/storybook-docs/lib/section-header-asserts.js';
import { expectFullScale, expectNotInert } from '@/storybook-docs/lib/live-example-asserts.js';
import { FitStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { footerTracks } from '@/storybook-docs/lib/full-bleed-footer.jsx';
import { TierActive, TierDanger, TierTypeName } from '../../../components/containers/Modal/modalDemo.jsx';
import {
    APPEARANCES,
    Appearances,
    CardAction,
    Copy,
    EditOne,
    EditRecord,
    MultiStepBar,
    ManyRows,
    ModalFooter,
    ModalLeading,
    PopupFooter,
    Page,
    Reset,
    STAGE,
    Sending,
    PAGE_WIDTH,
} from './commonActionsDemo.jsx';
import { fullSizeStory } from '@/storybook-docs/lib/full-size.jsx';
import * as FullSizeCases from './CommonActionsCases.jsx';

/**
 * Common actions: the pattern page's examples, run in the Storybook tests. Each
 * composes the real Button, IconButton and the hosts the buttons sit in, and
 * each asserts the ruling it shows: one Primary per area, left-aligned under a
 * page form and four tracks in a Modal, Close apart from Cancel, a sending
 * button that keeps its width, the destructive tiers, and the bulk bar.
 *
 * Run: npx vitest run --project=storybook design-system/src/storybook-docs/patterns/CommonActions/CommonActions.stories.jsx
 */
export default {
    // A test harness and the page's figures: `!dev` keeps it out of the sidebar. The page is Patterns/Common actions (CommonActions.mdx).
    title: 'Patterns/Common actions/Examples',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'padded' },
};

const rect = (el) => el.getBoundingClientRect();
const staged = (story, width = STAGE, { fluid = false } = {}) => <FitStage width={width} scrollable fluid={fluid}>{story}</FitStage>;

/* -------------------------------------------------------------- appearances */

/** Every appearance with the word it takes: one Primary, one AI. */
export const AppearancesRow = {
    parameters: { redline: { gallery: true } },
    name: 'Appearances',
    render: () => staged(<Appearances />, STAGE, { fluid: true }),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        for (const [appearance, label] of APPEARANCES) {
            const button = canvas.getByRole('button', { name: label });
            await expect(button.className, `${label} takes the ${appearance} appearance`).toContain(appearance);
            await expect(button).toBeEnabled();
        }
        const primaries = canvasElement.querySelectorAll('.plus-btn--primary, .plus-btn-primary');
        await expect(primaries.length, 'one Primary in the area').toBe(1);
        await userEvent.click(canvas.getByRole('button', { name: 'Add students' }));
        await fitsCanvas(canvasElement);
    },
};

/* --------------------------------------------------------------- placement */

/** A page form: left-aligned under the fields, Primary first, Cancel Subtle. */
export const PlacementPage = {
    name: 'Placement: In a page',
    render: () => staged(<Page />, PAGE_WIDTH),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const save = canvas.getByRole('button', { name: 'Save session' });
        const cancel = canvas.getByRole('button', { name: 'Cancel' });
        const fieldset = canvasElement.querySelector('.plus-fieldset');
        await expect(rect(save).left, 'the buttons start at the fields\' edge').toBeCloseTo(rect(fieldset).left, 0);
        await expect(rect(save).left, 'Primary first').toBeLessThan(rect(cancel).left);
        await expect(cancel.className, 'Cancel is Subtle beside a Primary').toContain('subtle');
        const student = canvas.getByRole('textbox', { name: /Student/ });
        await userEvent.clear(student);
        await userEvent.click(save);
        await expect(await canvas.findByText('Enter the student’s name.'), 'pressing Save validates inline').toBeInTheDocument();
        await settleAnimations(canvasElement.ownerDocument.body);
        await fitsCanvas(canvasElement);
    },
};

/** A Modal: Close in the header, Discard (Default) and the Primary split 50/50, 48 high. */
export const PlacementModal = {
    name: 'Placement: In a Modal',
    render: () => staged(<ModalFooter />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const dialog = canvas.getByRole('dialog');
        const close = within(dialog).getByRole('button', { name: 'Close' });
        const discard = within(footer).getByRole('button', { name: 'Discard' });
        const save = within(footer).getByRole('button', { name: 'Save session' });
        await expect(within(footer).queryByRole('button', { name: 'Cancel' }), 'no Cancel in footers').toBeNull();
        await expect(close, 'Close is an icon button in the header').toHaveTextContent('');
        await expect(rect(close).bottom, 'and sits above the footer').toBeLessThan(rect(footer).top);
        await expect(close, 'Close is not Discard').not.toBe(discard);
        await expect(rect(discard).left, 'Discard starts on track 1').toBeCloseTo(tracks.span(1, 2).left, 0);
        await expect(rect(discard).right, 'Discard ends on track 2').toBeCloseTo(tracks.span(1, 2).right, 0);
        await expect(rect(save).left, 'Save starts on track 3').toBeCloseTo(tracks.span(3, 4).left, 0);
        await expect(rect(save).right, 'Save ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
        await expect(rect(footer).height, 'the footer is 48 high').toBeCloseTo(tokenLength(footer, BAR_TOKEN), 0);
        await expect(save).toBeEnabled();
        await expect(discard).toBeEnabled();
        await fitsCanvas(canvasElement);
    },
};

/** A Modal with a side action: the danger link leads, a secondary and the Primary fill tracks 3 and 4... in the filled tracks. */
export const PlacementModalLeading = {
    name: 'Placement: In a Modal, with a side action',
    render: () => staged(<ModalLeading />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const remove = within(footer).getByRole('button', { name: 'Delete draft' });
        const draft = within(footer).getByRole('button', { name: 'Save draft' });
        const schedule = within(footer).getByRole('button', { name: 'Schedule' });
        await expect(remove.className, 'a destructive side action is a danger link').toContain('danger-link');
        await expect(rect(remove).left, 'it hugs the start edge').toBeCloseTo(tracks.box.left, 0);
        await expect(rect(draft).left, 'the secondary fills track 3').toBeCloseTo(tracks.track(3).left, 0);
        await expect(rect(schedule).right, 'the Primary ends the footer').toBeCloseTo(tracks.track(4).right, 0);
        await expect(within(footer).queryByRole('button', { name: 'Cancel' }), 'no Cancel in footers').toBeNull();
        await fitsCanvas(canvasElement);
    },
};

/** A multi-step task: Save and exit with the link look, Back and Next in tracks 3 and 4, filled 32 buttons in the Frame footer. */
export const PlacementMultiStep = {
    name: 'Placement: In a multi-step task',
    render: () => staged(<MultiStepBar />, TASK_STAGE),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const bar = canvasElement.querySelector('[data-probe="bar"]');
        const column = canvasElement.querySelector('[data-probe="bar-column"]');
        const tracks = footerTracks(column);
        const back = canvas.getByRole('button', { name: 'Back' });
        const next = canvas.getByRole('button', { name: 'Next' });
        await expect(within(bar).queryByRole('button', { name: 'Cancel' }), 'no Cancel in footers').toBeNull();
        const save = canvas.getByRole('button', { name: 'Save and exit' });
        await expect(rect(save).left, 'Save and exit hugs the left edge').toBeCloseTo(tracks.box.left, 0);
        await expect(rect(back).left, 'Back starts on track 3').toBeCloseTo(tracks.track(3).left, 0);
        await expect(rect(next).right, 'Next ends on track 4').toBeCloseTo(tracks.track(4).right, 0);
        await expect(rect(back).height, 'Back is 32 high').toBeCloseTo(tokenLength(canvasElement, '--control-md'), 0);
        await expect(rect(save).height, 'Save and exit is 32 high too').toBeCloseTo(tokenLength(canvasElement, '--control-md'), 0);
        await expect(rect(save).top, 'one line: Save and exit and Back share a top').toBeCloseTo(rect(back).top, 0);
        await expect(rect(bar).height, 'the bar is 52 high under its hairline').toBeCloseTo(tokenLength(canvasElement, TASK_BAR_TOKEN), 0);
        await userEvent.click(back);
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Back' }), 'the first step has no Back').toBeNull());
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Back' }), 'Back is there from step 2').toBeEnabled());
        await fitsCanvas(canvasElement);
    },
};

/** A card: one action that goes somewhere is a link; two actions are a compact pair with no Primary. */
export const PlacementCard = {
    name: 'Placement: In a card',
    render: () => staged(<CardAction />, STAGE, { fluid: true }),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const open = canvas.getByRole('link', { name: 'Open session' });
        await expect(open.className, 'an action that leaves is a link').toContain('link');
        const [alone, pair] = Array.from(canvasElement.querySelectorAll('.plus-container-card-footer'));
        await expect(alone.contains(open), 'in the card\'s footer').toBe(true);
        const reschedule = within(pair).getByRole('button', { name: 'Reschedule' });
        const note = within(pair).getByRole('button', { name: 'Add note' });
        await expect(pair.querySelector('[class*="primary"]'), 'a pair has no Primary').toBeNull();
        await expect(reschedule.className, 'compact').toContain('compact');
        await expect(rect(reschedule).left, 'the pair hugs the start').toBeCloseTo(rect(pair).left, 0);
        await expect(rect(reschedule).left, 'in order').toBeLessThan(rect(note).left);
        await userEvent.click(reschedule);
        await fitsCanvas(canvasElement);
    },
};

/** A Popup that holds choices: compact Clear (Subtle) and Apply (Default) at the end, no Primary. */
export const PlacementPopup = {
    name: 'Placement: In a Popup',
    render: () => staged(<PopupFooter />, 480),
    play: async ({ canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const layer = await waitFor(() => {
            const found = canvasElement.querySelector('.plus-filter-menu');
            expect(found).not.toBeNull();
            return found;
        });
        const clear = within(layer).getByRole('button', { name: 'Clear' });
        const apply = within(layer).getByRole('button', { name: 'Apply' });
        await expect(clear.className, 'Clear is Subtle').toContain('subtle');
        await expect(apply.className, 'Apply is Default').toContain('default');
        await expect(layer.querySelector('[class*="primary"]'), 'no Primary in a Popup').toBeNull();
        await expect(rect(clear).left, 'Clear then Apply').toBeLessThan(rect(apply).left);
        await expect(rect(apply).right, 'at the end of the Popup').toBeGreaterThan(rect(layer).right - rect(layer).width / 3);
        await expect(rect(clear).height, 'compact is 24').toBeCloseTo(tokenLength(canvasElement, '--control-sm'), 0);
        await expect(within(layer).queryByRole('button', { name: 'Cancel' }), 'no Cancel').toBeNull();
    },
};

/* ------------------------------------------------------------------- small */

/** Reset clears the choices without applying them anywhere else. */
export const ResetChoices = {
    name: 'Reset',
    render: () => staged(<Reset />, 480),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        await expect(canvas.getByRole('checkbox', { name: 'Grade 7' })).toBeChecked();
        await userEvent.click(canvas.getByRole('button', { name: 'Reset filters' }));
        await expect(canvas.getByRole('checkbox', { name: 'Grade 7' }), 'Reset clears the choices').not.toBeChecked();
        await fitsCanvas(canvasElement);
    },
};

/** Copy: an icon button beside the value; the confirmation is a "Copied" tooltip, not a Flag. */
export const CopyValue = {
    name: 'Copy',
    render: () => staged(<Copy held />, 480),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const copy = canvas.getByRole('button', { name: 'Copy' });
        await expect(copy.textContent, 'an icon button').toBe('');
        await expect(copy).toBeEnabled();
        await userEvent.click(copy);
        await expect(await within(document.body).findByText('Copied'), 'the tooltip says Copied').toBeInTheDocument();
        await expect(document.body.querySelector('[role="alert"], .plus-flag'), 'no Flag').toBeNull();
    },
};

/** Edit one value in place: the read view is one button and opens an editor. */
export const EditValue = {
    name: 'Edit: one value',
    render: () => staged(<EditOne />, 480),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: /Lincoln Middle/ }));
        const field = await canvas.findByRole('textbox');
        await userEvent.clear(field);
        await userEvent.type(field, 'Riverside Academy{Enter}');
        await expect(await canvas.findByRole('button', { name: /Riverside Academy/ }), 'Enter saves it in place').toBeInTheDocument();
        await fitsCanvas(canvasElement);
    },
};

/** Edit the whole record from More. */
export const EditWholeRecord = {
    name: 'Edit: the whole record',
    render: () => staged(<EditRecord held />, 480),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        // The menu is held open inside the picture, once the picture's element is in state.
        const editItem = await waitFor(() => canvas.getByRole('menuitem', { name: 'Edit' }));
        await expect(editItem, 'Edit sits in the More menu').toBeInTheDocument();
        await expect(canvas.getByRole('menuitem', { name: 'Remove from group' }), 'beside Remove, which is Default').toBeInTheDocument();
        const name = canvas.getByText('Ana Ruiz').getBoundingClientRect();
        const more = canvas.getByRole('button', { name: 'More' }).getBoundingClientRect();
        await expect(Math.abs((name.top + name.height / 2) - (more.top + more.height / 2)), 'the name and More share a center').toBeLessThanOrEqual(0.5);
        await userEvent.click(editItem);
        await fitsCanvas(canvasElement);
    },
};

/* ------------------------------------------------------- destructive tiers */

/** Active: a change that can be undone; the action takes Primary. */
export const TierActiveModal = {
    name: 'Destructive tier: Active',
    render: () => staged(<TierActive />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const action = canvas.getByRole('button', { name: 'Remove from this week' });
        await expect(action.className, 'Primary').toContain('primary');
        await expect(action).toBeEnabled();
        await expect(canvas.getByRole('button', { name: 'Discard' })).toBeEnabled();
        await fitsCanvas(canvasElement);
    },
};

/** Active with Danger: a delete; the action takes Danger. */
export const TierDangerModal = {
    name: 'Destructive tier: Active with Danger',
    render: () => staged(<TierDanger />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const action = canvas.getByRole('button', { name: 'Delete note' });
        await expect(action.className, 'Danger').toContain('danger');
        await expect(action).toBeEnabled();
        await expect(canvas.getByRole('button', { name: 'Archive instead' })).toBeEnabled();
        await fitsCanvas(canvasElement);
    },
};

/** Danger, type the name: Danger enables once the name matches, and the caption carries the reason. */
export const TierTypeNameModal = {
    name: 'Destructive tier: Danger, type the name',
    render: () => staged(<TierTypeName />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const action = canvas.getByRole('button', { name: 'Delete group' });
        await expect(action, 'disabled until the name matches').toBeDisabled();
        await expect(canvas.getByText(/Type Fractions group to enable/), 'the caption says why').toBeInTheDocument();
        await expect(action.getAttribute('title'), 'never a tooltip').toBeNull();
        await userEvent.type(canvas.getByLabelText('Group name'), 'Fractions group');
        await waitFor(() => expect(action).toBeEnabled());
        await fitsCanvas(canvasElement);
    },
};

/* -------------------------------------------------------------- many rows */

/** The bulk bar: the head row holds the select-all, the count, then the actions; no Cancel. */
export const BulkBar = {
    name: 'Many rows: the bulk bar',
    render: () => staged(<ManyRows />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const head = within(canvasElement.querySelector('thead'));
        await expect(head.getByText('2 selected')).toBeInTheDocument();
        await expectSectionHeader(canvasElement, 2);
        await expect(head.getByRole('checkbox', { name: 'Select all rows' }), 'the select-all reports its mixed state').toBePartiallyChecked();
        await expect(head.getByRole('button', { name: 'Remove from group' })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: /Cancel|Clear/ }), 'no Cancel: the checkboxes clear it').toBeNull();
        await expect(canvas.queryByRole('button', { name: /Delete/ }), 'Delete never sits in the bar').toBeNull();

        await userEvent.click(canvas.getByRole('tab', { name: 'Needs follow-up' }));
        await expect(canvas.queryByText('Sofia Ramirez')).toBeNull();
        await expect(canvas.getByText('Noah Williams')).toBeInTheDocument();

        await userEvent.click(canvas.getByRole('tab', { name: 'All students' }));
        await userEvent.click(head.getByRole('checkbox', { name: 'Select all rows' }));
        await userEvent.click(head.getByRole('checkbox', { name: 'Select all rows' }));
        const nameHeader = await waitFor(() => canvas.getByRole('columnheader', { name: /^Name/ }));
        await userEvent.click(within(nameHeader).getByRole('button'));
        await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
        await fitsCanvas(canvasElement);
    },
};

/* -------------------------------------------------------------- key states */

/** The page's picture: the state after the press, drawn from an initial prop because the docs page does not run plays. */
export const SendingShown = {
    name: 'Key state: Sending (shown)',
    render: () => staged(<Sending sending />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        await expect(canvas.getByRole('button', { name: 'Save session' }), 'the spinner button takes no press').toHaveAttribute('aria-disabled', 'true');
        await expect(canvas.getByRole('button', { name: 'Discard' }), 'Discard waits for the save').toBeDisabled();
        await fitsCanvas(canvasElement);
    },
};

/** Sending, tested from a clean start: the button swaps its label for a spinner in place; Discard waits with it. */
export const SendingKeepsWidth = {
    name: 'Test: Sending',
    render: () => staged(<Sending />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const save = canvas.getByRole('button', { name: 'Save session' });
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const before = { width: rect(save).width, height: rect(footer).height };
        await userEvent.click(save);
        await waitFor(() => expect(save).toHaveAttribute('aria-disabled', 'true'));
        await expect(rect(save).width, 'the button keeps its width').toBeCloseTo(before.width, 0);
        await expect(rect(footer).height, 'the footer keeps its height').toBeCloseTo(before.height, 0);
        await expect(canvas.getByRole('button', { name: 'Discard' }), 'Discard waits for the save').toBeDisabled();
        await fitsCanvas(canvasElement);
    },
};

/** Full size: each screen-sized Do/Don't example of the CommonActions page, at its own width in a page view. The pair's "Open full size" link opens these. */
export const FullSizeModalFooterTracksCase = fullSizeStory(FullSizeCases.ModalFooterTracksCase, 1024, 'ModalFooterTracksCase');
export const FullSizeModalFooterInsetCase = fullSizeStory(FullSizeCases.ModalFooterInsetCase, 1024, 'ModalFooterInsetCase');
