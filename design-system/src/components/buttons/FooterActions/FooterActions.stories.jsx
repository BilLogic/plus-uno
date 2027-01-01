import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
    Button,
    FooterActions,
    LinkButton,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
} from '@/components';
import { footerTracks } from '@/storybook-docs/lib/full-bleed-footer.jsx';
import { tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { LONG_SCHOOL, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
import { groupArgTypes } from '@/lib/propGroups.js';

const stageStyle = {
    inlineSize: '560px',
    maxInlineSize: '100%',
    padding: 'var(--modal-pad)',
    background: 'var(--ds-surface-overlay)',
    border: 'var(--border-width-default) solid var(--ds-border)',
    borderRadius: 'var(--radius-lg)',
    boxSizing: 'border-box',
};

const rect = (el) => el.getBoundingClientRect();

const narrowStyle = { inlineSize: '300px' /* demo frame */ };

/** Every label in the footer is drawn whole. */
const expectWholeLabels = async (footer) => {
    for (const label of footer.querySelectorAll('.plus-btn-text')) {
        await expect(label.scrollWidth, `"${label.textContent}" is cut`).toBeLessThanOrEqual(label.clientWidth + 1);
    }
};

/**
 * Where each action sits, one list per row, read off the screen: `start` is an
 * action that hugs the start edge, `full` one across the footer, `half` one
 * across half of it, and `track` one across a quarter.
 */
const rowsOf = (footer) => {
    const { box, trackWidth, gap } = footerTracks(footer);
    const isAt = (a, b) => Math.abs(a - b) < 1;
    const rows = new Map();
    for (const action of footer.children) {
        const { top, width } = rect(action);
        let place = 'start';
        if (isAt(width, box.width)) place = 'full';
        else if (isAt(width, trackWidth * 2 + gap)) place = 'half';
        else if (isAt(width, trackWidth)) place = 'track';
        const row = Math.round(top);
        rows.set(row, [...(rows.get(row) ?? []), `${action.textContent}: ${place}`]);
    }
    return [...rows.values()];
};

export default {
    title: 'Components/Buttons/Footer actions',
    component: FooterActions,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { toc: { title: 'On this page' } },
    },
    argTypes: groupArgTypes(FooterActions, {
        leadingAction: { table: { disable: true, category: 'Content' } },
        children: { table: { disable: true, category: 'Content' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
        style: { control: false, table: { disable: true, category: 'Development' } },
    }),
};

/** 1 button: sits in the right half (tracks 3–4) at spacious (48) height. */
export const OneButton = {
    render: () => (
        <div style={stageStyle}>
            <FooterActions>
                <Button text="Got it" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const button = within(footer).getByRole('button', { name: 'Got it' });
        await expect(rect(button).height, 'spacious 48 button height').toBeCloseTo(tokenLength(footer, '--control-xl'), 0);
        await expect(rect(button).left, 'starts on track 3').toBeCloseTo(tracks.span(3, 4).left, 0);
        await expect(rect(button).right, 'ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
    },
};

/** 2 buttons: 50/50 split across tracks 1–2 and 3–4, soft-fill secondary left and primary right. */
export const TwoButtons = {
    render: () => (
        <div style={stageStyle}>
            <FooterActions>
                <Button text="Discard" />
                <Button text="Save" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const discard = within(footer).getByRole('button', { name: 'Discard' });
        const save = within(footer).getByRole('button', { name: 'Save' });
        await expect(rect(discard).height, 'spacious 48 button height').toBeCloseTo(tokenLength(footer, '--control-xl'), 0);
        await expect(getComputedStyle(discard).backgroundColor, 'soft-fill neutral secondary').toBe(
            tokenColor(footer, '--ds-background-neutral')
        );
        await expect(rect(discard).left, 'secondary starts on track 1').toBeCloseTo(tracks.span(1, 2).left, 0);
        await expect(rect(discard).right, 'secondary ends on track 2').toBeCloseTo(tracks.span(1, 2).right, 0);
        await expect(rect(save).left, 'primary starts on track 3').toBeCloseTo(tracks.span(3, 4).left, 0);
        await expect(rect(save).right, 'primary ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
    },
};

/** 3 buttons: one quarter each in tracks 2, 3 and 4; only the rightmost is primary. */
export const ThreeButtons = {
    render: () => (
        <div style={stageStyle}>
            <FooterActions>
                <Button text="Discard" />
                <Button text="Save draft" />
                <Button text="Schedule" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const discard = within(footer).getByRole('button', { name: 'Discard' });
        const draft = within(footer).getByRole('button', { name: 'Save draft' });
        const schedule = within(footer).getByRole('button', { name: 'Schedule' });
        await expect(rect(discard).left, 'first button in track 2').toBeCloseTo(tracks.track(2).left, 0);
        await expect(rect(discard).right, 'first button in track 2').toBeCloseTo(tracks.track(2).right, 0);
        await expect(rect(draft).left, 'second button in track 3').toBeCloseTo(tracks.track(3).left, 0);
        await expect(rect(draft).right, 'second button in track 3').toBeCloseTo(tracks.track(3).right, 0);
        await expect(rect(schedule).left, 'third button in track 4').toBeCloseTo(tracks.track(4).left, 0);
        await expect(rect(schedule).right, 'third button in track 4').toBeCloseTo(tracks.track(4).right, 0);
    },
};

/** "Not now" is a secondary button: `default`, in the left half beside the primary. */
export const DeclineInLeftHalf = {
    render: () => (
        <div style={stageStyle}>
            <FooterActions>
                <Button text="Not now" />
                <Button text="Turn on reminders" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const notNow = within(footer).getByRole('button', { name: 'Not now' });
        const turnOn = within(footer).getByRole('button', { name: 'Turn on reminders' });
        await expect(notNow, 'declining is a default secondary, not subtle').toHaveClass('plus-btn--default');
        await expect(notNow, 'secondary fills its track').toHaveClass('plus-btn--fit-container');
        await expect(rect(notNow).left, 'secondary starts at track 1').toBeCloseTo(tracks.track(1).left, 0);
        await expect(rect(notNow).right, 'secondary ends at track 2').toBeCloseTo(tracks.track(2).right, 0);
        await expect(rect(turnOn).left, 'primary starts at track 3').toBeCloseTo(tracks.track(3).left, 0);
    },
};

/** A subtle first child takes a track like any other action; it does not hug the left edge. */
export const SubtleFillsTrack = {
    render: () => (
        <div style={stageStyle}>
            <FooterActions>
                <Button text="Not now" appearance="subtle" />
                <Button text="Save" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const notNow = within(footer).getByRole('button', { name: 'Not now' });
        await expect(notNow, 'subtle fills its track').toHaveClass('plus-btn--fit-container');
        await expect(rect(notNow).left, 'starts at track 1').toBeCloseTo(tracks.track(1).left, 0);
        await expect(rect(notNow).right, 'ends at track 2').toBeCloseTo(tracks.track(2).right, 0);
    },
};

/** A link that leaves the task hugs the left content edge while filled actions take tracks 3 and 4. */
export const LinkLeft = {
    render: () => (
        <div style={stageStyle}>
            <FooterActions>
                <Button appearance="link" text="Save and exit" />
                <Button text="Save draft" />
                <Button text="Schedule" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const saveExit = within(footer).getByRole('button', { name: 'Save and exit' });
        const draft = within(footer).getByRole('button', { name: 'Save draft' });
        const schedule = within(footer).getByRole('button', { name: 'Schedule' });
        await expect(rect(saveExit).left, 'hugs left content edge').toBeCloseTo(tracks.box.left, 0);
        await expect(rect(saveExit).width, 'hugs label instead of filling tracks 1-2').toBeLessThan(tracks.span(1, 2).width);
        await expect(saveExit, 'drawn as a link').toHaveClass('plus-btn--link');
        await expect(getComputedStyle(saveExit).backgroundColor, 'no fill').toBe('rgba(0, 0, 0, 0)');
        await expect(getComputedStyle(saveExit).color, 'link ink').toBe(tokenColor(footer, '--ds-link'));
        await expect(rect(draft).left, 'secondary in track 3').toBeCloseTo(tracks.track(3).left, 0);
        await expect(rect(draft).right, 'secondary in track 3').toBeCloseTo(tracks.track(3).right, 0);
        await expect(rect(schedule).left, 'primary in track 4').toBeCloseTo(tracks.track(4).left, 0);
        await expect(rect(schedule).right, 'primary in track 4').toBeCloseTo(tracks.track(4).right, 0);
    },
};

/** A leading `danger` "Delete session" action is drawn as a danger link: it hugs the left edge in danger text ink with no fill while filled buttons sit in tracks 3 and 4. */
export const DangerLeft = {
    render: () => (
        <div style={stageStyle}>
            <FooterActions leadingAction={<Button text="Delete session" appearance="danger" />}>
                <Button text="Discard" />
                <Button text="Save" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const del = within(footer).getByRole('button', { name: 'Delete session' });
        const discard = within(footer).getByRole('button', { name: 'Discard' });
        const save = within(footer).getByRole('button', { name: 'Save' });
        await expect(rect(del).left, 'danger text button hugs left content edge').toBeCloseTo(tracks.box.left, 0);
        await expect(rect(del).width, 'danger text button hugs its label').toBeLessThan(tracks.span(1, 2).width);
        await expect(del, 'drawn as a danger link').toHaveClass('plus-btn--danger-link');
        await expect(getComputedStyle(del).backgroundColor, 'ghost background at rest').toBe('rgba(0, 0, 0, 0)');
        await expect(getComputedStyle(del).color, 'danger text ink').toBe(tokenColor(footer, '--ds-text-danger'));
        await expect(rect(discard).left, 'secondary in track 3').toBeCloseTo(tracks.track(3).left, 0);
        await expect(rect(discard).right, 'secondary in track 3').toBeCloseTo(tracks.track(3).right, 0);
        await expect(rect(save).left, 'primary in track 4').toBeCloseTo(tracks.track(4).left, 0);
        await expect(rect(save).right, 'primary in track 4').toBeCloseTo(tracks.track(4).right, 0);
    },
};

/** Edge case: a leading action plus 3 filled buttons places the leading action in track 1 and the 3 filled buttons in tracks 2, 3 and 4. */
export const LeadingWithThreeFilled = {
    render: () => (
        <div style={stageStyle}>
            <FooterActions>
                <Button text="Delete draft" appearance="danger" />
                <Button text="Discard" />
                <Button text="Save draft" />
                <Button text="Schedule" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const deleteDraft = within(footer).getByRole('button', { name: 'Delete draft' });
        const discard = within(footer).getByRole('button', { name: 'Discard' });
        const draft = within(footer).getByRole('button', { name: 'Save draft' });
        const schedule = within(footer).getByRole('button', { name: 'Schedule' });
        await expect(rect(deleteDraft).left, 'leading action starts at track 1 left').toBeCloseTo(tracks.track(1).left, 0);
        await expect(rect(deleteDraft).right, 'leading action stays within track 1').toBeLessThanOrEqual(tracks.track(1).right);
        await expect(rect(discard).left, 'first filled button in track 2').toBeCloseTo(tracks.track(2).left, 0);
        await expect(rect(discard).right, 'first filled button in track 2').toBeCloseTo(tracks.track(2).right, 0);
        await expect(rect(draft).left, 'second filled button in track 3').toBeCloseTo(tracks.track(3).left, 0);
        await expect(rect(draft).right, 'second filled button in track 3').toBeCloseTo(tracks.track(3).right, 0);
        await expect(rect(schedule).left, 'third filled button in track 4').toBeCloseTo(tracks.track(4).left, 0);
        await expect(rect(schedule).right, 'third filled button in track 4').toBeCloseTo(tracks.track(4).right, 0);
    },
};

/** Destructive split: safer alternative secondary on the left (tracks 1–2) and danger primary on the right (tracks 3–4). */
export const DestructiveSplit = {
    render: () => (
        <div style={stageStyle}>
            <FooterActions>
                <Button text="Archive instead" />
                <Button text="Delete note" appearance="danger" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const safer = within(footer).getByRole('button', { name: 'Archive instead' });
        const danger = within(footer).getByRole('button', { name: 'Delete note' });
        await expect(rect(safer).left, 'safer alternative starts on track 1').toBeCloseTo(tracks.span(1, 2).left, 0);
        await expect(rect(safer).right, 'safer alternative ends on track 2').toBeCloseTo(tracks.span(1, 2).right, 0);
        await expect(rect(danger).left, 'danger primary starts on track 3').toBeCloseTo(tracks.span(3, 4).left, 0);
        await expect(rect(danger).right, 'danger primary ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
    },
};

/** Steps footer: Back and Next split 50/50 across tracks 1–2 and 3–4. */
export const Steps = {
    render: () => (
        <div style={stageStyle}>
            <FooterActions>
                <Button text="Back" />
                <Button text="Next" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const back = within(footer).getByRole('button', { name: 'Back' });
        const next = within(footer).getByRole('button', { name: 'Next' });
        await expect(rect(back).left, 'Back starts on track 1').toBeCloseTo(tracks.span(1, 2).left, 0);
        await expect(rect(back).right, 'Back ends on track 2').toBeCloseTo(tracks.span(1, 2).right, 0);
        await expect(rect(next).left, 'Next starts on track 3').toBeCloseTo(tracks.span(3, 4).left, 0);
        await expect(rect(next).right, 'Next ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
    },
};

/** Narrow Panel (400): measured by the footer itself with no prop, so a single action fills tracks 1–4 and two actions split 50/50. */
export const NarrowPanel = {
    parameters: { redline: { gallery: true } },
    render: () => (
        <div style={{ display: 'flex', gap: 'var(--inline-3xl)', flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <PanelContainer width="var(--panel-width-default)">
                <PanelHeader title="Session moved" actions={<PanelCloseAction />} />
                <PanelBody>Thursday’s session with Ana is now at 4:30 PM.</PanelBody>
                <PanelFooter>
                    <FooterActions data-probe="footer-single">
                        <Button text="Got it" appearance="primary" />
                    </FooterActions>
                </PanelFooter>
            </PanelContainer>
            <PanelContainer width="var(--panel-width-default)">
                <PanelHeader title="Edit session" actions={<PanelCloseAction />} />
                <PanelBody>Update the session time or notes.</PanelBody>
                <PanelFooter>
                    <FooterActions data-probe="footer-pair">
                        <Button text="Discard" />
                        <Button text="Save" appearance="primary" />
                    </FooterActions>
                </PanelFooter>
            </PanelContainer>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const singleFooter = canvasElement.querySelector('[data-probe="footer-single"]');
        const singleTracks = footerTracks(singleFooter);
        const gotIt = within(singleFooter).getByRole('button', { name: 'Got it' });
        await expect(rect(gotIt).left, 'single action in 400 Panel starts on track 1').toBeCloseTo(
            singleTracks.span(1, 4).left,
            0
        );
        await expect(rect(gotIt).right, 'single action in 400 Panel ends on track 4').toBeCloseTo(
            singleTracks.span(1, 4).right,
            0
        );

        const pairFooter = canvasElement.querySelector('[data-probe="footer-pair"]');
        const pairTracks = footerTracks(pairFooter);
        const discard = within(pairFooter).getByRole('button', { name: 'Discard' });
        const save = within(pairFooter).getByRole('button', { name: 'Save' });
        await expect(rect(discard).left, 'Discard starts on track 1').toBeCloseTo(pairTracks.span(1, 2).left, 0);
        await expect(rect(discard).right, 'Discard ends on track 2').toBeCloseTo(pairTracks.span(1, 2).right, 0);
        await expect(rect(save).left, 'Save starts on track 3').toBeCloseTo(pairTracks.span(3, 4).left, 0);
        await expect(rect(save).right, 'Save ends on track 4').toBeCloseTo(pairTracks.span(3, 4).right, 0);
    },
};

export const Interactive = {
    render: (args) => (
        <div style={stageStyle}>
            <FooterActions {...args}>
                <Button text="Discard" />
                <Button text="Save" appearance="primary" />
            </FooterActions>
        </div>
    ),
};

/** Two buttons stack when a label needs more than its half, and one longer than the footer ends in an ellipsis; the footer stays inside its well. */
export const Overflow = {
    render: () => (
        <div style={{ width: '300px' /* demo frame */ }}>
            <FooterActions>
                <Button text="Cancel" />
                <Button appearance="primary" text={LONG_SCHOOL} />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expectNoSilentClip(canvasElement);
        await expectInsideWell(canvasElement.firstElementChild.firstElementChild, canvasElement.firstElementChild);
        const [cancel, save] = within(canvasElement).getAllByRole('button');
        await expect(Math.round(save.getBoundingClientRect().height)).toBe(Math.round(cancel.getBoundingClientRect().height));
    },
};

/** Three buttons and a side action, then two and a side action, in a footer too narrow for one row: the side action takes its own row at the start, and the filled buttons stack under it with the last two in halves. */
export const StackedWithLeading = {
    render: () => (
        <div style={{ display: 'grid', gap: 'var(--stack-3xl)', ...narrowStyle }}>
            <FooterActions leadingAction={<Button text="Delete draft" appearance="danger" />}>
                <Button text="Discard" />
                <Button text="Save draft" />
                <Button text="Schedule" appearance="primary" />
            </FooterActions>
            <FooterActions leadingAction={<Button text="Delete session" appearance="danger" />}>
                <Button text="Discard" />
                <Button text="Save" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const [three, two] = canvasElement.querySelectorAll('[data-probe="footer"]');
        await expect(rowsOf(three)).toEqual([['Delete draft: start'], ['Discard: full'], ['Save draft: half', 'Schedule: half']]);
        await expect(rowsOf(two)).toEqual([['Delete session: start'], ['Discard: half', 'Save: half']]);
        for (const footer of [three, two]) {
            const [leading, first] = footer.children;
            await expect(rect(leading).left, 'the side action hugs the start edge').toBeCloseTo(rect(footer).left, 0);
            await expect(rect(first).top - rect(leading).bottom, 'the rows sit one track gap apart').toBeCloseTo(footerTracks(footer).gap, 0);
            await expectWholeLabels(footer);
            await expectInsideWell(footer);
        }
    },
};

/** Every other count in a footer too narrow for one row, and labels too long for half of it: each stacks before a label is cut. */
export const StackedCounts = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={{ display: 'grid', gap: 'var(--stack-3xl)', ...narrowStyle }}>
            <FooterActions>
                <Button text="Discard" />
                <Button text="Save draft" />
                <Button text="Schedule" appearance="primary" />
            </FooterActions>
            <FooterActions>
                <LinkButton text="Read the attendance guide" href="#guide" />
                <Button text="Send to supervisor" appearance="primary" />
            </FooterActions>
            <FooterActions leadingAction={<Button text="Delete draft" appearance="danger" />}>
                <Button text="Discard all changes" />
                <Button text="Save draft for later" />
                <Button text="Schedule" appearance="primary" />
            </FooterActions>
            <FooterActions leadingAction={<Button text="Delete session" appearance="danger" />}>
                <Button text="Discard" />
                <Button text={LONG_SCHOOL} appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const [three, one, longThree, longest] = canvasElement.querySelectorAll('[data-probe="footer"]');
        await expect(rowsOf(three), 'three with no side action').toEqual([['Discard: full'], ['Save draft: half', 'Schedule: half']]);
        await expect(rowsOf(one), 'one with a side action').toEqual([['Read the attendance guide: start'], ['Send to supervisor: full']]);
        await expect(rowsOf(longThree), 'a label needs more than its half').toEqual([
            ['Delete draft: start'], ['Discard all changes: full'], ['Save draft for later: full'], ['Schedule: full'],
        ]);
        await expect(rowsOf(longest), 'a label needs more than the footer').toEqual([
            ['Delete session: start'], ['Discard: full'], [`${LONG_SCHOOL}: full`],
        ]);
        for (const footer of [three, one, longThree]) await expectWholeLabels(footer);
        await expectNoSilentClip(longest);
        await expectInsideWell(longest);
    },
};

/** One long label with nothing beside it, in a footer wide enough that one action would take the right half: it takes the row. */
export const StackedLongSingle = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={stageStyle}>
            <FooterActions>
                <Button text="Send this session to my supervisor for review" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        await expect(rowsOf(footer)).toEqual([['Send this session to my supervisor for review: full']]);
        await expectWholeLabels(footer);
    },
};

/** Right to left: the side action hugs the right edge and the last action takes the left half. */
export const StackedRightToLeft = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div dir="rtl" style={narrowStyle}>
            <FooterActions leadingAction={<Button text="Delete draft" appearance="danger" />}>
                <Button text="Discard" />
                <Button text="Save draft" />
                <Button text="Schedule" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const [leading, , draft, schedule] = footer.children;
        await expect(rowsOf(footer)).toEqual([['Delete draft: start'], ['Discard: full'], ['Save draft: half', 'Schedule: half']]);
        await expect(rect(leading).right, 'the side action hugs the right edge').toBeCloseTo(rect(footer).right, 0);
        await expect(rect(schedule).right, 'the last action is left of the one before it').toBeLessThan(rect(draft).left);
    },
};

const RefitDemo = () => {
    const [width, setWidth] = useState(560);
    const [label, setLabel] = useState('Save');
    const [size, setSize] = useState(undefined);
    return (
        <div>
            <Button text="Narrow" onClick={() => setWidth(300)} />
            <Button text="Wide" onClick={() => setWidth(560)} />
            <Button text="Long label" onClick={() => setLabel('Save and tell everyone')} />
            <Button text="Short label" onClick={() => setLabel('Save')} />
            <Button text="Large text" onClick={() => setSize('2.4em')} />
            <Button text="Normal text" onClick={() => setSize(undefined)} />
            {size ? <style>{`[data-probe="footer"] .plus-btn-text { font-size: ${size}; }`}</style> : null}
            <div style={{ inlineSize: `${width}px` }}>
                <RefitFooter label={label} />
            </div>
        </div>
    );
};

/** Memoized, so a new width or text size reaches it from the page alone, never through a render. */
const RefitFooter = React.memo(({ label }) => (
    <FooterActions leadingAction={<Button text="Delete session" appearance="danger" />}>
        <Button text="Discard" />
        <Button text={label} appearance="primary" />
    </FooterActions>
));

/** The footer fits its labels again when its width, a label or the text size changes, both ways, and keeps focus and its layout on screen while it does. */
export const StackedRefits = {
    parameters: { docs: { disable: true } },
    render: () => <RefitDemo />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const press = (name) => userEvent.click(canvas.getByRole('button', { name }));
        const oneRow = () => expect(rowsOf(footer)).toEqual([[expect.stringContaining('Delete session'), 'Discard: track', 'Save: track']]);
        const stacked = (last) => expect(rowsOf(footer)).toEqual([['Delete session: start'], ['Discard: half', `${last}: half`]]);
        const errors = [];
        const onError = (event) => errors.push(event.message);
        window.addEventListener('error', onError);
        try {
            await waitFor(oneRow);
            await press('Narrow');
            await waitFor(() => stacked('Save'));
            await press('Wide');
            await waitFor(oneRow);
            await press('Long label');
            await waitFor(() => stacked('Save and tell everyone'));
            await press('Short label');
            await waitFor(oneRow);
            await press('Large text');
            await waitFor(() => stacked('Save'));
            await press('Normal text');
            await waitFor(oneRow);

            const discard = within(footer).getByRole('button', { name: 'Discard' });
            discard.focus();
            footer.parentElement.style.inlineSize = '300px';
            await waitFor(() => stacked('Save'));
            await expect(discard, 'focus stays where it was').toHaveFocus();
            await userEvent.tab();
            await expect(within(footer).getByRole('button', { name: 'Save' }), 'the next stop is the next action').toHaveFocus();
            await expect(errors, 'no resize loop').toEqual([]);
        } finally {
            window.removeEventListener('error', onError);
        }
    },
};

/** At the very width where the widest label stops fitting its quarter, no width in between cuts it: the footer is in one row with whole labels, or stacked. */
export const StackedAtTheEdge = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={narrowStyle}>
            <FooterActions>
                <Button text="Discard" />
                <Button text="Save draft" />
                <Button text="Schedule" appearance="primary" />
            </FooterActions>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const labels = [...footer.querySelectorAll('.plus-btn-text')];
        // A label's drawn text, to the fraction; `scrollWidth` rounds it away.
        const textWidth = (label) => {
            const range = document.createRange();
            range.selectNodeContents(label);
            return rect(range).width;
        };
        const nextFrame = () => new Promise((resolve) => { requestAnimationFrame(resolve); });
        const { paddingLeft, borderLeftWidth } = getComputedStyle(footer.firstElementChild);
        const widest = Math.max(...labels.map(textWidth)) + 2 * (parseFloat(paddingLeft) + parseFloat(borderLeftWidth));
        const edge = widest * 4 + footerTracks(footer).gap * 3;
        const layouts = new Set();
        for (let width = edge - 0.6; width < edge + 0.4; width += 0.05) {
            footer.parentElement.style.inlineSize = `${width}px`;
            await nextFrame();
            await nextFrame();
            layouts.add(rowsOf(footer).length);
            for (const label of labels) {
                await expect(textWidth(label) - rect(label).width, `"${label.textContent}" is cut at ${width.toFixed(2)}`).toBeLessThan(0.03);
            }
        }
        await expect([...layouts].sort(), 'the sweep crosses from stacked to one row').toEqual([1, 2]);
    },
};
