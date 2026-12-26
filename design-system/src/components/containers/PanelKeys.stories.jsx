import React, { useMemo, useRef, useState } from 'react';
import { expect, waitFor, within } from 'storybook/test';
import { Button, ButtonItem, DropdownMenu, Frame, Modal, PanelBody, PanelCloseAction, PanelContainer, PanelHeader, PanelOverlay, Select, Sidebar, usePanelControl } from '@/components';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { inTestRunner, pressAt, pressKey, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

/**
 * What the keyboard does around a Panel, on real browser input: Tab passes
 * through one that shares the page and stays in one that covers it, opening
 * starts on the content, and only one floats at a time. The Frame decides from
 * its own width what docks and what floats, so each story runs at several.
 *
 * Run: npx vitest run --project=storybook design-system/src/components/containers/PanelKeys.stories.jsx
 */
export default {
    title: 'Components/Containers/Panel/Keys',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

const OpenPanel = ({ text = 'Open panel' }) => {
    const panel = usePanelControl();
    return <Button text={text} onClick={() => panel.setOpen(true)} />;
};

const ClosePanel = () => {
    const panel = usePanelControl();
    return <PanelCloseAction onClick={() => panel.setOpen(false)} />;
};

/** A Frame with a Panel, controls on the page before and after what opens it, an Inbox, and a control past the Frame. */
const Demo = ({ kind = 'details', isTextOnly = false }) => {
    const [host, setHost] = useState(null);
    const [isInboxOpen, setIsInboxOpen] = useState(false);
    const bellRef = useMemo(() => ({ get current() { return host?.querySelector('.plus-sidebar-account__bell') ?? null; } }), [host]);
    return (
        <>
            <div ref={setHost} style={{ position: 'relative' }}>
                <Frame
                    panelKind={kind}
                    panelLabel="Record"
                    panelStorageKey={null}
                    sidebar={(
                        <Sidebar
                            user="tutor"
                            activeId="home"
                            account={{ name: 'Maya Chen', role: 'Tutor' }}
                            inboxOpen={isInboxOpen}
                            onInbox={() => setIsInboxOpen((isOpen) => !isOpen)}
                            storageKey={null}
                        />
                    )}
                    panel={(
                        <PanelContainer>
                            <PanelHeader title="Record" actions={isTextOnly ? undefined : <ClosePanel />} />
                            <PanelBody>{isTextOnly ? 'Ran 45 minutes over.' : <Button text="Inside" onClick={() => setIsInboxOpen(true)} />}</PanelBody>
                        </PanelContainer>
                    )}
                >
                    {/* Centered, so neither floating Panel covers what a mouse presses. */}
                    <div style={{ display: 'grid', gap: 'var(--stack-md)', justifyItems: 'center' }}>
                        <Button text="Before" />
                        <OpenPanel />
                        <Button text="After" />
                        <Button text="Last on the page" />
                    </div>
                </Frame>
                {host ? (
                    <PanelOverlay open={isInboxOpen} onOpenChange={setIsInboxOpen} label="Inbox" container={host} triggerRef={bellRef}>
                        <PanelContainer>
                            <PanelHeader title="Inbox" actions={<PanelCloseAction onClick={() => setIsInboxOpen(false)} />} />
                            <PanelBody><Button text="Update" /></PanelBody>
                        </PanelContainer>
                    </PanelOverlay>
                ) : null}
            </div>
            <Button text="Past the Frame" />
        </>
    );
};

const parts = (canvasElement) => {
    const canvas = within(canvasElement);
    const button = (name) => canvas.getByRole('button', { name });
    return {
        button,
        opener: () => button('Open panel'),
        bell: () => canvasElement.querySelector('.plus-sidebar-account__bell'),
        panel: () => canvasElement.querySelector('.plus-frame__panel:not([hidden])'),
        inbox: () => canvasElement.querySelector('.plus-panel-overlay:not([hidden])'),
        handle: () => canvasElement.querySelector('.plus-frame__splitter'),
        closeOf: (surface) => within(surface).getByRole('button', { name: 'Close' }),
    };
};

const byKey = async (control) => {
    await newPress();
    control.focus();
    await pressKey('Enter');
};

const byMouse = async (control) => {
    const box = control.getBoundingClientRect();
    await pressAt(box.left + box.width / 2, box.top + box.height / 2);
};

const focusIs = (element, why) => waitFor(() => expect(document.activeElement, why).toBe(element));

/** Presses a real key and expects focus on each stop in turn. */
const walk = async (key, stops) => {
    for (const stop of stops) {
        await pressKey(key);
        await focusIs(stop, `${key} to ${stop.textContent || stop.getAttribute('aria-label')}`);
    }
};

const at = (width, run) => async ({ canvasElement }) => {
    // Real keys exist only in the runner.
    if (!inTestRunner()) return;
    await withTestViewport(width, 900, async () => {
        const p = parts(canvasElement);
        await waitFor(() => expect(p.opener()).toBeVisible());
        await run(p);
    });
};

const passesThrough = (kind, width, look) => ({
    render: () => <Demo kind={kind} />,
    play: at(width, async (p) => {
        await byKey(p.opener());
        await waitFor(() => expect(p.panel()).toHaveClass(`plus-frame__panel--${look}`));
        const close = p.closeOf(p.panel());
        await focusIs(close, 'opening starts on the first control');
        const handle = p.handle();
        await expect(Boolean(handle), 'a handle from 1024 up').toBe(width >= 1024);
        await walk('Tab', [p.button('Inside'), ...(handle ? [handle] : []), p.button('Past the Frame')]);
        await walk('Shift+Tab', [...(handle ? [handle] : []), p.button('Inside'), close, p.button('Last on the page'), p.button('After'), p.opener()]);
        close.focus();
        await pressKey('Escape');
        await waitFor(() => expect(p.panel(), 'Escape closes it').toBeNull());
        await focusIs(p.opener(), 'and gives focus back');
    }),
});

/** Docked beside the page, with the Sidebar and without it. */
export const TabPassesDockedPanelAt1440 = passesThrough('ai', 1440, 'docked');
export const TabPassesDockedPanelAt1200 = passesThrough('ai', 1200, 'docked');
/** Details floats, and the page beside it stays usable. */
export const TabPassesDetailsAt1440 = passesThrough('details', 1440, 'overlay');
export const TabPassesDetailsAt1024 = passesThrough('details', 1024, 'overlay');
export const TabPassesDetailsAt768 = passesThrough('details', 768, 'overlay');

/** The Inbox comes after the Frame in the page. */
export const TabPassesInbox = {
    render: () => <Demo />,
    play: at(1440, async (p) => {
        await byKey(p.bell());
        await waitFor(() => expect(p.inbox()).not.toBeNull());
        const close = p.closeOf(p.inbox());
        await focusIs(close, 'opening starts on the first control');
        await walk('Tab', [p.button('Update'), p.button('Past the Frame')]);
        await walk('Shift+Tab', [p.button('Update'), close, p.button('Last on the page')]);
        await pressKey('Escape');
        await waitFor(() => expect(p.inbox(), 'Escape from the page closes it').toBeNull());
    }),
};

const holdsFocus = (kind, width) => ({
    render: () => <Demo kind={kind} />,
    play: at(width, async (p) => {
        await byKey(p.opener());
        await waitFor(() => expect(p.panel()).toHaveAttribute('aria-modal', 'true'));
        const close = p.closeOf(p.panel());
        await focusIs(close, 'opening starts on the first control');
        const last = p.handle() ? [p.handle()] : [];
        await walk('Tab', [p.button('Inside'), ...last, close]);
        await walk('Shift+Tab', [...last, p.button('Inside'), close]);
        await pressKey('Escape');
        await waitFor(() => expect(p.panel(), 'Escape closes it').toBeNull());
        await focusIs(p.opener(), 'and gives focus back');
    }),
});

/** A Panel that covers the page keeps Tab: full-width Details, and the AI panel wherever it floats. */
export const TabStaysInDetailsUnder768 = holdsFocus('details', 700);
export const TabStaysInFloatingAiPanel = holdsFocus('ai', 1100);

const oneAtATime = (press) => ({
    render: () => <Demo />,
    play: at(1440, async (p) => {
        await press(p.opener());
        await waitFor(() => expect(p.panel()?.contains(document.activeElement)).toBe(true));
        await press(p.bell());
        await waitFor(() => expect(p.panel(), 'the Inbox closes Details').toBeNull());
        await focusIs(p.closeOf(p.inbox()), 'focus is in the Inbox');
        await press(p.opener());
        await waitFor(() => expect(p.inbox(), 'Details closes the Inbox').toBeNull());
        await focusIs(p.closeOf(p.panel()), 'focus is in Details');
        await pressKey('Escape');
        await waitFor(() => expect(p.panel()).toBeNull());
        await focusIs(p.opener(), 'Escape gives focus back to what opened Details');
        // The Inbox was closed for Details once; closed by hand it still gives focus back.
        await press(p.bell());
        await waitFor(() => expect(p.inbox()?.contains(document.activeElement)).toBe(true));
        await pressKey('Escape');
        await waitFor(() => expect(p.inbox()).toBeNull());
        await focusIs(p.bell(), 'and to the bell');
    }),
});

export const OneFloatingPanelByKeyboard = oneAtATime(byKey);
export const OneFloatingPanelByMouse = oneAtATime(byMouse);

/** A control in Details opens the Inbox: Details closes with focus in it, and focus still lands in the Inbox. */
export const InboxOpenedFromDetails = {
    render: () => <Demo />,
    play: at(1440, async (p) => {
        await byKey(p.opener());
        await focusIs(p.closeOf(p.panel()), 'focus is in Details');
        await byKey(p.button('Inside'));
        await waitFor(() => expect(p.panel(), 'the Inbox closes Details').toBeNull());
        await focusIs(p.closeOf(p.inbox()), 'focus is in the Inbox');
    }),
};

/** With only text in it, the Panel itself takes focus, under its name; the handle is the next stop. */
export const TextOnlyPanelTakesFocus = {
    render: () => <Demo isTextOnly />,
    play: at(1440, async (p) => {
        await byKey(p.opener());
        await waitFor(() => expect(p.panel()).not.toBeNull());
        await focusIs(p.panel(), 'the Panel, not the handle');
        await expect(p.panel()).toHaveAttribute('tabindex', '-1');
        await expect(p.panel()).toHaveAccessibleName('Record');
        await walk('Tab', [p.handle(), p.button('Past the Frame')]);
        p.handle().focus();
        await walk('Shift+Tab', [p.button('Last on the page')]);
    }),
};

/** A page that fills the window, with a PanelOverlay over its end, as a flow page places one. */
const Over = () => {
    const [host, setHost] = useState(null);
    const [isOpen, setIsOpen] = useState(false);
    const triggerRef = useRef(null);
    return (
        <div ref={setHost} style={{ position: 'relative', blockSize: '100vh' }}>
            <div>
                <Button ref={triggerRef} text="Open panel" onClick={() => setIsOpen(true)} />
                <Button text="Behind" />
            </div>
            {host ? (
                <PanelOverlay open={isOpen} onOpenChange={setIsOpen} placement="end" label="Details" container={host} triggerRef={triggerRef}>
                    <PanelContainer>
                        <PanelHeader title="Details" actions={<PanelCloseAction onClick={() => setIsOpen(false)} />} />
                        <PanelBody><Button text="Inside" /></PanelBody>
                    </PanelContainer>
                </PanelOverlay>
            ) : null}
        </div>
    );
};

const overlayed = (width, covers) => ({
    render: () => <Over />,
    play: at(width, async (p) => {
        const behind = p.button('Behind');
        await byKey(p.opener());
        await waitFor(() => expect(p.inbox()?.contains(document.activeElement), 'opening starts in the Panel').toBe(true));
        if (covers) {
            await waitFor(() => expect(behind.closest('[inert]'), 'the page behind is out of reach').not.toBeNull());
            await expect(behind.closest('[aria-hidden="true"]'), 'and out of the accessibility tree').not.toBeNull();
        } else {
            await expect(behind.closest('[inert]'), 'beside the Panel the page keeps working').toBeNull();
        }
        await pressKey('Escape');
        await waitFor(() => expect(p.inbox()).toBeNull());
        await expect(behind.closest('[inert]'), 'the page is back').toBeNull();
        await focusIs(p.opener(), 'and focus is where it was');
    }),
});

export const PanelOverlayCoveringThePageTakesItAway = overlayed(375, true);
export const PanelOverlayBesideThePageLeavesIt = overlayed(1024, false);

/** A covering Panel with a menu, a select and a Modal of its own, each mounted beside it, not in it. */
const Busy = () => {
    const [host, setHost] = useState(null);
    const [isOpen, setIsOpen] = useState(false);
    const [isModal, setIsModal] = useState(false);
    const [site, setSite] = useState('north');
    const [done, setDone] = useState([]);
    const did = (what) => () => setDone((now) => [...now, what]);
    return (
        <div ref={setHost} style={{ position: 'relative', blockSize: '100vh' }}>
            <Button text="Open panel" onClick={() => setIsOpen(true)} />
            <output>{done.join(' ')}</output>
            {host ? (
                <PanelOverlay open={isOpen} onOpenChange={setIsOpen} placement="end" label="Details" container={host}>
                    <PanelContainer>
                        <PanelHeader title="Details" actions={<PanelCloseAction onClick={() => setIsOpen(false)} />} />
                        <PanelBody>
                            <DropdownMenu trigger={<Button>Menu</Button>}><ButtonItem onClick={did('copied')}>Copy link</ButtonItem></DropdownMenu>
                            <Select aria-label="Site" value={site} onValueChange={(next) => { setSite(next); did('picked')(); }} options={[{ value: 'north', label: 'North' }, { value: 'south', label: 'South' }]} />
                            <Button text="Edit" onClick={() => setIsModal(true)} />
                        </PanelBody>
                    </PanelContainer>
                </PanelOverlay>
            ) : null}
            <Modal open={isModal} onOpenChange={setIsModal} title="Edit session"><Button text="Keep" onClick={did('kept')} /></Modal>
        </div>
    );
};

/** Real presses reach what a covering Panel opens, the second time it opens too. */
export const PanelOverlayCoveringThePageKeepsItsPopups = {
    render: () => <Busy />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        await withTestViewport(375, 900, async () => {
            const page = within(canvasElement.ownerDocument.body);
            const press = async (find) => {
                const control = await waitFor(find);
                await newPress();
                // Real pointer input: an inert target takes none of it.
                await waitFor(() => {
                    const { x, y, width, height } = control.getBoundingClientRect();
                    expect(control.contains(document.elementFromPoint(x + width / 2, y + height / 2))).toBe(true);
                });
                await byMouse(control);
            };
            const output = () => canvasElement.querySelector('output');
            for (const round of [1, 2]) {
                await press(() => page.getByRole('button', { name: 'Open panel' }));
                await press(() => page.getByRole('button', { name: 'Menu' }));
                await press(() => page.getByRole('menuitem', { name: 'Copy link' }));
                await press(() => page.getByRole('combobox', { name: 'Site' }));
                await press(() => page.getByRole('option', { name: round === 1 ? 'South' : 'North' }));
                await press(() => page.getByRole('button', { name: 'Edit' }));
                await press(() => page.getByRole('button', { name: 'Keep' }));
                await waitFor(() => expect(output()).toHaveTextContent(Array(round).fill('copied picked kept').join(' ')));
                await pressKey('Escape');
                await waitFor(() => expect(page.queryByRole('dialog', { name: 'Edit session' })).toBeNull());
                await press(() => page.getByRole('button', { name: 'Close' }));
                await waitFor(() => expect(page.queryByRole('complementary')).toBeNull());
            }
        });
    },
};
