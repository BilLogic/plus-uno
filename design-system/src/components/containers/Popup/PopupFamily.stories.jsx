import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { probe, px } from '@/storybook-docs/lib/style-probes.js';
import { askPerson, Button, ButtonItem, DropdownMenu, Flag, FlagGroup, Modal, Popup, Tooltip } from '@/components';
/**
 * The Popup family: Popup, Flag and Tooltip. Menu's own behavior and size
 * cover lives on `DropdownMenu`'s own stories
 * (`Components/Buttons/Dropdown menu`), since it draws from the
 * Menu family's own tokens rather than this page's older Popup numbers.
 *
 * Floating layers behave the same everywhere, and these stories hold them to
 * the Popup container page: popups auto 160 to 320 or a column step, padded 16,
 * tooltips 4 · 8 up to 240, flags 400 wide stacking 16 apart top-right, and
 * every one of them at least 8 from the screen edge, 4 from its trigger.
 *
 * Popups and tooltips portal out of the story canvas, so those queries run
 * against the document. Their triggers are plain `button`s: Popper measures
 * the trigger through a ref, and a host element is the one that is sure to
 * take one.
 */

export default {
    title: 'Components/Containers/Popup/Behavior',
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Behavior cover for the Popup family: menu rows and scrolling, popup '
                    + 'and tooltip sizes, flag stacking, and the 8 kept from the screen edge.',
            },
        },
    },
};

/** The document a portal renders into. */
const documentOf = (canvasElement) => canvasElement.ownerDocument;

/**
 * Open once the story has mounted. Popper measures the trigger through its
 * ref, which is only attached after the first render; a popup asked to show
 * on that first render has nothing to measure yet, so these stories open it
 * a beat later, the way a click would.
 */
function useOpenAfterMount() {
    const [open, setOpen] = React.useState(false);
    React.useEffect(() => { setOpen(true); }, []);
    return open;
}

// ---------------------------------------------------------------------------
// Popup
// ---------------------------------------------------------------------------

const popupIds = { auto: 'pf-popup-auto', '3-col': 'pf-popup-3-col', '4-col': 'pf-popup-4-col' };

export const PopupWidths = () => {
    const open = useOpenAfterMount();
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '200px', padding: '24px 600px 240px 24px' }}>
            {Object.entries(popupIds).map(([width, id]) => (
                <Popup
                    key={width}
                    id={id}
                    width={width}
                    triggerType="manual"
                    open={open}
                    placement="bottom-start"
                    title="Session notes"
                    trigger={<Button>{`Popup ${width}`}</Button>}
                >
                    Notes stay with the session.
                </Popup>
            ))}
        </div>
    );
};

PopupWidths.play = async ({ canvasElement }) => {
    const doc = documentOf(canvasElement);
    const widths = {};
    for (const [width, id] of Object.entries(popupIds)) {
        const popup = await waitFor(() => {
            const node = doc.getElementById(id);
            if (!node) throw new Error(`${id} not open`);
            return node;
        });
        widths[width] = popup.getBoundingClientRect().width;
        const style = getComputedStyle(popup);
        await expect(px(style.paddingTop)).toBe(16);
        await expect(px(style.paddingLeft)).toBe(16);
        await expect(px(style.borderTopLeftRadius)).toBe(12);
    }

    // Auto hugs one list inside 160 to 320; a column step is wider by a column.
    await expect(widths.auto).toBeGreaterThanOrEqual(160);
    await expect(widths.auto).toBeLessThanOrEqual(320);
    await expect(widths['4-col']).toBeGreaterThan(widths['3-col']);

    // One surface: the title is heading.xsmall 14/20 on the popup's own fill,
    // not a dark header bar.
    const popup = doc.getElementById(popupIds.auto);
    const title = within(popup).getByText('Session notes');
    await expect(getComputedStyle(title).fontSize).toBe('14px');
    await expect(getComputedStyle(title).lineHeight).toBe('20px');
    await expect(getComputedStyle(title).backgroundColor).toBe('rgba(0, 0, 0, 0)');

    // 4 from its trigger.
    const trigger = within(canvasElement).getByRole('button', { name: 'Popup auto' });
    await waitFor(() => expect(
        Math.round(popup.getBoundingClientRect().top - trigger.getBoundingClientRect().bottom),
    ).toBe(4));
};

/** Whether `element`'s center is the topmost thing there. */
const isOnTop = (element) => {
    const box = element.getBoundingClientRect();
    return element.contains(element.ownerDocument.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
};

/** A popup opens in the browser's top layer: no card clips it and no raised part of the page covers it. */
export const PopupLayers = () => {
    const [inPlace, setInPlace] = React.useState(null);
    const open = useOpenAfterMount();
    const popup = { triggerType: 'manual', open, placement: 'bottom-start', children: 'Notes stay with the session.' };
    return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', padding: '16px' }}>
            <div style={{ position: 'relative', overflow: 'hidden', height: '48px', transform: 'translateX(0)' }}>
                <Popup {...popup} id="pf-popup-page" title="In a clipped card" trigger={<Button>Page popup</Button>} />
            </div>
            <div ref={setInPlace} style={{ position: 'relative' }}>
                {inPlace && <Popup {...popup} id="pf-popup-in-place" container={inPlace} title="In a picture" trigger={<Button>In place</Button>} />}
            </div>
            <div data-testid="raised" style={{ gridColumn: '1 / -1', position: 'relative', zIndex: 9999, height: '160px', background: 'var(--ds-surface-sunken)' }} />
        </div>
    );
};

PopupLayers.play = async ({ canvasElement }) => {
    const doc = documentOf(canvasElement);
    const [page, inPlace] = await waitFor(() => {
        const nodes = ['pf-popup-page', 'pf-popup-in-place'].map((id) => doc.getElementById(id));
        if (nodes.some((n) => !n)) throw new Error('not open');
        return nodes;
    });
    await expect(page.matches(':popover-open'), 'in the top layer').toBe(true);
    await waitFor(() => expect(isOnTop(page), 'over the page, not clipped').toBe(true));
    // Given a container, it is part of a picture and stays in it.
    await expect(inPlace.matches(':popover-open'), 'in its container').toBe(false);
    await expect(getComputedStyle(inPlace).zIndex).toBe(probe(canvasElement, 'zIndex', 'var(--layer-popup)', { position: 'relative' }));
};

const NestedLayersHost = () => {
    const [open, setOpen] = React.useState(false);
    return (
        <>
            <Button onClick={() => setOpen(true)}>Open session</Button>
            <Modal open={open} title="Session" showBottomButtons={false} onOpenChange={setOpen}>
                <p>Thursday at 4:30 PM</p>
                <Popup placement="bottom-start" title="Details" trigger={<Button>Details</Button>}>
                    <DropdownMenu trigger={<Button>Actions</Button>}>
                        <ButtonItem>Edit session</ButtonItem>
                    </DropdownMenu>
                </Popup>
            </Modal>
        </>
    );
};

/** Escape and a press outside each close the last layer opened, and focus goes back to what opened it. */
export const NestedLayersCloseInOrder = () => <NestedLayersHost />;

NestedLayersCloseInOrder.play = async ({ canvasElement }) => {
    const page = within(documentOf(canvasElement).body);
    const button = (name) => page.getByRole('button', { name });
    const openMenu = async () => {
        await userEvent.click(button('Actions'));
        return page.findByRole('menuitem', { name: 'Edit session' });
    };
    await userEvent.click(button('Open session'));
    await page.findByRole('dialog', { name: 'Session' });
    await userEvent.click(button('Details'));
    const popup = await page.findByRole('dialog', { name: 'Details' });
    await waitFor(async () => expect(isOnTop(await openMenu())).toBe(true));

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(page.queryByRole('menuitem')).toBeNull());
    await expect(popup).toBeVisible();
    await waitFor(() => expect(button('Actions')).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(popup).not.toBeInTheDocument());
    await expect(page.getByRole('dialog', { name: 'Session' })).toBeVisible();
    await waitFor(() => expect(button('Details')).toHaveFocus());

    // A press on the popup closes the menu; one on the Modal closes the popup; one on the Blanket closes the Modal.
    await userEvent.click(button('Details'));
    await openMenu();
    await userEvent.click(page.getByText('Details', { selector: '.plus-popup-title' }));
    await waitFor(() => expect(page.queryByRole('menuitem')).toBeNull());
    await expect(page.getByRole('dialog', { name: 'Details' })).toBeVisible();
    await userEvent.click(page.getByText('Thursday at 4:30 PM'));
    await waitFor(() => expect(page.queryByRole('dialog', { name: 'Details' })).toBeNull());
    await userEvent.click(page.getByRole('dialog', { name: 'Session' }).closest('.plus-modal-blanket'));
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(button('Open session')).toHaveFocus());
};

const FlagUnderModalHost = () => {
    const [open, setOpen] = React.useState(false);
    const [shown, setShown] = React.useState(true);
    return (
        <>
            <Button onClick={() => setOpen(true)}>Open session</Button>
            <FlagGroup>
                <Flag
                    title="Note deleted"
                    timer
                    delay={60000}
                    sound={false}
                    open={shown}
                    onOpenChange={setShown}
                    actions={[{ text: 'Undo', onClick: () => setShown(false) }]}
                >
                    <Tooltip text="Thursday at 4:30 PM" placement="bottom"><Button spacing="compact">Session</Button></Tooltip>
                </Flag>
            </FlagGroup>
            <Modal open={open} title="Session" showBottomButtons={false} onOpenChange={setOpen}>Thursday at 4:30 PM</Modal>
        </>
    );
};

/** A Flag that was there first stays above a Modal, keeps counting, and shows its own tooltip above itself. */
export const FlagStaysAboveAModal = () => <FlagUnderModalHost />;

FlagStaysAboveAModal.play = async ({ canvasElement }) => {
    const page = within(documentOf(canvasElement).body);
    const title = await page.findByText('Note deleted');
    await waitFor(() => expect(isOnTop(title)).toBe(true));
    const bar = title.closest('.plus-flag').querySelector('.plus-flag-timer');
    const countdown = bar.getAnimations({ subtree: true }).find((each) => each.effect.getComputedTiming().duration >= 60000);
    const before = countdown.currentTime;
    await userEvent.click(page.getByRole('button', { name: 'Open session' }));
    const modal = await page.findByRole('dialog', { name: 'Session' });
    await waitFor(() => expect(isOnTop(title), 'above the Blanket').toBe(true));
    await expect(countdown.playState !== 'idle' && countdown.currentTime >= before, 'the countdown goes on').toBe(true);

    await userEvent.hover(page.getByRole('button', { name: 'Session' }));
    const tooltip = await page.findByRole('tooltip', undefined, { timeout: 2000 });
    await waitFor(() => expect(isOnTop(tooltip), 'its tooltip is above it').toBe(true));
    await userEvent.click(page.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(title).not.toBeInTheDocument());
    await expect(modal, 'pressing the Flag leaves the Modal').toBeVisible();
};

/** An agent's question over a page with a popup open: the question is on top, and the popup is still there after it. */
export const QuestionOverAPopup = () => {
    const open = useOpenAfterMount();
    return (
        <div style={{ padding: '16px 16px 200px' }}>
            <Popup id="pf-popup-asked" triggerType="manual" rootClose open={open} placement="bottom-start" title="Draft" trigger={<Button>Draft</Button>}>
                <Button>Send note</Button>
            </Popup>
        </div>
    );
};

QuestionOverAPopup.play = async ({ canvasElement }) => {
    const page = within(documentOf(canvasElement).body);
    const popup = await page.findByRole('dialog', { name: 'Draft' });
    const answer = askPerson({ label: 'Send note', action: 'press', confirm: 'Sends the note to Ana' }, new AbortController().signal);
    const question = await page.findByRole('alertdialog');
    await waitFor(() => expect(isOnTop(question)).toBe(true));
    await expect(documentOf(canvasElement).querySelectorAll('.plus-modal-blanket')).toHaveLength(1);
    await userEvent.keyboard('{Escape}');
    await expect(await answer).toBe(false);
    await waitFor(() => expect(page.queryByRole('alertdialog')).toBeNull());
    await expect(popup, 'Escape closed only the question').toBeVisible();
};

/** Only a group held to the screen opens over the page. One held to a parent, and a Flag on its own, stay where they are. */
export const FlagsInThePage = () => (
    <div style={{ position: 'relative', minHeight: '240px' }}>
        <FlagGroup containerPosition="absolute"><Flag title="Held to a parent" autohide={false} sound={false} /></FlagGroup>
        <Flag title="On its own" autohide={false} sound={false} />
    </div>
);

FlagsInThePage.play = async ({ canvas }) => {
    for (const title of ['Held to a parent', 'On its own']) {
        const text = await canvas.findByText(title);
        await expect(text.closest(':popover-open'), title).toBeNull();
        await waitFor(() => expect(text).toBeVisible());
    }
};

export const PopupKeepsOffTheScreenEdge = () => {
    const open = useOpenAfterMount();
    return (
        <div style={{ position: 'fixed', top: '16px', left: 0 }}>
            <Popup
                id="pf-popup-edge"
                width="4-col"
                triggerType="manual"
                open={open}
                placement="bottom"
                trigger={<Button>Edge</Button>}
            >
                A wide popup opened from a trigger at the screen edge.
            </Popup>
        </div>
    );
};

PopupKeepsOffTheScreenEdge.play = async ({ canvasElement }) => {
    const doc = documentOf(canvasElement);
    await waitFor(() => {
        const popup = doc.getElementById('pf-popup-edge');
        if (!popup) throw new Error('not open');
        return expect(popup.getBoundingClientRect().left).toBeGreaterThanOrEqual(8);
    });
};

// ---------------------------------------------------------------------------
// Tooltip
// ---------------------------------------------------------------------------

export const TooltipSize = () => {
    const open = useOpenAfterMount();
    return (
        <div style={{ position: 'fixed', top: '48px', left: 0 }}>
            <Tooltip
                id="pf-tooltip"
                open={open}
                placement="bottom"
                text="Copies the session link so you can paste it into a message to the student's family"
            >
                <Button>Copy</Button>
            </Tooltip>
        </div>
    );
};

TooltipSize.play = async ({ canvasElement }) => {
    const doc = documentOf(canvasElement);
    const tooltip = await waitFor(() => {
        const node = doc.getElementById('pf-tooltip');
        if (!node) throw new Error('not open');
        return node;
    });
    const inner = tooltip;
    const style = getComputedStyle(inner);
    await expect(px(style.paddingTop)).toBe(4);
    await expect(px(style.paddingLeft)).toBe(8);
    await expect(px(style.borderTopLeftRadius)).toBe(6);
    await expect(style.fontSize).toBe('12px');
    await expect(style.lineHeight).toBe('16px');
    // It wraps past max-width-tooltip.
    await expect(inner.getBoundingClientRect().width).toBe(240);
    // And keeps 8 from the screen edge, 4 from its trigger.
    await waitFor(() => expect(inner.getBoundingClientRect().left).toBeGreaterThanOrEqual(8));
    const trigger = within(canvasElement).getByRole('button', { name: 'Copy' });
    await waitFor(() => expect(
        Math.round(inner.getBoundingClientRect().top - trigger.getBoundingClientRect().bottom),
    ).toBe(4));
};

// ---------------------------------------------------------------------------
// Flag
// ---------------------------------------------------------------------------

export const FlagsStack = () => (
    <FlagGroup data-testid="pf-flags">
        <Flag appearance="success" title="Changes saved" open autohide={false} data-testid="pf-flag-1">
            Your session notes are saved.
        </Flag>
        <Flag appearance="error" title="Upload failed" open data-testid="pf-flag-2">
            The file was larger than 10 MB.
        </Flag>
    </FlagGroup>
);

FlagsStack.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = documentOf(canvasElement);
    // Measure where the flags settle: their enter slide moves them until it lands.
    await Promise.all(['pf-flag-1', 'pf-flag-2'].flatMap((id) => canvas.getByTestId(id).getAnimations().map((a) => a.finished)));
    const first = canvas.getByTestId('pf-flag-1').getBoundingClientRect();
    const second = canvas.getByTestId('pf-flag-2').getBoundingClientRect();
    const view = { width: doc.documentElement.clientWidth, height: doc.defaultView.innerHeight };

    // Top right by default, 8 from the screen edge.
    await expect(Math.round(view.width - first.right)).toBe(8);
    await expect(Math.round(first.top)).toBe(8);
    // 400 wide, 16 apart.
    await expect(first.width).toBe(400);
    await expect(Math.round(second.top - first.bottom)).toBe(16);

    // Padded 16, title heading.xsmall 14/20 on the flag's own surface.
    const flag = canvas.getByTestId('pf-flag-1');
    await expect(px(getComputedStyle(flag).paddingTop)).toBe(16);
    const title = within(flag).getByText('Changes saved');
    await expect(getComputedStyle(title).fontSize).toBe('14px');
    await expect(getComputedStyle(title).lineHeight).toBe('20px');

    // The error flag stays: it has no timer to run out.
    await expect(canvas.getByTestId('pf-flag-2')).toBeVisible();
};
