import { expectOverlayExit, settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays';
import { readQuestion } from '@/storybook-docs/lib/read-question.js';
import { inTestRunner, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';
import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import Modal, { MODAL_HEIGHTS, MODAL_WIDTHS, MODAL_WIDTH_PX } from './Modal';
import { askPerson, Button, ButtonItem, ColorPicker, DatePicker, DropdownMenu, FlagGroup, FooterActions, IconButton, PanelBody, PanelCloseAction, PanelContainer, PanelHeader, PanelOverlay, Popup, Select, TextField, Tooltip, useFlagQueue } from '@/components';
import { footerTracks } from '@/storybook-docs/lib/full-bleed-footer.jsx';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { probe, px, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { LiveAnatomy } from '@/storybook-docs/lib/docs-page-parts.jsx';
import { fitsCanvas, leadersCrossNoOtherPart, markersLevelWithParts } from '@/storybook-docs/lib/anatomy-asserts.js';
import { expectFullScale, expectNotInert } from '@/storybook-docs/lib/live-example-asserts.js';
import { FitStage, ScrollStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { FormInModal } from '@/storybook-docs/patterns/Forms/formHosts.jsx';
import { openOverlay } from '@/lib/overlay.js';
import { BAR_TOKEN } from '@/storybook-docs/lib/multi-step-task.jsx';
import * as Demo from './modalDemo.jsx';
import { LONG_TUTOR, LONG_TOPIC, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
import { fullSizeStory } from '@/storybook-docs/lib/full-size.jsx';
import * as FullSizeCases from './ModalCases.jsx';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

/** The stand-in screen the docs draw the overlay at: the Large mode, and a short page. */
const SCREEN = { width: 1024, height: 520 };

/** Modal widths at 1024: 4 · 6 · 8 · 10 screen columns plus 2 × 20. */
const WIDTHS_AT_1024 = {
    '4-col': MODAL_WIDTH_PX['4-col'][1],
    '6-col': MODAL_WIDTH_PX['6-col'][1],
    '8-col': MODAL_WIDTH_PX['8-col'][1],
    '10-col': MODAL_WIDTH_PX['10-col'][1],
};

const bodyCopy = (
    <p style={{ margin: 0, ...typeStyle('body-default') }}>
        Move Thursday’s session with Ana Ruiz to 4:30 PM? Ana and her tutor get an email with the new time.
    </p>
);

const longBody = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
        {Array.from({ length: 12 }, (_, i) => (
            <p key={i} style={{ margin: 0, ...typeStyle('body-default') }}>
                {`Paragraph ${i + 1}: long body content, so the body scrolls once the modal reaches its cap.`}
            </p>
        ))}
    </div>
);

const footerActions = (
    <FooterActions>
        <Button text="Discard" onClick={() => {}} />
        <Button text="Move session" appearance="primary" onClick={() => {}} />
    </FooterActions>
);

const footerWithAction = (action) => (
    <FooterActions>
        <Button text="Discard" onClick={() => {}} />
        <Button text={action} appearance="primary" onClick={() => {}} />
    </FooterActions>
);

const dialogs = (canvas) => canvas.getAllByRole('dialog');
const documentOf = (canvasElement) => within(canvasElement.ownerDocument.body);
const dialogNamed = (canvasElement, name) => documentOf(canvasElement).queryByRole('dialog', { name });
const expectDialogGone = (canvasElement, name) =>
    waitFor(() => expect(dialogNamed(canvasElement, name)).toBeNull());

export default {
    title: 'Components/Containers/Modal',
    component: Modal,
    tags: ['!dev', '!autodocs'],
    argTypes: {
        children: { table: { disable: true } },
        style: { table: { disable: true } },
        onOpenChange: { table: { disable: true } },
        footer: { table: { disable: true } },
        primaryButton: { table: { disable: true } },
        secondaryButton: { table: { disable: true } },
        title: {
            control: 'text',
            table: { category: 'Slots' },
        },
        width: {
            // The prop also takes a number or a CSS length; the options are the named widths.
            optionsUnchecked: true,
            control: 'inline-radio',
            options: MODAL_WIDTHS,
            table: { category: 'Design' },
        },
        height: {
            control: 'inline-radio',
            options: MODAL_HEIGHTS,
            table: { category: 'Design' },
        },
        id: {
            control: false,
            table: { disable: true, category: 'Development' },
        },
        className: {
            control: false,
            table: { disable: true, category: 'Development' },
        },
    },
};

/** A 6-col, hug modal in its Blanket: the blanket, the pads and the modal centered. */
export const Overview = {
    render: () => (
        <Demo.ModalStage title="Move session" screenHeight={SCREEN.height} footer={footerActions}>
            {bodyCopy}
        </Demo.ModalStage>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const overlay = canvasElement.querySelector('.plus-modal-blanket');
        const [modal] = dialogs(canvas);
        const style = getComputedStyle(modal);
        await expect(style.paddingTop, 'Modal/pad').toBe(`${tokenLength(canvasElement, '--modal-pad')}px`);
        const pad = tokenLength(canvasElement, '--modal-pad');
        await expect(pad, '--modal-pad is 20').toBe(20);
        for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
            await expect(style[`padding${side}`], `pad ${pad} on the ${side.toLowerCase()}`).toBe(`${pad}px`);
        }
        await expect(style.rowGap, 'Modal/stack-md').toBe(`${tokenLength(canvasElement, '--modal-stack-md')}px`);
        const header = modal.querySelector('.plus-dialog-header');
        const footer = modal.querySelector('.plus-dialog-footer');
        await expect(getComputedStyle(header).gap, 'Modal header gap').toBe(`${tokenLength(canvasElement, '--modal-inline-sm')}px`);
        await expect(getComputedStyle(header).gap, 'Modal header gap is 8px').toBe('8px');
        await expect(getComputedStyle(footer).gap, 'Modal footer gap').toBe(`${tokenLength(canvasElement, '--modal-inline-sm')}px`);
        await expect(getComputedStyle(footer).gap, 'Modal footer gap is 8px').toBe('8px');
        await expect(style.borderTopLeftRadius, 'Modal/radius').toBe(`${tokenLength(canvasElement, '--modal-radius')}px`);
        await expect(style.borderTopLeftRadius, 'Modal radius is 16').toBe('16px');
        await expect(getComputedStyle(footer).borderBottomLeftRadius, 'footer inner corners are square').toBe('0px');
        const overlayStyle = getComputedStyle(overlay);
        await expect(overlayStyle.paddingLeft, 'Overlay/pad-x').toBe(`${tokenLength(canvasElement, '--blanket-pad-x')}px`);
        await expect(overlayStyle.paddingTop, 'Overlay/pad-y').toBe(`${tokenLength(canvasElement, '--blanket-pad-y')}px`);
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await expect(getComputedStyle(overlay).backgroundColor, `blanket fill (${mode})`).toBe(token('--ds-blanket'));
            await expect(getComputedStyle(modal).backgroundColor, `overlay material (${mode})`).toBe(token('--ds-surface-material-overlay'));
            await expect(getComputedStyle(modal).outlineColor, `material edge (${mode})`).toBe(token('--ds-border-material'));
            await expect(getComputedStyle(modal).boxShadow, `shadow blocking (${mode})`).toBe(probe(canvasElement, 'boxShadow', 'var(--ds-shadow-blocking)'));
        });
    },
};

/** 4-col · 6-col · 8-col · 10-col at the 1024 screen: 355 · 520 · 685 · 851. */
export const Widths = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
            {MODAL_WIDTHS.map((width) => (
                <Demo.ModalStage key={width} title={`width="${width}"`} width={width} screenHeight={320} footer={footerActions}>
                    {bodyCopy}
                </Demo.ModalStage>
            ))}
        </div>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const modals = dialogs(canvas);
        for (const [i, width] of MODAL_WIDTHS.entries()) {
            await expect(modals[i].getBoundingClientRect().width, `width ${width} at 1024`).toBeCloseTo(WIDTHS_AT_1024[width], 0);
        }
    },
};

/** Hug grows with its content up to the screen less the blanket pad, then scrolls; Fill sits at that height. */
export const Heights = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
            <Demo.ModalStage title='height="hug", short' screenHeight={SCREEN.height} footer={footerActions}>
                {bodyCopy}
            </Demo.ModalStage>
            <Demo.ModalStage title='height="hug", long' screenHeight={SCREEN.height} footer={footerActions}>
                {longBody}
            </Demo.ModalStage>
            <Demo.ModalStage title='height="fill"' screenHeight={SCREEN.height} height="fill" footer={footerActions}>
                {bodyCopy}
            </Demo.ModalStage>
        </div>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const [short, long] = dialogs(canvas);
        const cap = SCREEN.height - 2 * tokenLength(canvasElement, '--blanket-pad-y');
        await expect(short.getBoundingClientRect().height, 'a short hug modal hugs').toBeLessThan(cap);
        await expect(long.getBoundingClientRect().height, 'a long hug modal stops at the cap').toBeCloseTo(cap, 0);
        const body = long.querySelector('.plus-dialog-body');
        await expect(body.scrollHeight, 'the long body scrolls').toBeGreaterThan(body.clientHeight);
        await expect(body, 'a body that scrolls is a tab stop').toHaveAttribute('tabindex', '0');
    },
};

const fields = (rows) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
        {rows.map(([label, value]) => (
            <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <span style={{ ...typeStyle('heading-xs'), color: 'var(--ds-text)' }}>{label}</span>
                <span style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)' }}>{value}</span>
            </div>
        ))}
    </div>
);

const STUDENTS = ['Ana Ruiz', 'Ben Okafor', 'Chloe Tran', 'Diego Alvarez', 'Emma Chen', 'Farah Haddad', 'Gabe Miller', 'Hana Sato', 'Isaac Reyes', 'Jada Brooks', 'Kai Nguyen', 'Lena Fischer'];

const sessionTabs = [
    {
        key: 'details',
        label: 'Details',
        content: fields([['Tutor', 'Kim Lee'], ['Time', 'Thursday, 4:30–5:15 PM'], ['Location', 'Room 204 · Lincoln High']]),
    },
    {
        key: 'students',
        label: 'Students',
        content: fields(STUDENTS.map((name, i) => [name, `Lincoln Middle · session ${i + 1} · attended, notes filed`])),
    },
    { key: 'notes', label: 'Notes', content: bodyCopy },
];

const saveActions = (
    <FooterActions>
        <Button text="Discard" onClick={() => {}} />
        <Button text="Save" appearance="primary" onClick={() => {}} />
    </FooterActions>
);

export const Tabs = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
            <Demo.ModalStage title="Session settings" screenHeight={SCREEN.height} tabs={sessionTabs} footer={saveActions} />
            <Modal
                inline="static"
                open
                screenWidth={SCREEN.width}
                screenHeight={SCREEN.height}
                title="Session settings"
                width="8-col"
                height="fill"
                tabs={sessionTabs}
                defaultActiveTab="students"
                onOpenChange={() => {}}
                footer={saveActions}
            />
        </div>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const [hug, fill] = dialogs(canvas);
        const cap = SCREEN.height - 2 * tokenLength(canvasElement, '--blanket-pad-y');
        const tabsOf = (modal) => within(modal).getAllByRole('tab');
        const panelOf = (modal) => within(modal).getByRole('tabpanel');

        const group = hug.querySelector('.plus-dialog-header-group');
        await expect(group.querySelector('[role="tablist"]'), 'the tablist is in the header').not.toBeNull();
        await expect(getComputedStyle(group).rowGap, 'Modal/stack-sm').toBe(`${tokenLength(canvasElement, '--modal-stack-sm')}px`);

        await userEvent.click(tabsOf(hug)[0]);
        await expect(panelOf(hug)).toHaveAttribute('aria-labelledby', tabsOf(hug)[0].id);
        await userEvent.keyboard('{ArrowRight}');
        await expect(tabsOf(hug)[1]).toHaveFocus();
        await expect(tabsOf(hug)[1]).toHaveAttribute('aria-selected', 'true');
        await userEvent.keyboard('{Home}');
        await expect(tabsOf(hug)[0]).toHaveFocus();
        await expect(tabsOf(hug)[0]).toHaveAttribute('aria-selected', 'true');

        await expect(hug.getBoundingClientRect().height, 'a short tab hugs').toBeLessThan(cap);
        await userEvent.click(within(hug).getByRole('tab', { name: 'Students' }));
        await waitFor(() => expect(hug.getBoundingClientRect().height, 'a long tab stops at the cap').toBeCloseTo(cap, 0));

        await expect(fill.getBoundingClientRect().height, 'fill sits at the cap').toBeCloseTo(cap, 0);
        const body = panelOf(fill);
        await expect(body.scrollHeight, 'the long tab scrolls').toBeGreaterThan(body.clientHeight);
    },
};

export const BodyMinHeight = {
    render: () => (
        <Demo.ModalStage title="Short body" screenHeight={320} footer={saveActions}>
            <p style={{ margin: 0, ...typeStyle('body-default') }}>One line.</p>
        </Demo.ModalStage>
    ),
    play: async ({ canvasElement }) => {
        await settleAnimations(canvasElement);
        const body = canvasElement.querySelector('.plus-dialog-body');
        const { paddingTop, paddingBottom } = getComputedStyle(body);
        await expect(body.clientHeight - px(paddingTop) - px(paddingBottom), 'the room for the focus ring adds to Modal/body-min-height').toBe(tokenLength(body, '--modal-body-min-height'));
        await expect(tokenLength(body, '--modal-body-min-height')).toBe(80);
        await expect(body.scrollHeight, 'a short body does not scroll').toBe(body.clientHeight);
    },
};

export const CustomHeader = {
    render: () => (
        <Demo.ModalStage
            screenHeight={320}
            ariaLabel="Reschedule session"
            header={(
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <strong style={{ ...typeStyle('heading-md') }}>Reschedule</strong>
                    <Button text="Help" spacing="compact" onClick={() => {}} />
                </div>
            )}
            footer={saveActions}
        >
            {bodyCopy}
        </Demo.ModalStage>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const [modal] = dialogs(canvas);
        await expect(modal).toHaveAttribute('aria-label', 'Reschedule session');
        await expect(within(modal).getByRole('button', { name: 'Help' })).toBeInTheDocument();
        await expect(within(modal).queryByRole('button', { name: 'Close' })).toBeNull();
    },
};

export const Divider = {
    render: () => (
        <Demo.ModalStage title="Session notes" screenHeight={320} dividers footer={saveActions}>
            {bodyCopy}
        </Demo.ModalStage>
    ),
    play: async ({ canvasElement }) => {
        await settleAnimations(canvasElement);
        await expect(canvasElement.querySelectorAll('.plus-dialog-divider')).toHaveLength(2);
    },
};

export const Loading = {
    render: () => (
        <Demo.ModalStage title="Session details" screenHeight={320} loading footer={saveActions}>
            {bodyCopy}
        </Demo.ModalStage>
    ),
    play: async ({ canvasElement }) => {
        await settleAnimations(canvasElement);
        const body = canvasElement.querySelector('.plus-dialog-body');
        await expect(body).toHaveAttribute('aria-busy', 'true');
        await expect(canvasElement.querySelector('.plus-dialog-skeleton')).not.toBeNull();
    },
};

const widthStory = (width) => ({
    render: () => (
        <Demo.ModalStage title={`width="${width}"`} width={width} screenHeight={320} footer={footerActions}>
            {bodyCopy}
        </Demo.ModalStage>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const [modal] = dialogs(canvas);
        await expect(modal.getBoundingClientRect().width, `${width} at 1024`).toBeCloseTo(WIDTHS_AT_1024[width], 0);
        await expectContentBoxOnColumns(canvasElement, modal, width, SCREEN.width);
    },
});

/**
 * Inside the Modal pad, the content box spans exactly N screen-grid columns:
 * N * column + (N - 1) * gutter, where the screen grid is the screen less its
 * pad on each side, held between the content min and max widths.
 */
async function expectContentBoxOnColumns(host, modal, width, screen) {
    const columns = Number.parseInt(width, 10);
    const gutter = tokenLength(host, '--grid-gutter');
    const grid = Math.min(tokenLength(host, '--content-max-width'), Math.max(tokenLength(host, '--content-min-width'), screen - 2 * tokenLength(host, '--page-pad')));
    const count = Number(getComputedStyle(host).getPropertyValue('--grid-columns'));
    const column = (grid - (count - 1) * gutter) / count;
    const content = modal.getBoundingClientRect().width - 2 * Number.parseFloat(getComputedStyle(modal).paddingLeft);
    await expect(content, `${width} content box spans ${columns} columns at ${screen}`).toBeCloseTo(columns * column + (columns - 1) * gutter, 0);
}

/** Every width at the 768, 1024 and 1440 screens: the content box spans exactly 4 · 6 · 8 · 10 columns each time. */
export const WidthsAtEveryScreen = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
            {[768, 1024, 1440].flatMap((screenWidth) => MODAL_WIDTHS.map((width) => (
                <Demo.ModalStage key={`${screenWidth}-${width}`} title={`${width} at ${screenWidth}`} width={width} screenWidth={screenWidth} screenHeight={320} footer={footerActions}>
                    {bodyCopy}
                </Demo.ModalStage>
            )))}
        </div>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const modals = dialogs(canvas);
        let i = 0;
        for (const screen of [768, 1024, 1440]) {
            for (const width of MODAL_WIDTHS) {
                await expectContentBoxOnColumns(canvasElement, modals[i], width, screen);
                i += 1;
            }
        }
    },
};

export const Width4Col = widthStory('4-col');
export const Width6Col = widthStory('6-col');
export const Width8Col = widthStory('8-col');
export const Width10Col = widthStory('10-col');

export const HugLong = {
    render: () => (
        <Demo.ModalStage title='height="hug"' screenHeight={SCREEN.height} footer={footerActions}>
            {longBody}
        </Demo.ModalStage>
    ),
};

export const HeightFill = {
    render: () => (
        <Modal inline="static" open screenWidth={SCREEN.width} screenHeight={SCREEN.height} title='height="fill"' height="fill" onOpenChange={() => {}} footer={footerActions}>
            {bodyCopy}
        </Modal>
    ),
};

export const TabsStill = {
    name: 'Tabs',
    render: () => (
        <Demo.ModalStage title="Session settings" screenHeight={SCREEN.height} tabs={sessionTabs} footer={saveActions} />
    ),
};

export const Interactive = {
    args: {
        title: 'Move session',
        width: '6-col',
        height: 'hug',
    },
    render: (args) => (
        <Modal
            inline="static"
            open
            screenWidth={SCREEN.width}
            screenHeight={SCREEN.height}
            title={args.title}
            width={args.width}
            height={args.height}
            onOpenChange={() => {}}
            footer={footerActions}
        >
            {longBody}
        </Modal>
    ),
};

/* ---------------------------------------------------------------------------
 * Live modal behavior (portal, focus move, Escape, Blanket press, scroll lock,
 * single-overlay slot, confirm view swap, blocking shadow, z-index layers,
 * an inline list above raised content).
 * ------------------------------------------------------------------------- */

export const LiveBehavior = () => {
    const [open, setOpen] = useState(false);
    const [blanket, setBlanket] = useState(true);
    return (
        <div style={{ display: 'flex', gap: 'var(--inline-sm)' }}>
            <Button text="Open modal" onClick={() => setOpen(true)} />
            <Button text="Toggle static" onClick={() => setBlanket((b) => (b === true ? 'static' : true))} />
            <Modal
                open={open}
                blanket={blanket}
                title="Confirm schedule"
                body="Focus moves into the Dialog, Escape or a Blanket press closes it, and body scroll is locked."
                secondaryButton={{ text: 'Keep editing', onClick: () => setOpen(false) }}
                primaryButton={{ text: 'Confirm', onClick: () => setOpen(false) }}
                onOpenChange={(open) => !open && setOpen(false)}
            />
        </div>
    );
};

LiveBehavior.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = documentOf(canvasElement);
    const ownerDoc = canvasElement.ownerDocument;
    const trigger = canvas.getByRole('button', { name: 'Open modal' });

    await userEvent.click(trigger);
    const dialog = await doc.findByRole('dialog', { name: 'Confirm schedule' });
    await settleAnimations(ownerDoc.body);

    // 1. Focus moves into the Dialog.
    await expect(dialog.contains(ownerDoc.activeElement), 'focus moves inside the Dialog').toBe(true);

    // 2. Scroll lock on html or body while open.
    const locked = getComputedStyle(ownerDoc.documentElement).overflowY === 'hidden'
        || getComputedStyle(ownerDoc.body).overflowY === 'hidden'
        || ownerDoc.documentElement.style.overflow === 'hidden'
        || ownerDoc.body.style.overflow === 'hidden';
    await expect(locked, 'scroll is locked while Modal is open').toBe(true);

    // 3. Escape closes and returns focus to trigger.
    await userEvent.keyboard('{Escape}');
    await expectDialogGone(canvasElement, 'Confirm schedule');
    await expect(ownerDoc.activeElement, 'focus returns to trigger').toBe(trigger);

    // 4. Blanket press closes when blanket={true}.
    await userEvent.click(trigger);
    const reopened = await doc.findByRole('dialog', { name: 'Confirm schedule' });
    await settleAnimations(ownerDoc.body);
    const blanket = reopened.closest('.plus-modal-blanket');
    await expect(blanket).not.toBeNull();
    await userEvent.click(blanket);
    await expectDialogGone(canvasElement, 'Confirm schedule');

    // 5. Static blanket refuses to close on Blanket press.
    await userEvent.click(canvas.getByRole('button', { name: 'Toggle static' }));
    await userEvent.click(trigger);
    const staticDialog = await doc.findByRole('dialog', { name: 'Confirm schedule' });
    await settleAnimations(ownerDoc.body);
    const staticBlanket = staticDialog.closest('.plus-modal-blanket');
    await userEvent.click(staticBlanket);
    await expect(doc.getByRole('dialog', { name: 'Confirm schedule' }), 'static blanket keeps Modal open').toBeInTheDocument();
    await userEvent.click(doc.getByRole('button', { name: 'Close' }));
    await expectDialogGone(canvasElement, 'Confirm schedule');
};

export const StaticBlanketRefusesToClose = () => {
    const [open, setOpen] = useState(true);
    const [closes, setCloses] = useState(0);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
            <Modal
                id="mdis-uploading"
                open={open}
                blanket="static"
                keyboard={false}
                title="Uploading transcript"
                body="Leaving now would discard it."
                showBottomButtons={false}
                onOpenChange={(open) => {
                    if (open) return;
                    setCloses((n) => n + 1);
                    setOpen(false);
                }}
            />
            <p data-testid="close-count">{closes}</p>
        </div>
    );
};

StaticBlanketRefusesToClose.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = documentOf(canvasElement);
    const closes = canvas.getByTestId('close-count');

    await doc.findByText('Uploading transcript');
    await userEvent.keyboard('{Escape}');
    await expect(closes).toHaveTextContent('0');
    await expect(doc.getByText('Uploading transcript')).toBeInTheDocument();

    const blanket = canvasElement.ownerDocument.querySelector('.plus-modal-blanket');
    await expect(blanket).not.toBeNull();
    await userEvent.click(blanket);
    await expect(closes).toHaveTextContent('0');
    await expect(doc.getByText('Uploading transcript')).toBeInTheDocument();

    await userEvent.click(doc.getByRole('button', { name: 'Close' }));
    await expectDialogGone(canvasElement, 'Uploading transcript');
    await expect(closes).toHaveTextContent('1');
};

export const BlockingShadow = () => (
    <Modal open title="Confirm schedule" body="This opens over the page." primaryButton={{ text: 'Confirm', onClick: () => {} }} onOpenChange={() => {}} />
);

BlockingShadow.play = async ({ canvasElement }) => {
    const doc = documentOf(canvasElement);
    const dialog = await doc.findByRole('dialog', { name: 'Confirm schedule' });
    await settleAnimations(canvasElement.ownerDocument.body);
    await inEveryColorModeOf(canvasElement, async (mode) => {
        await expect(getComputedStyle(dialog).backgroundColor, `surface-overlay in ${mode}`)
            .toBe(probe(canvasElement, 'backgroundColor', 'var(--ds-surface-material-overlay)'));
        await expect(getComputedStyle(dialog).boxShadow, `shadow-blocking in ${mode}`)
            .toBe(probe(canvasElement, 'boxShadow', 'var(--ds-shadow-blocking)'));
    });
};

const OPTIONS = ['Lincoln Middle', 'Roosevelt K-8', 'North High', 'South High'].map((label) => ({ value: label.toLowerCase(), label }));

export const SelectKeepsOverlayShadow = () => (
    <Modal open title="Assign site" showBottomButtons={false} onOpenChange={() => {}}>
        <Select label="Site" options={OPTIONS} />
    </Modal>
);

SelectKeepsOverlayShadow.play = async ({ canvasElement }) => {
    const doc = documentOf(canvasElement);
    const dialog = await doc.findByRole('dialog', { name: 'Assign site' });
    await userEvent.click(doc.getByRole('combobox', { name: 'Site' }));
    const listbox = await doc.findByRole('listbox');
    const option = within(listbox).getByRole('option', { name: 'South High' });
    const overlay = doc.getByText('Assign site').closest('.plus-modal-blanket');
    await expect(listbox.closest('.plus-modal-blanket')).toBe(overlay);
    await expect(dialog.contains(listbox), 'beside the dialog, not in its scroll').toBe(false);
    for (const layer of [overlay, listbox.closest('.plus-listbox')]) await expect(layer.matches(':popover-open'), 'in the top layer').toBe(true);
    await settleAnimations(canvasElement.ownerDocument.body);
    const box = option.getBoundingClientRect();
    const hit = canvasElement.ownerDocument.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    await expect(option.contains(hit)).toBe(true);
    await expect(getComputedStyle(listbox.closest('.plus-listbox')).boxShadow)
        .toBe(probe(canvasElement, 'boxShadow', 'var(--ds-shadow-overlay)'));
};

const ABOVE = 'Everything opens above';

const EveryPopupOpensAboveHost = () => {
    const queue = useFlagQueue();
    return (
        <>
            <Modal open title={ABOVE} showBottomButtons={false} onOpenChange={() => {}}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <DropdownMenu trigger={<Button text="Menu" />}>
                        <ButtonItem>Edit session</ButtonItem>
                        <ButtonItem>Archive session</ButtonItem>
                    </DropdownMenu>
                    <Select label="Site" options={OPTIONS} />
                    <DatePicker aria-label="Session date" placeholder="MM/DD/YYYY" />
                    <ColorPicker label="School color" defaultValue="#2272ba" />
                    <Popup trigger={<Button text="Details" />} title="Session details">
                        <p>Thursday at 4:30 PM</p>
                    </Popup>
                    <Tooltip text="Saves the notes" delayShow={0}>
                        <IconButton icon="check" label="Save notes" />
                    </Tooltip>
                    <Button
                        text="Add flag"
                        onClick={() => queue.push({ id: 'above-flag', title: 'Notes saved', children: 'Maya can read them now.', autohide: false, sound: false })}
                    />
                </div>
            </Modal>
            <FlagGroup flags={queue.visible} onDismiss={queue.dismiss} />
        </>
    );
};

export const EveryPopupOpensAboveIt = () => <EveryPopupOpensAboveHost />;

EveryPopupOpensAboveIt.play = async ({ canvasElement }) => {
    const doc = documentOf(canvasElement);
    const ownerDoc = canvasElement.ownerDocument;
    await doc.findByRole('dialog', { name: ABOVE });
    await settleAnimations(ownerDoc.body);

    // The element's center is on top, and the element sits inside the viewport.
    const expectOnTop = async (element, what) => {
        const box = element.getBoundingClientRect();
        const hit = ownerDoc.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        await expect(element.contains(hit), `${what} is on top`).toBe(true);
        const view = ownerDoc.defaultView;
        await expect(box.left >= 0 && box.top >= 0 && box.right <= view.innerWidth && box.bottom <= view.innerHeight, `${what} is inside the viewport`).toBe(true);
    };
    const expectModalOpen = () => expect(doc.getByRole('dialog', { name: ABOVE })).toBeInTheDocument();
    const opensAndEscapes = async (open, find, what) => {
        await open();
        const row = await find();
        await settleAnimations(ownerDoc.body);
        await expectOnTop(row, what);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(row.isConnected).toBe(false));
        await expectModalOpen();
    };

    await opensAndEscapes(
        () => userEvent.click(doc.getByRole('button', { name: 'Menu' })),
        () => doc.findByRole('menuitem', { name: 'Edit session' }),
        'the menu',
    );
    await opensAndEscapes(
        () => userEvent.click(doc.getByRole('combobox', { name: 'Site' })),
        () => doc.findByRole('option', { name: 'South High' }),
        'the list',
    );
    await opensAndEscapes(
        () => userEvent.click(doc.getByRole('combobox', { name: 'Session date' })),
        () => doc.findByRole('dialog', { name: 'Choose a date' }),
        'the calendar',
    );
    // A preset takes the press, the picker stays open, and Escape closes it before the Modal.
    await opensAndEscapes(
        () => userEvent.click(doc.getByRole('button', { name: /School color/ })),
        async () => {
            const picker = await doc.findByRole('dialog', { name: 'School color' });
            await settleAnimations(ownerDoc.body);
            const preset = within(picker).getAllByRole('option').find((option) => option.getAttribute('aria-selected') !== 'true');
            await expectOnTop(preset, 'a color preset');
            await userEvent.click(preset);
            await waitFor(() => expect(preset).toHaveAttribute('aria-selected', 'true'));
            return picker;
        },
        'the color picker',
    );
    await expect(doc.getByRole('button', { name: /School color/ }), 'focus is back on the field').toHaveFocus();
    await opensAndEscapes(
        () => userEvent.click(doc.getByRole('button', { name: 'Details' })),
        () => doc.findByText('Thursday at 4:30 PM'),
        'the popup',
    );
    await opensAndEscapes(
        () => userEvent.hover(doc.getByRole('button', { name: 'Save notes' })),
        () => doc.findByRole('tooltip'),
        'the tooltip',
    );

    // A Flag added from inside the Modal shows above it, closes by press, and leaves the Modal open.
    await userEvent.click(doc.getByRole('button', { name: 'Add flag' }));
    const flagTitle = await doc.findByText('Notes saved');
    await settleAnimations(ownerDoc.body);
    await expectOnTop(flagTitle, 'the flag');
    await userEvent.click(doc.getByRole('button', { name: 'Dismiss flag' }));
    await waitFor(() => expect(doc.queryByText('Notes saved')).toBeNull());
    await expectModalOpen();
};

export const InlineSelectOverRaisedContent = () => (
    <Modal inline="static" open title="Assign site" showBottomButtons={false} onOpenChange={() => {}}>
        <Select label="Site" options={OPTIONS} />
        <div
            data-testid="raised-content"
            style={{ position: 'relative', zIndex: 1, height: '160px' }}
        >
            Raised content
        </div>
    </Modal>
);

InlineSelectOverRaisedContent.play = async ({ canvasElement }) => {
    const doc = documentOf(canvasElement);
    const dialog = await doc.findByRole('dialog', { name: 'Assign site' });
    const blanket = dialog.closest('.plus-modal-blanket-inline');
    await expect(blanket).not.toBeNull();
    await userEvent.click(doc.getByRole('combobox', { name: 'Site' }));
    const listbox = await doc.findByRole('listbox');
    const option = within(listbox).getByRole('option', { name: 'Lincoln Middle' });
    await expect(listbox.closest('.plus-modal-blanket')).toBe(blanket);
    await settleAnimations(canvasElement.ownerDocument.body);
    const box = option.getBoundingClientRect();
    const hit = canvasElement.ownerDocument.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    await expect(option.contains(hit), 'the open list paints above the dialog’s raised content').toBe(true);
};

/* ---------------------------------------------------------------------------
 * Container page examples (Components/Containers/Modal): Types, Anatomy, Widths, Tiers,
 * Footers, Key states, Stacking, Blanket, Motion.
 * ------------------------------------------------------------------------- */

const STAGE = 1024;
const rect = (el) => el.getBoundingClientRect();

const buttonsInside = async (canvasElement) => {
    fitsCanvas(canvasElement);
    const modalEl = canvasElement.querySelector('.plus-dialog');
    const modal = rect(modalEl);
    const scale = modalEl.offsetWidth > 0 ? modal.width / modalEl.offsetWidth : 1;
    const padX = (parseFloat(getComputedStyle(modalEl).paddingLeft) || 0) * scale;
    const padY = (parseFloat(getComputedStyle(modalEl).paddingBottom) || 0) * scale;
    const footer = canvasElement.querySelector('[data-probe="footer"]');
    const box = footer ? rect(footer) : modal;
    if (footer) {
        await expect(box.bottom, 'the footer sits inside the Modal’s bottom padding').toBeCloseTo(modal.bottom - padY, 0);
        await expect(box.left, 'the footer sits inside the Modal’s left padding').toBeCloseTo(modal.left + padX, 0);
        await expect(box.right, 'the footer sits inside the Modal’s right padding').toBeCloseTo(modal.right - padX, 0);
    }
    for (const button of canvasElement.querySelectorAll('.plus-dialog-footer button')) {
        const b = rect(button);
        await expect(b.left, 'a footer button starts inside its container').toBeGreaterThanOrEqual(box.left - 0.5);
        await expect(b.right, 'a footer button ends inside its container').toBeLessThanOrEqual(box.right + 0.5);
        await expect(b.bottom, 'a footer button ends inside the Modal').toBeLessThanOrEqual(modal.bottom + 0.5);
        await expect(b.height, 'button fills the footer’s height').toBeCloseTo(box.height, 0);
        await expect(button.scrollWidth, 'a button’s label fits its box').toBeLessThanOrEqual(button.clientWidth + 1);
    }
};

const sized = (story, width = STAGE) => <ScrollStage width={width}>{story}</ScrollStage>;

export const TypePassive = {
    name: 'Type: Passive',
    render: () => sized(<Demo.Passive />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        fitsCanvas(canvasElement);
        await expect(canvasElement.querySelector('.plus-dialog-footer'), 'Passive has no footer').toBeNull();
        const close = canvas.getByRole('button', { name: 'Close' });
        await expect(close, 'Close is the way out').toBeInTheDocument();
        close.focus();
        await expect(close).toHaveFocus();
    },
};

export const TypeActive = {
    name: 'Type: Active',
    render: () => sized(<Demo.Active />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const discard = canvas.getByRole('button', { name: 'Discard' });
        const action = canvas.getByRole('button', { name: 'Move session' });
        await expect(within(footer).queryByRole('button', { name: 'Cancel' }), 'no Cancel in footers').toBeNull();
        await expect(rect(discard).left, 'secondary starts on track 1').toBeCloseTo(tracks.span(1, 2).left, 0);
        await expect(rect(discard).right, 'secondary ends on track 2').toBeCloseTo(tracks.span(1, 2).right, 0);
        await expect(rect(action).left, 'primary starts on track 3').toBeCloseTo(tracks.span(3, 4).left, 0);
        await expect(rect(action).right, 'primary ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
        await buttonsInside(canvasElement);
        action.focus();
        await expect(action).toHaveFocus();
    },
};

export const TypeAcknowledge = {
    name: 'Type: Acknowledge',
    render: () => sized(<Demo.Acknowledge />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const gotIt = canvas.getByRole('button', { name: 'Got it' });
        const button = rect(gotIt);
        await expect(button.left, 'one button starts on track 3').toBeCloseTo(tracks.span(3, 4).left, 0);
        await expect(button.right, 'one button ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
        await buttonsInside(canvasElement);
        gotIt.focus();
        await expect(gotIt).toHaveFocus();
    },
};

export const TypeSteps = {
    name: 'Type: Steps',
    render: () => sized(<Demo.Steps />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        await expect(canvasElement.querySelector('.plus-dialog').offsetWidth, '10-col at 1024').toBeCloseTo(WIDTHS_AT_1024['10-col'], 0);
        await expect(canvas.getByRole('navigation', { name: 'Steps' }), 'the steps run across the top').toHaveClass('plus-progress-tracker--horizontal');
        await expect(within(footer).queryByRole('button', { name: 'Cancel' }), 'no Cancel in steps footer').toBeNull();
        const back = rect(canvas.getByRole('button', { name: 'Back' }));
        const next = rect(canvas.getByRole('button', { name: 'Next' }));
        await expect(back.left, 'Back starts on track 1').toBeCloseTo(tracks.span(1, 2).left, 0);
        await expect(back.right, 'Back ends on track 2').toBeCloseTo(tracks.span(1, 2).right, 0);
        await expect(next.left, 'Next starts on track 3').toBeCloseTo(tracks.span(3, 4).left, 0);
        await expect(next.right, 'Next ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(canvas.getByRole('button', { name: 'Schedule' }), 'on the last step Next takes the outcome’s name').toBeInTheDocument();
        await buttonsInside(canvasElement);
    },
};

const ANATOMY_PARTS = [
    { selector: '.plus-modal-blanket', label: 'Blanket', side: 'end', at: 'start', holds: true },
    { selector: '.plus-dialog-header', label: 'Header', at: 'start' },
    { selector: '.plus-dialog-body', label: 'Body', at: 'middle' },
    { selector: '[data-probe="footer"]', label: 'Footer', at: 'end' },
];

export const AnatomyActive = {
    name: 'Anatomy: Active, 8-col',
    render: () => (
        <LiveAnatomy live scrollable width={STAGE} title="An 8-col Active Modal with its parts numbered" parts={ANATOMY_PARTS}>
            <Demo.ActiveForm />
        </LiveAnatomy>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        fitsCanvas(canvasElement);
        await markersLevelWithParts(canvasElement, ANATOMY_PARTS);
        const body = canvasElement.querySelector('.plus-dialog-body');
        await expect(body.scrollHeight, 'the body shows every field whole: nothing clips').toBeLessThanOrEqual(body.clientHeight + 1);
        leadersCrossNoOtherPart(canvasElement, ANATOMY_PARTS);
        const modal = canvasElement.querySelector('.plus-dialog');
        await expect(getComputedStyle(modal).paddingTop, 'pad on every side').toBe(`${tokenLength(canvasElement, '--modal-pad')}px`);
        await expect(getComputedStyle(modal).borderTopLeftRadius, 'radius 16').toBe(`${tokenLength(canvasElement, '--modal-radius')}px`);
        // Form in a Modal: fields 40px, footer buttons 32px.
        const student = canvas.getByLabelText(/Student/);
        const fieldBox = student.closest('.plus-field');
        await expect(rect(fieldBox).height, 'Modal form fields are 40 high').toBeCloseTo(40, 0);
        await expect(getComputedStyle(fieldBox).height, 'the computed field height is 40').toBe('40px');
        const saveBtn = canvas.getByRole('button', { name: 'Save session' });
        await expect(rect(saveBtn).height, 'Modal form footer buttons are 32 high').toBeCloseTo(32, 0);
        await expect(getComputedStyle(saveBtn).height, 'the computed footer button height is 32').toBe('32px');
        await userEvent.clear(student);
        await userEvent.type(student, 'Ben Okafor');
        await expect(student).toHaveValue('Ben Okafor');
    },
};

export const WidthStrip = {
    render: () => (
        <ScrollStage width={STAGE}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                {MODAL_WIDTHS.map((width) => (
                    <Demo.ModalStage key={width} width={width} screenHeight={240} title={width} footer={<Demo.TwoCells action="Save" />}>
                        <p style={{ margin: 0, ...typeStyle('body-default') }}>{`${width} on the 1024 screen grid.`}</p>
                    </Demo.ModalStage>
                ))}
            </div>
        </ScrollStage>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        fitsCanvas(canvasElement);
        const modals = canvas.getAllByRole('dialog');
        for (const [i, width] of MODAL_WIDTHS.entries()) {
            await expect(modals[i].offsetWidth, `${width} matches the grid at 1024`).toBeCloseTo(WIDTHS_AT_1024[width], 0);
        }
        await expect(modals[0].offsetWidth, 'widths step up').toBeLessThan(modals[1].offsetWidth);
        await expect(modals[1].offsetWidth, 'widths step up').toBeLessThan(modals[2].offsetWidth);
        await expect(modals[2].offsetWidth, 'widths step up').toBeLessThan(modals[3].offsetWidth);
    },
};

export const ResponsiveWidth = {
    name: 'Width behavior',
    args: { width: STAGE },
    parameters: { controls: { include: ['width'] } },
    argTypes: {
        width: { control: { type: 'range', min: 768, max: 1440, step: 8 }, description: 'The screen’s width, in px.', table: { category: 'Docs' } },
    },
    render: ({ width }) => (
        <ScrollStage width={width}>
            <Demo.ModalStage width="8-col" screenWidth={width} screenHeight={260} title="Session settings" footer={<Demo.TwoCells action="Save" />}>
                <p style={{ margin: 0, ...typeStyle('body-default') }}>The Modal takes its width from the screen grid.</p>
            </Demo.ModalStage>
        </ScrollStage>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        fitsCanvas(canvasElement);
        const blanket = canvasElement.querySelector('.plus-modal-blanket');
        const modal = canvas.getByRole('dialog');
        const at = (screen) => {
            blanket.style.setProperty('--plus-overlay-screen', `${screen}px`);
            return modal.offsetWidth;
        };
        const small = at(768);
        const mid = at(1024);
        const large = at(1440);
        await expect(mid, '8-col at 1024').toBeCloseTo(WIDTHS_AT_1024['8-col'], 0);
        await expect(small, 'narrower screen, narrower Modal').toBeLessThan(mid);
        await expect(large, 'wider screen, wider Modal').toBeGreaterThan(mid);
    },
};

const ConfirmFromPanel = () => {
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);
    return (
        <>
            <PanelOverlay open placement="end" label="Student" onOpenChange={() => {}}>
                <PanelContainer>
                    <PanelBody>
                        <p>Student record</p>
                        <Button text="Delete student" onClick={() => setOpen(true)} />
                    </PanelBody>
                </PanelContainer>
            </PanelOverlay>
            <Modal
                type="confirm"
                open={open}
                title="Delete student?"
                body="Ana Ruiz and her notes go for everyone."
                onOpenChange={(open) => !open && close()}
                secondaryButton={{ text: 'Archive instead', onClick: close }}
                primaryButton={{ text: 'Delete student', appearance: 'danger', onClick: close, 'data-agent-confirm': 'Deletes the student for everyone' }}
            />
        </>
    );
};

const ConfirmFromDetails = () => {
    const [open, setOpen] = useState(false);
    const [asking, setAsking] = useState(false);
    const close = () => { setOpen(false); setAsking(false); };
    return (
        <>
            <Button text="Open session" onClick={() => setOpen(true)} />
            <Modal
                type={asking ? 'confirm' : 'default'}
                open={open}
                title={asking ? 'Delete session?' : 'Session details'}
                body={asking ? 'You can’t undo this.' : 'Thursday, 4:30 PM with Ana Ruiz.'}
                onOpenChange={(open) => !open && close()}
                secondaryButton={{ text: asking ? 'Back' : 'Keep session', onClick: asking ? () => setAsking(false) : close }}
                primaryButton={{ text: 'Delete session', appearance: 'danger', onClick: asking ? close : () => setAsking(true) }}
            >
                <TextField label="Note" />
            </Modal>
        </>
    );
};

/** A confirm: focus starts on the safe choice, Tab stays inside, and only an answer, Close or Escape closes it. */
export const ConfirmKeys = {
    name: 'Test: Confirm, keys and focus',
    tags: ['!dev'],
    parameters: { layout: 'fullscreen' },
    render: () => <ConfirmFromPanel />,
    play: async ({ canvas, canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        const opener = page.getByRole('button', { name: 'Delete student' });
        opener.focus();
        await userEvent.keyboard('{Enter}');
        const confirm = await page.findByRole('alertdialog', { name: 'Delete student?' });
        await settleAnimations(canvasElement.ownerDocument.body);
        await expect(confirm).toHaveAttribute('aria-modal', 'true');
        await expect(confirm).toHaveAccessibleDescription('Ana Ruiz and her notes go for everyone.');
        const answer = (name) => within(confirm).getByRole('button', { name });
        await waitFor(() => expect(answer('Archive instead'), 'the safe choice').toHaveFocus());
        await userEvent.tab();
        await expect(answer('Delete student')).toHaveFocus();
        await userEvent.tab();
        await expect(answer('Close'), 'Tab wraps to the start').toHaveFocus();
        await userEvent.tab({ shift: true });
        await expect(answer('Delete student'), 'Shift+Tab wraps to the end').toHaveFocus();

        await userEvent.click(confirm.closest('.plus-modal-blanket'));
        await expect(page.getByRole('alertdialog'), 'a press outside leaves it open').toBeVisible();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(page.queryByRole('alertdialog')).toBeNull());
        await expect(page.getByText('Student record'), 'Escape leaves the Panel open').toBeVisible();
        await waitFor(() => expect(opener).toHaveFocus());
    },
};

/** An agent's question on a phone, in its own Modal and as a step in an open one: both answers read in full, at twice the text size too. */
export const QuestionOnAPhone = {
    name: 'Test: An agent’s question on a phone',
    tags: ['!dev'],
    parameters: { layout: 'fullscreen' },
    render: function Render() {
        const [isOpen, setOpen] = useState(false);
        return (
            <>
                <Button text="Edit student" onClick={() => setOpen(true)} />
                <Modal open={isOpen} width="4-col" title="Edit student" onOpenChange={setOpen}>Ana Ruiz</Modal>
            </>
        );
    },
    play: async ({ canvas, canvasElement }) => {
        const { body, documentElement } = canvasElement.ownerDocument;
        const page = within(body);
        const checkEverySize = async (where) => {
            const asked = askPerson({ label: 'Delete student', action: 'press', confirm: 'Deletes the student for everyone' }, new AbortController().signal);
            const refuse = await page.findByRole('button', { name: 'Don\'t allow' });
            await settleAnimations(body);
            for (const width of [320, 375, 390]) {
                for (const size of ['', '200%']) {
                    await withTestViewport(width, 720, async () => {
                        documentElement.style.fontSize = size;
                        try {
                            for (const button of [refuse, page.getByRole('button', { name: 'Allow' })]) {
                                const label = button.querySelector('.plus-btn-text');
                                // Whole pixels hide a label cut by less than one, which still ends in an ellipsis.
                                const words = canvasElement.ownerDocument.createRange();
                                words.selectNodeContents(label);
                                await expect(rect(words).width, `${where} at ${width}${size && `, text at ${size}`}: "${label.textContent}" is cut`).toBeLessThanOrEqual(rect(label).width + 0.01);
                            }
                        } finally {
                            documentElement.style.fontSize = '';
                        }
                    });
                }
            }
            await readQuestion();
            await userEvent.click(refuse);
            await expect(await asked).toBe(false);
        };
        await checkEverySize('a question of its own');
        await userEvent.click(canvas.getByRole('button', { name: 'Edit student' }));
        await page.findByRole('dialog', { name: 'Edit student' });
        await checkEverySize('a question in a Modal');
    },
};

/** Asking in an open Modal: one panel keeps what was typed in it, focus leaves the action, and what opened the Modal gets focus back. */
export const ConfirmSwapped = {
    name: 'Test: Confirm swapped into an open Modal',
    tags: ['!dev'],
    parameters: { layout: 'fullscreen' },
    render: () => <ConfirmFromDetails />,
    play: async ({ canvas, canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        const opener = canvas.getByRole('button', { name: 'Open session' });
        await userEvent.click(opener);
        const details = await page.findByRole('dialog', { name: 'Session details' });
        await settleAnimations(canvasElement.ownerDocument.body);
        const note = within(details).getByRole('textbox', { name: 'Note' });
        await userEvent.type(note, 'Fractions');
        within(details).getByRole('button', { name: 'Delete session' }).focus();
        await userEvent.keyboard('{Enter}');
        const confirm = await page.findByRole('alertdialog', { name: 'Delete session?' });
        await expect(page.queryAllByRole('dialog'), 'one Modal').toHaveLength(0);
        await expect(confirm, 'the same panel').toBe(details);
        await expect(note, 'what was typed stays').toHaveValue('Fractions');
        await expect(confirm.getAnimations().length, 'nothing enters again').toBe(0);
        await waitFor(() => expect(within(confirm).getByRole('button', { name: 'Back' })).toHaveFocus());
        await userEvent.keyboard('{Enter}');
        await expect(await page.findByRole('dialog', { name: 'Session details' })).toBeVisible();
        await expect(note, 'and after Back').toHaveValue('Fractions');
        await userEvent.click(page.getByRole('button', { name: 'Delete session' }));
        await userEvent.click(within(await page.findByRole('alertdialog')).getByRole('button', { name: 'Delete session' }));
        await waitFor(() => expect(canvasElement.ownerDocument.body.querySelector('.plus-modal')).toBeNull());
        await waitFor(() => expect(opener).toHaveFocus());
    },
};

export const TierActive = { name: 'Tier: Active', render: () => sized(<Demo.TierActive />), play: async ({ canvasElement }) => {
    await settleAnimations(canvasElement); await buttonsInside(canvasElement);
} };

export const TierDanger = {
    name: 'Tier: Active with Danger',
    render: () => sized(<Demo.TierDanger />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const safer = canvas.getByRole('button', { name: 'Archive instead' });
        const danger = canvas.getByRole('button', { name: 'Delete note' });
        await expect(safer, 'safer alternative is default secondary').toHaveClass('plus-btn--default');
        await expect(danger, 'the action takes the Danger appearance').toHaveClass('plus-btn--danger');
        await expect(rect(safer).left, 'safer alternative starts on track 1').toBeCloseTo(tracks.span(1, 2).left, 0);
        await expect(rect(safer).right, 'safer alternative ends on track 2').toBeCloseTo(tracks.span(1, 2).right, 0);
        await expect(rect(danger).left, 'danger primary starts on track 3').toBeCloseTo(tracks.span(3, 4).left, 0);
        await expect(rect(danger).right, 'danger primary ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
        await buttonsInside(canvasElement);
    },
};

export const TierTypeName = {
    name: 'Tier: Danger, type the name',
    render: () => sized(<Demo.TierTypeName />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        await expect(canvas.getByRole('button', { name: 'Delete group' }), 'Danger waits for the name').toBeDisabled();
        await expect(canvas.getByText('Type Fractions group to enable Delete group.'), 'the caption carries the reason').toBeVisible();
        await userEvent.type(canvas.getByRole('textbox', { name: /Group name/ }), 'Fractions group');
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Delete group' })).toBeEnabled());
        await buttonsInside(canvasElement);
    },
};

export const FooterOne = {
    name: 'Footer: One button',
    render: () => sized(<Demo.Acknowledge />),
    play: async ({ canvasElement }) => {
        await settleAnimations(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const [button] = footer.querySelectorAll('button');
        await expect(footer.offsetHeight, 'the footer is 48 high').toBeCloseTo(tokenLength(footer, BAR_TOKEN), 0);
        await expect(rect(button).left, '1 button starts on track 3').toBeCloseTo(tracks.span(3, 4).left, 0);
        await expect(rect(button).right, '1 button ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
        await buttonsInside(canvasElement);
    },
};

export const FooterTwo = {
    name: 'Footer: Two buttons',
    render: () => sized(<Demo.Active />),
    play: async ({ canvasElement }) => {
        await settleAnimations(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const [secondary, primary] = [...footer.querySelectorAll('button')];
        await expect(within(footer).queryByRole('button', { name: 'Cancel' }), 'no Cancel in footers').toBeNull();
        await expect(secondary, 'secondary is default appearance').toHaveClass('plus-btn--default');
        await expect(primary, 'primary is rightmost').toHaveClass('plus-btn--primary');
        await expect(rect(secondary).left, 'secondary starts on track 1').toBeCloseTo(tracks.span(1, 2).left, 0);
        await expect(rect(secondary).right, 'secondary ends on track 2').toBeCloseTo(tracks.span(1, 2).right, 0);
        await expect(rect(primary).left, 'primary starts on track 3').toBeCloseTo(tracks.span(3, 4).left, 0);
        await expect(rect(primary).right, 'primary ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
        await buttonsInside(canvasElement);
    },
};

export const FooterThree = {
    name: 'Footer: Three buttons',
    render: () => sized(<Demo.ModalStage title="Schedule session" footer={<Demo.ThreeCells />}><p style={{ margin: 0, ...typeStyle('body-default') }}>Save it as a draft, or schedule it now.</p></Demo.ModalStage>),
    play: async ({ canvasElement }) => {
        await settleAnimations(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const buttons = [...footer.querySelectorAll('button')];
        await expect(buttons, 'three cells').toHaveLength(3);
        await expect(buttons[0].className, 'only the last is Primary').not.toContain('primary');
        await expect(buttons[1].className, 'only the last is Primary').not.toContain('primary');
        await expect(buttons[2].className, 'only the last is Primary').toContain('primary');
        await expect(rect(buttons[0]).left, 'first button in track 2').toBeCloseTo(tracks.track(2).left, 0);
        await expect(rect(buttons[1]).left, 'second button in track 3').toBeCloseTo(tracks.track(3).left, 0);
        await expect(rect(buttons[2]).left, 'third button in track 4').toBeCloseTo(tracks.track(4).left, 0);
        await buttonsInside(canvasElement);
    },
};

export const FooterLeadingAction = {
    name: 'Footer: Leading action',
    render: () => sized(<Demo.ModalStage title="Schedule session" footer={<Demo.LeadingCells />}><p style={{ margin: 0, ...typeStyle('body-default') }}>Delete the draft, save it, or schedule it.</p></Demo.ModalStage>),
    play: async ({ canvasElement }) => {
        await settleAnimations(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const [leading, secondary, primary] = [...footer.querySelectorAll('button')];
        await expect(leading, 'leading action is a danger link').toHaveClass('plus-btn--danger-link');
        await expect(leading, 'leading action hugs its label and takes no track').not.toHaveClass('plus-btn--fit-container');
        await expect(rect(leading).left, 'leading action hugs the left content edge').toBeCloseTo(tracks.box.left, 0);
        await expect(rect(secondary).left, 'first filled button sits in track 3').toBeCloseTo(tracks.track(3).left, 0);
        await expect(rect(primary).left, 'second filled button sits in track 4').toBeCloseTo(tracks.track(4).left, 0);
        await buttonsInside(canvasElement);
    },
};

export const FooterDestructive = {
    name: 'Footer: Destructive split',
    render: () => sized(<Demo.TierDanger />),
    play: async ({ canvasElement }) => {
        await settleAnimations(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const [safer, danger] = [...footer.querySelectorAll('button')];
        await expect(safer).toHaveClass('plus-btn--default');
        await expect(danger).toHaveClass('plus-btn--danger');
        await expect(rect(safer).left).toBeCloseTo(tracks.span(1, 2).left, 0);
        await expect(rect(danger).left).toBeCloseTo(tracks.span(3, 4).left, 0);
        await buttonsInside(canvasElement);
    },
};

export const FooterNarrow = {
    name: 'Footer: Single action in a narrow container',
    render: () => sized(<Demo.ModalStage width="4-col" title="Session moved" footer={<Demo.OneCell action="Got it" />}><p style={{ margin: 0, ...typeStyle('body-default') }}>Thursday’s session with Ana is now at 4:30 PM.</p></Demo.ModalStage>),
    play: async ({ canvasElement }) => {
        await settleAnimations(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const [button] = footer.querySelectorAll('button');
        await expect(rect(button).left, 'single action in narrow container starts on track 1').toBeCloseTo(tracks.span(1, 4).left, 0);
        await expect(rect(button).right, 'single action in narrow container ends on track 4').toBeCloseTo(tracks.span(1, 4).right, 0);
        await buttonsInside(canvasElement);
    },
};

export const KeyLongContent = {
    name: 'Key state: Long content',
    render: () => sized(<Demo.LongContent />),
    play: async ({ canvasElement }) => {
        await settleAnimations(canvasElement);
        const body = canvasElement.querySelector('.plus-dialog-body');
        const footer = canvasElement.querySelector('.plus-dialog-footer');
        const before = rect(footer).top;
        await expect(body.scrollHeight, 'the body scrolls past the cap').toBeGreaterThan(body.clientHeight);
        body.scrollTop = body.scrollHeight;
        await expect(rect(footer).top, 'the footer never moves').toBe(before);
        await buttonsInside(canvasElement);
    },
};

export const KeyLoading = {
    name: 'Key state: Loading',
    render: () => sized(<Demo.LoadingBody />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        await expect(canvasElement.querySelector('.plus-dialog-body .plus-skeleton'), 'the body shows its content’s own loading state').not.toBeNull();
        await expect(canvas.getByRole('heading', { level: 1, name: 'Session history' }), 'the title stays real').toBeInTheDocument();
    },
};

/** With a form: the fields in the body, the Modal's own footer, and a blocked submit that keeps the Modal open. */
export const KeyWithForm = {
    name: 'Key state: With a form',
    render: () => <FitStage width={1024} scrollable><FormInModal /></FitStage>, // docs-literal
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const footer = canvasElement.querySelector('[data-probe="footer"]');
        const tracks = footerTracks(footer);
        const discard = within(footer).getByRole('button', { name: 'Discard' });
        const save = within(footer).getByRole('button', { name: 'Save session' });
        await expect(canvas.getByRole('heading', { level: 1, name: 'Log a session' }), 'the title is the dialog’s h1').toBeInTheDocument();
        await expect(rect(footer).height, 'the Modal’s footer is 48 high').toBeCloseTo(tokenLength(footer, BAR_TOKEN), 0);
        await expect(rect(discard).left, 'Discard starts on track 1').toBeCloseTo(tracks.span(1, 2).left, 0);
        await expect(rect(save).right, 'Save ends on track 4').toBeCloseTo(tracks.span(3, 4).right, 0);
        await userEvent.click(save);
        await expect(canvas.getAllByRole('dialog'), 'a blocked submit keeps the one Modal open').toHaveLength(1);
        await expect(await canvas.findByText('Enter the student’s name.'), 'the field says what to fix').toBeInTheDocument();
        const student = canvas.getByLabelText(/Student/);
        await expect(student, 'the field is marked invalid').toHaveAttribute('aria-invalid', 'true');
        await userEvent.type(student, 'Ana Ruiz');
        await expect(student).toHaveValue('Ana Ruiz');
    },
};

export const KeyConfirmInside = {
    name: 'Key state: Its confirm',
    render: () => sized(<Demo.ConfirmInside />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Delete session' }));
        await expect(canvas.getAllByRole('alertdialog'), 'still one Modal, now a confirm').toHaveLength(1);
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Back' }), 'focus is on the safe choice').toHaveFocus());
        await expect(canvas.getByRole('heading', { level: 1, name: 'Delete session?' }), 'the title swaps in place').toBeInTheDocument();
        await waitFor(() => expect(canvas.getByText(/cannot be undone/), 'a warning SectionMessage says the consequence').toBeVisible());
        await settleAnimations(canvasElement);
        await expect(canvasElement.querySelector('.plus-section-message--warning, [class*="section-message"][class*="warning"]'), 'the message is the warning appearance').not.toBeNull();
        await expect(canvas.getByRole('button', { name: 'Delete session' }), 'the action is Danger').toHaveClass('plus-btn--danger');
        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        await expect(canvas.getByRole('heading', { level: 1, name: 'Session details' }), 'Back returns').toBeInTheDocument();
        await buttonsInside(canvasElement);
    },
};

export const StackConfirmOverPanel = {
    name: 'Stacking: Confirm over a Panel',
    render: () => sized(<Demo.ConfirmOverPanel />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        fitsCanvas(canvasElement);
        await waitFor(() => expect(canvas.queryByRole('alertdialog', { name: 'Delete student?' }), 'the confirm is open').not.toBeNull());
        const blanket = canvasElement.querySelector('.plus-modal-blanket');
        const panel = rect(canvasElement.querySelector('.plus-panel'));
        const cover = rect(blanket);
        await expect(cover.left, 'the confirm’s Blanket covers the Panel').toBeLessThanOrEqual(panel.left + 0.5);
        await expect(cover.right, 'the confirm’s Blanket covers the Panel').toBeGreaterThanOrEqual(panel.right - 0.5);
        await expect(canvas.getByText('Ana Ruiz'), 'the Panel is open under the confirm').toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Archive instead' }));
        await waitFor(() => expect(canvas.queryByRole('alertdialog', { name: 'Delete student?' })).toBeNull());
        await expect(canvasElement.ownerDocument.activeElement, 'focus returns to the Panel').toBe(canvas.getByRole('button', { name: 'Delete student' }));

        await userEvent.click(canvas.getByRole('button', { name: 'Delete student' }));
        const confirm = await canvas.findByRole('alertdialog', { name: 'Delete student?' });
        for (const pressed of [confirm.closest('.plus-modal-blanket'), within(confirm).getByText(/This cannot be undone/)]) {
            await userEvent.click(pressed);
            await expect(confirm.contains(canvasElement.ownerDocument.activeElement), 'a press keeps focus in the confirm').toBe(true);
        }
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.queryByRole('alertdialog', { name: 'Delete student?' })).toBeNull());
    },
};

export const StackModalOnModalRefused = {
    name: 'Stacking: Confirm inside the Modal',
    render: () => sized(<Demo.ConfirmInside start="confirm" />),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        fitsCanvas(canvasElement);
        await expect(canvas.getAllByRole('alertdialog'), 'one Modal, one Blanket').toHaveLength(1);
        await expect(canvasElement.querySelector('.plus-section-message--warning, [class*="section-message"][class*="warning"]')).not.toBeNull();
        await expect(canvas.getByRole('button', { name: 'Delete session' })).toHaveClass('plus-btn--danger');
        const first = openOverlay();
        const warn = console.warn;
        console.warn = () => {};
        try {
            await expect(first).not.toBeNull();
            await expect(openOverlay()).toBeNull();
        } finally {
            console.warn = warn;
            first?.release();
        }
    },
};

/* ---------------------------------------------------------------------------
 * Blanket section stories
 * ------------------------------------------------------------------------- */

const guideFill = (token, percent) => `color-mix(in srgb, var(${token}) ${percent}%, transparent)`;
const bandStyle = (extra) => ({
    position: 'absolute',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    pointerEvents: 'none',
    background: guideFill('--ds-background-information-bold', 24),
    color: 'var(--ds-text-information-bolder)',
    ...typeStyle('body-sm'),
    zIndex: 1,
    ...extra,
});

export const BlanketInline = {
    render: () => (
        <Modal inline="static" open screenWidth={768} screenHeight={480} width="6-col" title="Move session" onOpenChange={() => {}} footer={footerWithAction('Move session')}>
            {bodyCopy}
        </Modal>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const overlay = canvasElement.querySelector('.plus-modal-blanket');
        const modal = canvas.getByRole('dialog');
        await expect(modal.getBoundingClientRect().width, '6-col at 768').toBeCloseTo(MODAL_WIDTH_PX['6-col'][0], 0);
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await expect(getComputedStyle(overlay).backgroundColor, `blanket in ${mode}`).toBe(token('--ds-blanket'));
        });
    },
};

export const BlanketPads = {
    render: () => (
        <div style={{ position: 'relative', width: 768, maxWidth: '100%' }}>
            <Modal inline="static" open screenWidth={768} screenHeight={520} width="6-col" title="Move session" onOpenChange={() => {}} footer={footerWithAction('Move session')}>
                {bodyCopy}
            </Modal>
            <div data-guide="pad-y" style={bandStyle({ top: 0, left: 0, right: 0, height: 'var(--blanket-pad-y)' })}>pad-y 64</div>
            <div data-guide="pad-y" style={bandStyle({ bottom: 0, left: 0, right: 0, height: 'var(--blanket-pad-y)' })}>pad-y 64</div>
            <div data-guide="pad-x" style={bandStyle({ top: 'var(--blanket-pad-y)', bottom: 'var(--blanket-pad-y)', left: 0, width: 'var(--blanket-pad-x)' })} />
            <div data-guide="pad-x" style={bandStyle({ top: 'var(--blanket-pad-y)', bottom: 'var(--blanket-pad-y)', right: 0, width: 'var(--blanket-pad-x)' })} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await settleAnimations(canvasElement);
        const overlay = canvasElement.querySelector('.plus-modal-blanket');
        const style = getComputedStyle(overlay);
        await expect(style.paddingLeft, 'Overlay/pad-x').toBe(`${tokenLength(canvasElement, '--blanket-pad-x')}px`);
        await expect(style.paddingTop, 'Overlay/pad-y').toBe(`${tokenLength(canvasElement, '--blanket-pad-y')}px`);
    },
};

export const BlanketScreenGrid = {
    render: () => {
        const grid = Math.min(1232, Math.max(720, 1024 - 48));
        return (
            <div style={{ position: 'relative', width: 1024, maxWidth: '100%' }}>
                <Modal inline="static" open screenWidth={1024} screenHeight={520} width="6-col" title="Move session" onOpenChange={() => {}} footer={footerWithAction('Move session')}>
                    {bodyCopy}
                </Modal>
                <div
                    data-guide="screen-grid"
                    aria-hidden="true"
                    style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: '50%',
                        width: grid,
                        maxWidth: '100%',
                        transform: 'translateX(-50%)',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
                        columnGap: 'var(--grid-gutter)',
                        pointerEvents: 'none',
                    }}
                >
                    {Array.from({ length: 12 }, (_, i) => (
                        <div key={i} style={{ background: guideFill('--ds-background-danger-bold', 12) }} />
                    ))}
                </div>
            </div>
        );
    },
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const grid = canvasElement.querySelector('[data-guide="screen-grid"]');
        await expect(grid.children, '12 columns').toHaveLength(12);
        const modal = canvas.getByRole('dialog');
        await expect(modal.getBoundingClientRect().width, '6-col at 1024').toBeCloseTo(WIDTHS_AT_1024['6-col'], 0);
    },
};

export const BlanketInteractive = {
    args: { screenWidth: 1024 },
    render: (args) => (
        <Modal inline="static" open screenWidth={args.screenWidth} screenHeight={420} width="6-col" title="Move session" onOpenChange={() => {}} footer={footerWithAction('Move session')}>
            {bodyCopy}
        </Modal>
    ),
};

export const BlanketLayers = {
    render: () => (
        <Modal open title="Move session" onOpenChange={() => {}} footer={footerWithAction('Move session')}>
            {bodyCopy}
        </Modal>
    ),
    play: async ({ canvasElement }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        const overlay = canvasElement.ownerDocument.querySelector('.plus-modal-blanket');
        await expect(getComputedStyle(overlay).position).toBe('fixed');
        await expect(overlay.matches(':popover-open'), 'in the top layer').toBe(true);
    },
};

export const BlanketConfirmOverPanel = {
    render: () => (
        <div style={{ position: 'relative', width: 1024, maxWidth: '100%', height: 520, overflow: 'hidden', background: 'var(--ds-surface)' }}>
            <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0 }}>
                <PanelContainer width="var(--panel-width-default)">
                    <PanelHeader title="Session" actions={<PanelCloseAction onClick={() => {}} />} />
                    <PanelBody>
                        <p style={{ margin: 0, ...typeStyle('body-default') }}>Thursday, 4:30 PM with Ana Ruiz.</p>
                    </PanelBody>
                </PanelContainer>
            </div>
            <Modal type="confirm" inline="static" open screenWidth={1024} screenHeight={520} width="6-col" title="Discard changes?" onOpenChange={() => {}} footer={footerWithAction('Discard')} style={{ margin: 'auto' }}>
                <p style={{ margin: 0, ...typeStyle('body-default') }}>Your edits to this session are not saved.</p>
            </Modal>
        </div>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const confirm = canvas.getByRole('alertdialog', { name: 'Discard changes?' });
        await expect(confirm.getBoundingClientRect().width, '6-col at 1024').toBeCloseTo(WIDTHS_AT_1024['6-col'], 0);
        await expect(canvasElement.querySelectorAll('.plus-modal-blanket').length).toBe(1);
    },
};

/** An in-place Modal on a screen whose height is a percentage counts the blanket padding once: it shows whole in a frame that fits it. */
export const BlanketPercentHeight = {
    render: () => (
        <div style={{ position: 'relative', height: '340px' /* demo frame */ }}>
            <Modal inline="static" open screenHeight="100%" width="6-col" title="Move session" footer={footerActions} onOpenChange={() => {}}>
                {bodyCopy}
            </Modal>
        </div>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const [modal] = dialogs(canvas);
        const frame = canvasElement.firstElementChild;
        const body = modal.querySelector('.plus-dialog-body');
        const footer = modal.querySelector('.plus-dialog-footer');
        const modalRect = modal.getBoundingClientRect();
        const frameRect = frame.getBoundingClientRect();
        const buttons = within(footer).getAllByRole('button');
        for (const button of buttons) {
            const buttonRect = button.getBoundingClientRect();
            await expect(buttonRect.bottom, 'every footer button bottom is at or above panel bottom').toBeLessThanOrEqual(modalRect.bottom);
        }
        await expect(modalRect.bottom, 'panel bottom is inside the frame').toBeLessThanOrEqual(frameRect.bottom);
        await expect(body.scrollHeight, 'body does not scroll').toBeLessThanOrEqual(body.clientHeight);
        // The cap itself: the frame less the blanket padding above and below, once.
        const cap = frameRect.height - 2 * tokenLength(canvasElement, '--blanket-pad-y');
        await expect(modalRect.height, 'the panel stays under the cap').toBeLessThanOrEqual(cap);
        await expect(modalRect.top - frameRect.top, 'the padding above shows once').toBeGreaterThanOrEqual(tokenLength(canvasElement, '--blanket-pad-y'));
    },
};

const InPageModal = () => {
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', alignItems: 'start' }}>
            <div style={{ position: 'relative', inlineSize: '100%', blockSize: '360px' /* demo frame */, padding: 'var(--pad-y-lg)', boxSizing: 'border-box', border: 'var(--border-width-default) solid var(--ds-border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                <Button text="Move session" onClick={() => setOpen(true)} />
                <Modal
                    inline
                    open={open}
                    width="6-col"
                    title="Move session"
                    onOpenChange={(open) => !open && close()}
                    footer={(
                        <FooterActions>
                            <Button text="Not now" onClick={close} />
                            <Button text="Move" appearance="primary" onClick={close} />
                        </FooterActions>
                    )}
                >
                    <TextField label="New time" />
                </Modal>
            </div>
            <Button text="See all sessions" />
        </div>
    );
};

export const InPage = { render: InPageModal };

/** No Tab press lands outside it, what is behind it is out of reach, and Escape hands focus back. */
export const InPageKeepsFocus = {
    render: InPageModal,
    play: async ({ canvas }) => {
        const opener = canvas.getByRole('button', { name: 'Move session' });
        await userEvent.click(opener);
        const modal = await canvas.findByRole('dialog', { name: 'Move session' });
        await waitFor(() => expect(modal).toContainElement(document.activeElement));
        await expect(opener.closest('[inert]')).not.toBeNull();
        await expect(canvas.getByRole('button', { name: 'See all sessions' }).closest('[inert]')).toBeNull();
        for (let press = 0; press < 8; press += 1) {
            await userEvent.tab();
            await expect(modal).toContainElement(document.activeElement);
        }
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
        await expect(opener).toHaveFocus();
    },
};

/** On a phone a Modal keeps the Blanket's side pad at every width step, over the page or in a part of it, and nothing scrolls sideways; from 768 it keeps its step. */
export const FitsAPhone = {
    name: 'Test: A Modal fits a phone',
    tags: ['!dev'],
    parameters: { layout: 'fullscreen' },
    render: function Render() {
        const [shown, setShown] = useState(null);
        const kinds = { 'over the page': false, 'in the page': true };
        return (
            <>
                {Object.keys(kinds).flatMap((kind) => MODAL_WIDTHS.map((width) => (
                    <Button key={`${width} ${kind}`} text={`${width} ${kind}`} onClick={() => setShown({ kind, width })} />
                )))}
                <div style={{ position: 'relative', blockSize: '360px' /* demo frame */ }}>
                    {shown ? (
                        <Modal key={shown.kind} inline={kinds[shown.kind]} open width={shown.width} title={`${shown.width} ${shown.kind}`} onOpenChange={() => setShown(null)} footer={footerActions}>
                            {bodyCopy}
                        </Modal>
                    ) : null}
                </div>
            </>
        );
    },
    play: async ({ canvas, canvasElement }) => {
        // Plain Storybook can't resize its own viewport.
        if (!inTestRunner()) return;
        const { body } = canvasElement.ownerDocument;
        const page = within(body);
        const pad = tokenLength(canvasElement, '--blanket-pad-x');
        for (const kind of ['over the page', 'in the page']) {
            for (const step of MODAL_WIDTHS) {
                const name = `${step} ${kind}`;
                await userEvent.click(canvas.getByRole('button', { name }));
                const modal = await page.findByRole('dialog', { name });
                await settleAnimations(body);
                const blanket = modal.closest('.plus-modal-blanket');
                for (const width of [320, 375, 390, 767, 768]) {
                    await withTestViewport(width, 720, async () => {
                        const room = blanket.clientWidth - 2 * pad;
                        await expect(rect(modal).width, `${name} at ${width}`).toBeCloseTo(Math.min(MODAL_WIDTH_PX[step][0], room), 0);
                        await expect(rect(modal).left - rect(blanket).left, `${name} at ${width}: side margin`).toBeGreaterThanOrEqual(pad - 0.01);
                        await expect(blanket.scrollWidth, `${name} at ${width}: sideways scroll`).toBeLessThanOrEqual(blanket.clientWidth);
                    });
                }
                await userEvent.keyboard('{Escape}');
                await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
            }
        }
    },
};

const MotionOverlay = () => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button text="Session details" onClick={() => setOpen(!open)} />
            <Modal inline="static" open={open} title="Session details" onOpenChange={(open) => !open && setOpen(false)}>
                Notes from the session
            </Modal>
        </>
    );
};
const overlayMotionPlay = (reduced = false) => async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole('button', { name: 'Session details' });
    await userEvent.click(trigger);
    const surface = canvasElement.querySelector('.plus-modal');
    await expect(surface).not.toBeNull();
    await expectOverlayExit(surface, () => trigger.click(), reduced);
    await expect(canvasElement.querySelector('.plus-modal-blanket')).toBeNull();
};
export const MotionOpenClose = { render: MotionOverlay, play: overlayMotionPlay() };
export const MotionReduced = { ...MotionOpenClose, decorators: [withReducedMotion], play: overlayMotionPlay(true) };

const BlanketMotionOverlay = () => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button text="Session details" onClick={() => setOpen(!open)} />
            <Modal inline="static" open={open} title="Session details" onOpenChange={(open) => !open && setOpen(false)}>
                Notes from the session
            </Modal>
        </>
    );
};
const blanketMotionPlay = (reduced = false) => async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole('button', { name: 'Session details' });
    await userEvent.click(trigger);
    const surface = canvasElement.querySelector('.plus-modal-blanket');
    await expect(surface).not.toBeNull();
    await expectOverlayExit(surface, () => trigger.click(), reduced);
    await expect(canvasElement.querySelector('.plus-modal-blanket')).toBeNull();
};
export const BlanketMotionOpenClose = { render: BlanketMotionOverlay, play: blanketMotionPlay() };
export const BlanketMotionReduced = { ...BlanketMotionOpenClose, decorators: [withReducedMotion], play: blanketMotionPlay(true) };

/** Wrap: a Modal title longer than the Modal takes more lines and never ends in an ellipsis; the close button keeps its place and the footer is unmoved. */
export const Overflow = {
    render: () => (
        <Demo.ModalStage title={`Move ${LONG_TUTOR}'s session from ${LONG_TOPIC}`} width="4-col" screenHeight={SCREEN.height} footer={footerActions}>
            {bodyCopy}
        </Demo.ModalStage>
    ),
    play: async ({ canvas, canvasElement }) => {
        await settleAnimations(canvasElement);
        const [modal] = dialogs(canvas);
        const heading = within(modal).getByRole('heading', { level: 1 });
        const one = parseFloat(getComputedStyle(heading).lineHeight);
        await expect(getComputedStyle(heading).textOverflow, 'a title never ends in an ellipsis').not.toBe('ellipsis');
        await expect(heading.scrollWidth, 'the whole title is shown').toBeLessThanOrEqual(heading.clientWidth + 1);
        await expect(heading.getBoundingClientRect().height, 'it took more than one line').toBeGreaterThan(one * 1.5);
        await expectInsideWell(heading, modal);
        await expectInsideWell(within(modal).getByRole('button', { name: 'Close' }), modal);
        await expectNoSilentClip(modal);
    },
};

/** Full size: each screen-sized Do/Don't example of the Modal page, at its own width in a page view. The pair's "Open full size" link opens these. */
export const FullSizeConfirmNarrow = fullSizeStory(FullSizeCases.ConfirmNarrow, 1024, 'ConfirmNarrow');
export const FullSizeConfirmWide = fullSizeStory(FullSizeCases.ConfirmWide, 1024, 'ConfirmWide');
export const FullSizeConfirmsInside = fullSizeStory(FullSizeCases.ConfirmsInside, 1024, 'ConfirmsInside');
export const FullSizeModalOnModal = fullSizeStory(FullSizeCases.ModalOnModal, 1024, 'ModalOnModal');
export const FullSizeFooterPinnedModal = fullSizeStory(FullSizeCases.FooterPinnedModal, 1024, 'FooterPinnedModal');
export const FullSizeButtonInBodyModal = fullSizeStory(FullSizeCases.ButtonInBodyModal, 1024, 'ButtonInBodyModal');
export const FullSizeStepsFooterModal = fullSizeStory(FullSizeCases.StepsFooterModal, 1024, 'StepsFooterModal');
export const FullSizeTabsForStepsModal = fullSizeStory(FullSizeCases.TabsForStepsModal, 1024, 'TabsForStepsModal');
