import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { useRef, useState } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setPlatform } from '@ui-sdk/core/testing';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Breadcrumb, ButtonItem, DropdownMenu, PanelOverlay } from '@/components';
import { reportTooltipEscape } from '@/lib/overlay';
import { ComponentExample, exampleSlug } from '@/storybook-docs/ds-docs-layout.jsx';
import { TypeCard, TypeGrid } from '@/storybook-docs/lib/docs-page-parts.jsx';
import { BarInOrder, BarScrambled, BareColumn, BareWithSidebar, CODE, MultiStepInnerSidebar, MultiStepStepsInPage } from './FrameCases.jsx';
import Frame, { FrameToggle } from './Frame.jsx';
import { usePanelControl } from './PanelControl.js';
import { FRAME_LAYOUT } from './frameLayout.js';
import { readFileSync as readSource } from 'node:fs';

vi.mock('@storybook/addon-docs/blocks', async () => {
    const React = await import('react');
    return {
        Canvas: ({ children, of }) => (
            <div data-testid="mock-canvas">
                {of?.render ? <of.render /> : children}
            </div>
        ),
        Story: ({ of }) => (of?.render ? <of.render /> : null),
        Meta: () => null,
        Title: () => null,
    };
});

const frameMdx = readFileSync(join(__dirname, 'Frame.mdx'), 'utf8');

/** Each `<Button text=... appearance=...>` of a Show code string, in source order. */
const snippetButtons = (code) => [...code.matchAll(/<(?:Link)?Button text="([^"]+)"(?: href="[^"]*")?(?: appearance="([^"]+)")?/g)]
    .map(([, text, appearance]) => `${text}:${appearance ?? 'default'}`);

/** The buttons a live case renders, in DOM order, as the same `text:appearance` strings. */
const renderedButtons = (container) => [...container.querySelectorAll('.plus-btn')].map((button) => {
    const appearance = ['primary', 'subtle', 'link', 'danger-link', 'default'].find((a) => button.classList.contains(`plus-btn--${a}`));
    return `${button.textContent.trim()}:${appearance}`;
});

describe('Frame Show code', () => {
    it.each([['BarInOrder', BarInOrder], ['BarScrambled', BarScrambled]])('%s prints the buttons the live bar renders', (key, Example) => {
        const { container } = render(<Example />);
        expect(snippetButtons(CODE[key])).toEqual(renderedButtons(container));
    });

    it('states the dock breakpoints the layout constants give', () => {
        const panelAlone = 2 * FRAME_LAYOUT.pagePad + FRAME_LAYOUT.contentFloor + FRAME_LAYOUT.panelDefault;
        const both = panelAlone + FRAME_LAYOUT.sidebarWidth;
        expect([panelAlone, both, FRAME_LAYOUT.dockMin]).toEqual([1168, 1408, 1024]);
        const here = (file) => readSource(join(__dirname, file), 'utf8');
        for (const file of ['Frame.mdx', 'FrameCases.jsx', 'FrameExamples.jsx']) {
            expect(here(file), `${file} names the old 1200 dock`).not.toMatch(/(under|or more|from|at) 1200\b(?! with)/);
        }
        // Panel owns the docking rule; Frame links to it.
        const panelMdx = here('../Panel/Panel.mdx');
        expect(panelMdx).toContain(`With the panel at its default ${FRAME_LAYOUT.panelDefault}, the first row starts at ${both} and the second at ${panelAlone}`);
        expect(frameMdx).toMatch(/components-containers-panel--docs&tab=plus-usage">Panel › What docks and what floats</);
        for (const page of [frameMdx, panelMdx]) expect(page).not.toMatch(/docked wherever it shows/);
    });
});

const withWindowWidth = (width, fn) => {
    const previousWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width });
    try {
        return fn();
    } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: previousWidth });
    }
};

describe('Frame panelKind', () => {
    it('defaults panelKind to details and floats as an overlay at 1440 with the Sidebar docked and full splitter range', () => {
        withWindowWidth(1440, () => {
            render(
                <Frame
                    panelLabel="Session details"
                    panelOpen
                    panelStorageKey={null}
                    sidebar={<div>Nav</div>}
                    panel={<div>Details</div>}
                >
                    <div>Page content</div>
                </Frame>,
            );
            const panel = document.querySelector('.plus-frame__panel');
            expect(panel).toHaveClass('plus-frame__panel--overlay');
            expect(panel).not.toHaveClass('plus-frame__panel--docked');
            expect(document.querySelector('.plus-frame__blanket')).toBeNull();
            expect(document.querySelector('.plus-frame__sidebar')).toHaveClass('plus-frame__sidebar--docked');
            const splitter = screen.getByRole('separator', { name: /Resize/i });
            expect(splitter).toHaveAttribute('aria-valuemin', String(FRAME_LAYOUT.panelMin));
            expect(splitter).toHaveAttribute('aria-valuemax', String(FRAME_LAYOUT.panelMax));
        });
    });

    it('docks AI chat at 1440 when panelKind="ai" is passed', () => {
        withWindowWidth(1440, () => {
            render(
                <Frame
                    panelKind="ai"
                    panelLabel="AI chat"
                    panelOpen
                    panelStorageKey={null}
                    sidebar={<div>Nav</div>}
                    panel={<div>Chat</div>}
                >
                    <div>Page content</div>
                </Frame>,
            );
            const aiPanel = document.querySelector('.plus-frame__panel');
            expect(aiPanel).toHaveClass('plus-frame__panel--docked');
            expect(document.querySelector('.plus-frame__sidebar')).toHaveClass('plus-frame__sidebar--docked');
        });
    });

    it('leaves a Sidebar link and a table button focusable and not inert when Details is open at 1440', () => {
        withWindowWidth(1440, () => {
            render(
                <Frame
                    panelLabel="Session details"
                    panelOpen
                    panelStorageKey={null}
                    sidebar={<nav aria-label="Primary"><a href="#sessions">Sessions</a></nav>}
                    panel={<button type="button">Close</button>}
                >
                    <table>
                        <tbody>
                            <tr>
                                <td><button type="button">Review</button></td>
                            </tr>
                        </tbody>
                    </table>
                </Frame>,
            );
            const panel = screen.getByRole('complementary', { name: 'Session details' });
            expect(panel).not.toHaveAttribute('aria-modal');
            expect(document.querySelector('.plus-frame__sidebar')).not.toHaveAttribute('inert');
            expect(document.querySelector('.plus-frame__surface')).not.toHaveAttribute('inert');

            const sidebarLink = screen.getByRole('link', { name: 'Sessions' });
            const tableButton = screen.getByRole('button', { name: 'Review' });
            expect(sidebarLink.closest('[inert]')).toBeNull();
            expect(tableButton.closest('[inert]')).toBeNull();

            sidebarLink.focus();
            expect(sidebarLink).toHaveFocus();
            tableButton.focus();
            expect(tableButton).toHaveFocus();
        });
    });

    it('moves focus into Details when opened at 1440, swaps on another row trigger, and closes on Escape or outside press', async () => {
        const RowTriggers = ({ onPick }) => {
            const panel = usePanelControl();
            return (
                <div>
                    <button type="button" aria-controls={panel?.open ? panel.panelId : undefined} onClick={() => onPick('Ava')}>Row 1</button>
                    <button type="button" aria-controls={panel?.open ? panel.panelId : undefined} onClick={() => onPick('Marcus')}>Row 2</button>
                    <p>Outside page area</p>
                </div>
            );
        };
        const Demo = () => {
            const [picked, setPicked] = useState(null);
            return (
                <Frame
                    panelLabel="Session details"
                    panelOpen={Boolean(picked)}
                    onPanelOpenChange={(next) => { if (!next) setPicked(null); }}
                    panelStorageKey={null}
                    sidebar={<nav aria-label="Primary"><a href="#sessions">Sessions</a></nav>}
                    panel={(
                        <div>
                            <h2>{picked}</h2>
                            <button type="button" onClick={() => setPicked(null)}>Close</button>
                        </div>
                    )}
                >
                    <RowTriggers onPick={setPicked} />
                </Frame>
            );
        };
        await withWindowWidth(1440, async () => {
            render(<Demo />);
            const row1 = screen.getByRole('button', { name: 'Row 1' });
            const row2 = screen.getByRole('button', { name: 'Row 2' });
            expect(row1).not.toHaveAttribute('aria-controls');
            expect(row2).not.toHaveAttribute('aria-controls');
            row1.focus();
            fireEvent.click(row1);

            const panel = await screen.findByRole('complementary', { name: 'Session details' });
            await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
            expect(row1).toHaveAttribute('aria-controls', panel.id);
            expect(row2).toHaveAttribute('aria-controls', panel.id);

            // Pressing another row trigger swaps the content in the same Panel without closing it.
            await userEvent.click(row2);
            expect(screen.getByRole('complementary', { name: 'Session details' })).toBe(panel);
            expect(within(panel).getByRole('heading', { name: 'Marcus' })).toBeInTheDocument();

            // Escape closes the Panel and returns focus to the opener.
            within(panel).getByRole('button', { name: 'Close' }).focus();
            fireEvent.keyDown(document.activeElement, { key: 'Escape' });
            await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Session details' })).toBeNull());
            expect(row1).not.toHaveAttribute('aria-controls');
            await waitFor(() => expect(row1).toHaveFocus());

            // Opening again and pressing on the page outside the Panel closes it.
            row2.focus();
            fireEvent.click(row2);
            await screen.findByRole('complementary', { name: 'Session details' });
            const outside = screen.getByText('Outside page area');
            await userEvent.click(outside);
            await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Session details' })).toBeNull());
        });
    });

    it('keeps a full-width Details Panel modal under 768', () => {
        withWindowWidth(600, () => {
            render(
                <Frame
                    panelLabel="Session details"
                    panelOpen
                    panelStorageKey={null}
                    sidebar={<div>Nav</div>}
                    panel={<button type="button">Close</button>}
                >
                    <div>Page content</div>
                </Frame>,
            );
            const panel = screen.getByRole('dialog', { name: 'Session details' });
            expect(panel).toHaveAttribute('aria-modal', 'true');
            expect(document.querySelector('.plus-frame__surface')).toHaveAttribute('inert');
        });
    });
});

describe('Frame toggleInPage', () => {
    const narrow = (ui) => withWindowWidth(800, () => render(ui));

    it('draws the closed-Sidebar toggle on its own row by default', () => {
        narrow(<Frame sidebar={<div>Nav</div>}><div>Band</div></Frame>);
        const toggle = screen.getByRole('button', { name: 'Open sidebar' });
        expect(toggle.closest('.plus-frame__head')).not.toBeNull();
    });

    it('hands the toggle to the page: no head row, one toggle, inside the page\'s band', () => {
        narrow(
            <Frame toggleInPage sidebar={<div>Nav</div>}>
                <div data-testid="band"><FrameToggle />Band</div>
            </Frame>,
        );
        expect(document.querySelector('.plus-frame__head')).toBeNull();
        const toggles = screen.getAllByRole('button', { name: 'Open sidebar' });
        expect(toggles).toHaveLength(1);
        expect(screen.getByTestId('band')).toContainElement(toggles[0]);
    });

    it('opens the Sidebar from the page\'s toggle, and draws none while it is docked', async () => {
        narrow(
            <Frame toggleInPage sidebar={<div>Nav</div>}>
                <div><FrameToggle />Band</div>
            </Frame>,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Open sidebar' }));
        await waitFor(() => expect(screen.getByText('Nav')).toBeVisible());
        expect(screen.queryByRole('button', { name: 'Open sidebar' })).toBeNull();
    });

    it('returns focus to the page\'s toggle when Escape closes the floating Sidebar', async () => {
        narrow(
            <Frame toggleInPage sidebar={<button type="button">Nav row</button>}>
                <div><FrameToggle />Band</div>
            </Frame>,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Open sidebar' }));
        const row = await screen.findByRole('button', { name: 'Nav row' });
        row.focus();
        fireEvent.keyDown(row, { key: 'Escape' });
        await waitFor(() => expect(screen.getByRole('button', { name: 'Open sidebar' })).toHaveFocus());
    });

    it('warns when toggleInPage is set and no FrameToggle is mounted', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
            narrow(<Frame toggleInPage sidebar={<div>Nav</div>}><div>Band</div></Frame>);
            expect(warn).toHaveBeenCalledWith(expect.stringContaining('no `FrameToggle` is mounted'));
        } finally {
            warn.mockRestore();
        }
    });

    it('draws no page toggle beside a docked Sidebar', () => {
        withWindowWidth(1440, () => {
            render(
                <Frame toggleInPage sidebar={<div>Nav</div>}>
                    <div><FrameToggle />Band</div>
                </Frame>,
            );
            expect(screen.queryByRole('button', { name: 'Open sidebar' })).toBeNull();
        });
    });
});

describe('Frame Show code source', () => {
    it('prints each example from FrameExamples.jsx, with none of the docs staging', () => {
        const examples = readSource(join(__dirname, 'FrameExamples.jsx'), 'utf8');
        for (const [key, code] of Object.entries(CODE)) {
            expect(code, key).toContain(`const ${key} =`);
            expect(code, key).not.toMatch(/CaseSurface|FitStage|BrowserWindow|InAppFrame|InWindow/);
            expect(examples, key).toContain(code.split('\n\n').pop());
        }
    });
});

describe('Frame live cases', () => {
    it('BarInOrder renders Save and exit, Back and Next in FooterActions without Cancel', () => {
        render(<BarInOrder />);
        expect(screen.getByRole('button', { name: 'Save and exit' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
    });

    it('BarScrambled renders the anti-pattern Cancel beside Save and exit and Next', () => {
        render(<BarScrambled />);
        expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save and exit' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    });

    it.each([
        ['MultiStepInnerSidebar', MultiStepInnerSidebar, true],
        ['MultiStepStepsInPage', MultiStepStepsInPage, true],
        ['BareColumn', BareColumn, false],
        ['BareWithSidebar', BareWithSidebar, true],
    ])('%s renders a live Frame, with its Sidebar', (_name, Example, withSidebar) => {
        const { container } = render(<Example />);
        expect(container.querySelector('.plus-frame')).not.toBeNull();
        expect(Boolean(container.querySelector('.plus-frame__sidebar'))).toBe(withSidebar);
    });

    it('has Show code source for every live pair in Frame.mdx', () => {
        const keys = [...frameMdx.matchAll(/(?:do|dont)Code=\{CODE\.(\w+)\}/g)].map(([, key]) => key);
        expect(keys.length).toBeGreaterThan(0);
        keys.forEach((key) => expect(CODE[key]?.length, key).toBeGreaterThan(20));
    });

    it('anchors each live type card to its own unique id in Frame.mdx', () => {
        const typeCards = [...frameMdx.matchAll(/<TypeCard\s+[^>]*to="#([^"]+)"[^>]*title="([^"]+)"/g)]
            .map(([, to, title]) => ({ to, title }));
        const exampleTitles = [...frameMdx.matchAll(/<ComponentExample\s+[^>]*title="([^"]+)"/g)]
            .map(([, title]) => title);
        const examplesTab = frameMdx.split('<DocsTab tab="examples">')[1].split('</DocsTab>')[0];
        const headingSlugs = [
            ...exampleTitles.map(exampleSlug),
            ...[...examplesTab.matchAll(new RegExp('^#{2,3}\\s+([^\\n<]+)', 'gm'))].map(([, h]) => exampleSlug(h)),
        ];

        expect(new Set(headingSlugs).size).toBe(headingSlugs.length);
        // The card is the example, so its anchor is its own: no heading below may repeat it.
        const ids = [...typeCards.map(({ to }) => to), ...headingSlugs];
        expect(new Set(ids).size).toBe(ids.length);
        expect(frameMdx).toMatch(/<TypeGrid( wide)? live>/);

        const Stub = { render: () => <div /> };
        render(
            <div>
                <TypeGrid live>
                    {typeCards.map(({ to, title }) => (
                        <TypeCard key={title} of={Stub} to={`#${to}`} title={title}>{title}</TypeCard>
                    ))}
                </TypeGrid>
                {exampleTitles.map((title) => (
                    <ComponentExample key={title} of={Stub} title={title} description={title} />
                ))}
            </div>,
        );

        for (const { to, title } of typeCards) {
            expect(document.getElementById(to)).toHaveTextContent(title);
            expect(screen.queryByRole('link', { name: title })).toBeNull();
        }
        for (const title of exampleTitles) {
            expect(within(document.body).getByRole('heading', { level: 3, name: title })).toHaveAttribute('id', exampleSlug(title));
        }
    });

    it('tags a closed-Sidebar header as sidebar.closed.breadcrumb only when it is a Breadcrumb, and Breadcrumb forwards only data-* props', () => {
        const { container: withCrumb } = render(
            <Frame
                sidebar={<div />}
                sidebarDocked={false}
                header={<Breadcrumb items={[{ text: 'Toolkit', href: '#toolkit' }]} data-custom="keep" title="ignore-me" />}
            >
                <p>Body</p>
            </Frame>,
        );
        const nav = withCrumb.querySelector('nav.plus-breadcrumb');
        expect(nav).toHaveAttribute('data-redline', 'sidebar.closed.breadcrumb');
        expect(nav).toHaveAttribute('data-custom', 'keep');
        expect(nav).not.toHaveAttribute('title');

        const { container: withTitle } = render(
            <Frame
                sidebar={<div />}
                sidebarDocked={false}
                header={<h1>Page title</h1>}
            >
                <p>Body</p>
            </Frame>,
        );
        expect(withTitle.querySelector('[data-redline="sidebar.closed.breadcrumb"]')).toBeNull();
    });
});

const setWidth = (value) => Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value });

describe('Frame raised Sidebar on ui-sdk', () => {
    let previousWidth;
    beforeEach(() => {
        previousWidth = window.innerWidth;
        setWidth(800);
    });
    afterEach(() => setWidth(previousWidth));

    const Menu = () => (
        <DropdownMenu trigger={<button type="button">Account</button>}>
            <ButtonItem>Profile</ButtonItem>
        </DropdownMenu>
    );
    const drawRaised = (sidebar = <nav aria-label="Primary"><a href="#a">Link</a><Menu /></nav>) => render(
        <Frame panelStorageKey={null} sidebar={sidebar}>
            <button type="button">Page button</button>
        </Frame>,
    );
    const openSidebar = async () => {
        await userEvent.click(screen.getByRole('button', { name: 'Open sidebar' }));
        return screen.findByRole('navigation', { name: 'Primary' });
    };
    const sidebarGone = () => waitFor(() => expect(screen.queryByRole('navigation', { name: 'Primary' })).toBeNull());

    it("goes by its navigation's name to an agent, and stays a box with no role", async () => {
        const agent = createAgent();
        drawRaised();
        await openSidebar();
        await waitFor(() => expect(agent.snapshot().find((entry) => entry.component === 'dialog')?.label).toBe('Primary'));
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('closes on a real press on the page', async () => {
        drawRaised();
        await openSidebar();
        await userEvent.click(screen.getByRole('button', { name: 'Page button' }));
        await sidebarGone();
    });

    const menuGone = () => waitFor(() => expect(screen.queryByRole('menu')).toBeNull());

    it('stays for the press that closes a menu open in it, and closes on the next', async () => {
        drawRaised();
        const sidebar = await openSidebar();
        await userEvent.click(within(sidebar).getByRole('button', { name: 'Account' }));
        await screen.findByRole('menu');
        await userEvent.click(screen.getByRole('button', { name: 'Page button' }));
        await menuGone();
        expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Page button' }));
        await sidebarGone();
    });

    it('does the same for its floating Panel', async () => {
        setWidth(1100);
        const onPanelOpenChange = vi.fn();
        render(
            <Frame panelStorageKey={null} panelLabel="Session details" panelOpen onPanelOpenChange={onPanelOpenChange} panel={<Menu />} sidebar={<nav aria-label="Primary" />}>
                <p>Page text</p>
            </Frame>,
        );
        await userEvent.click(screen.getByRole('button', { name: 'Account' }));
        await screen.findByRole('menu');
        await userEvent.click(screen.getByText('Page text'));
        await menuGone();
        expect(onPanelOpenChange).not.toHaveBeenCalled();
        await userEvent.click(screen.getByText('Page text'));
        await waitFor(() => expect(onPanelOpenChange).toHaveBeenCalledWith(false));
    });

    it('toggles once when the page toggle is pressed while the Sidebar peeks', async () => {
        const { container } = drawRaised();
        await userEvent.hover(container.querySelector('.plus-frame__edge'));
        await screen.findByRole('navigation', { name: 'Primary' });
        await userEvent.click(screen.getByRole('button', { name: 'Open sidebar' }));
        await sidebarGone();
        expect(screen.getByRole('button', { name: 'Open sidebar' })).toBeInTheDocument();
    });

    it('closes on Escape with focus on the page, and focuses the toggle', async () => {
        drawRaised();
        await openSidebar();
        screen.getByRole('button', { name: 'Page button' }).focus();
        await userEvent.keyboard('{Escape}');
        await sidebarGone();
        await waitFor(() => expect(screen.getByRole('button', { name: 'Open sidebar' })).toHaveFocus());
    });

    it.each([['composing', { isComposing: true }], ['the last key in Safari', { keyCode: 229 }]])('leaves Escape to an unfinished word, in the Sidebar or on the page: %s', async (_, init) => {
        render(
            <Frame panelStorageKey={null} sidebar={<nav aria-label="Primary"><input aria-label="Find" /></nav>}>
                <input aria-label="Page field" />
            </Frame>,
        );
        await openSidebar();
        for (const name of ['Find', 'Page field']) {
            const input = screen.getByRole('textbox', { name });
            input.focus();
            fireEvent.keyDown(input, { key: 'Escape', ...init });
            await new Promise((resolve) => { setTimeout(resolve, 0); });
            // The closing Sidebar stays mounted while it leaves; the page toggle comes back at once.
            expect(screen.queryByRole('button', { name: 'Open sidebar' }), name).toBeNull();
        }
        fireEvent.keyDown(screen.getByRole('textbox', { name: 'Page field' }), { key: 'Escape' });
        await sidebarGone();
    });

    it.each([['composing', { isComposing: true }], ['the last key in Safari', { keyCode: 229 }]])('leaves Escape to an unfinished word on the page beside a floating Panel: %s', async (_, init) => {
        const onPanelOpenChange = vi.fn();
        await withWindowWidth(1440, async () => {
            render(
                <Frame panelLabel="Session details" panelOpen onPanelOpenChange={onPanelOpenChange} panelStorageKey={null} sidebar={<div>Nav</div>} panel={<input aria-label="Note" />}>
                    <input aria-label="Page field" />
                </Frame>,
            );
            for (const name of ['Note', 'Page field']) {
                const input = screen.getByRole('textbox', { name });
                input.focus();
                fireEvent.keyDown(input, { key: 'Escape', ...init });
                expect(onPanelOpenChange, name).not.toHaveBeenCalled();
            }
            fireEvent.keyDown(screen.getByRole('textbox', { name: 'Page field' }), { key: 'Escape' });
            await waitFor(() => expect(onPanelOpenChange).toHaveBeenCalledTimes(1));
        });
    });

    it('lets Escape close an open menu first, then the Sidebar', async () => {
        drawRaised();
        await openSidebar();
        await userEvent.click(screen.getByRole('button', { name: 'Account' }));
        await screen.findByRole('menu');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
        await userEvent.keyboard('{Escape}');
        await sidebarGone();
    });

    it('lets Escape close an Inbox opened from the Sidebar first, then the Sidebar', async () => {
        const Inbox = () => {
            const [open, setOpen] = useState(false);
            const ref = useRef(null);
            return (
                <nav aria-label="Primary">
                    <button ref={ref} type="button" onClick={() => setOpen((o) => !o)}>Bell</button>
                    <PanelOverlay open={open} onOpenChange={setOpen} label="Inbox" triggerRef={ref}>
                        <p>Notifications</p>
                    </PanelOverlay>
                </nav>
            );
        };
        drawRaised(<Inbox />);
        await openSidebar();
        const bell = screen.getByRole('button', { name: 'Bell' });
        await userEvent.click(bell);
        await screen.findByRole('complementary', { name: 'Inbox' });
        bell.focus();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Inbox' })).toBeNull());
        expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
        await userEvent.keyboard('{Escape}');
        await sidebarGone();
    });

    it('gives an Escape that a Tooltip handled to the Inbox opened from the Sidebar first', async () => {
        const Inbox = () => {
            const [open, setOpen] = useState(false);
            const ref = useRef(null);
            return (
                <nav aria-label="Primary">
                    <button ref={ref} type="button" onClick={() => setOpen((o) => !o)}>Bell</button>
                    <PanelOverlay open={open} onOpenChange={setOpen} label="Inbox" triggerRef={ref}>
                        <p>Notifications</p>
                    </PanelOverlay>
                </nav>
            );
        };
        drawRaised(<Inbox />);
        await openSidebar();
        const bell = screen.getByRole('button', { name: 'Bell' });
        await userEvent.click(bell);
        await screen.findByRole('complementary', { name: 'Inbox' });
        const pressed = new KeyboardEvent('keydown', { key: 'Escape' });
        Object.defineProperty(pressed, 'target', { value: bell });
        act(() => reportTooltipEscape(pressed));
        await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Inbox' })).toBeNull());
        expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
        act(() => reportTooltipEscape(pressed));
        await sidebarGone();
    });

    it('hands focus to the toggle when an agent closes the Sidebar that holds it', async () => {
        drawRaised();
        await openSidebar();
        screen.getByRole('link', { name: 'Link' }).focus();
        const agent = createAgent();
        const { ref } = agent.snapshot().find((item) => item.component === 'frame');
        await act(async () => { await agent.act({ steps: [{ ref, action: 'setSidebarOpen', args: [false] }] }); });
        await sidebarGone();
        await waitFor(() => expect(screen.getByRole('button', { name: 'Open sidebar' })).toHaveFocus());
    });
});

describe('Frame docked AI panel on ui-sdk', () => {
    let previousWidth;
    beforeEach(() => {
        previousWidth = window.innerWidth;
        setWidth(1440);
        // jsdom lays nothing out, so ui-sdk would find no element visible enough to focus.
        vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(() => [{}]);
    });
    afterEach(() => {
        vi.restoreAllMocks();
        setWidth(previousWidth);
    });

    const Demo = ({ initiallyOpen = false }) => {
        const [open, setOpen] = useState(initiallyOpen);
        return (
            <Frame
                panelKind="ai"
                panelLabel="AI chat"
                panelOpen={open}
                onPanelOpenChange={setOpen}
                panelStorageKey={null}
                sidebar={<div>Nav</div>}
                panel={(
                    <div data-testid="panel-content">
                        <textarea data-autofocus aria-label="Message" />
                        <button type="button">Panel button</button>
                    </div>
                )}
            >
                <button type="button" onClick={() => setOpen(true)}>Open AI</button>
                <button type="button">Page button</button>
            </Frame>
        );
    };
    const panelUp = () => screen.queryByRole('complementary', { name: 'AI chat' });

    it('takes focus into the data-autofocus element on open, and nothing is inert', async () => {
        render(<Demo />);
        await userEvent.click(screen.getByRole('button', { name: 'Open AI' }));
        await waitFor(() => expect(screen.getByRole('textbox', { name: 'Message' })).toHaveFocus());
        expect(document.querySelector('.plus-frame__surface')).not.toHaveAttribute('inert');
    });

    it('closes on Escape from inside and gives focus back to the opener', async () => {
        render(<Demo />);
        const opener = screen.getByRole('button', { name: 'Open AI' });
        await userEvent.click(opener);
        await waitFor(() => expect(screen.getByRole('textbox', { name: 'Message' })).toHaveFocus());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(panelUp()).toBeNull());
        await waitFor(() => expect(opener).toHaveFocus());
    });

    it('stays open on Escape from the page and on a press on the page', async () => {
        render(<Demo />);
        await userEvent.click(screen.getByRole('button', { name: 'Open AI' }));
        await waitFor(() => expect(screen.getByRole('textbox', { name: 'Message' })).toHaveFocus());
        screen.getByRole('button', { name: 'Page button' }).focus();
        await userEvent.keyboard('{Escape}');
        expect(panelUp()).not.toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Page button' }));
        expect(panelUp()).not.toBeNull();
    });

    it('leaves focus where it was when an agent opens it', async () => {
        render(<Demo />);
        const page = screen.getByRole('button', { name: 'Page button' });
        page.focus();
        const agent = createAgent();
        const { ref } = agent.snapshot().find((item) => item.component === 'frame');
        await act(async () => { await agent.act({ steps: [{ ref, action: 'setPanelOpen', args: [true] }] }); });
        await waitFor(() => expect(panelUp()).not.toBeNull());
        expect(page).toHaveFocus();
    });

    it('leaves focus on the body when it is open on mount', async () => {
        render(<Demo initiallyOpen />);
        await screen.findByRole('complementary', { name: 'AI chat' });
        expect(document.body).toHaveFocus();
    });

    it('keeps the same content node when the width goes from 1440 to 1100 and back', async () => {
        render(<Demo initiallyOpen />);
        const content = await screen.findByTestId('panel-content');
        await act(async () => {
            setWidth(1100);
            window.dispatchEvent(new Event('resize'));
        });
        expect(screen.getByTestId('panel-content')).toBe(content);
        await act(async () => {
            setWidth(1440);
            window.dispatchEvent(new Event('resize'));
        });
        expect(screen.getByTestId('panel-content')).toBe(content);
    });
});

describe('Frame splitter Escape', () => {
    const draw = async () => {
        const onPanelOpenChange = vi.fn();
        withWindowWidth(1440, () => render(
            <Frame panelLabel="Details" defaultPanelOpen panelStorageKey={null} onPanelOpenChange={onPanelOpenChange} panel={<button type="button">Inside</button>}>
                <div>Page content</div>
            </Frame>,
        ));
        // The Panel's first control takes focus as it opens; wait, so it does not take it back from the splitter.
        await waitFor(() => expect(screen.getByRole('button', { name: 'Inside' })).toHaveFocus());
        const splitter = screen.getByRole('separator', { name: 'Resize panel' });
        act(() => splitter.focus());
        return { onPanelOpenChange, splitter };
    };

    it('puts the width back while a resize key is held, and leaves the Panel open', async () => {
        const user = userEvent.setup();
        const { onPanelOpenChange, splitter } = await draw();
        await user.keyboard('{Shift>}{ArrowLeft>2}{/Shift}');
        expect(splitter).toHaveAttribute('aria-valuenow', '528');
        await user.keyboard('{Escape}');
        expect(splitter).toHaveAttribute('aria-valuenow', '400');
        expect(splitter).toHaveFocus();
        expect(onPanelOpenChange).not.toHaveBeenCalled();
        await user.keyboard('{/ArrowLeft}{Escape}');
        expect(onPanelOpenChange).toHaveBeenCalledWith(false);
    });

    it('keeps the new width and closes the Panel once the keys are up', async () => {
        const user = userEvent.setup();
        const { onPanelOpenChange, splitter } = await draw();
        await user.keyboard('{Home}');
        await user.keyboard('{Escape}');
        expect(splitter).toHaveAttribute('aria-valuenow', '320');
        expect(onPanelOpenChange).toHaveBeenCalledWith(false);
    });

    it('does not close the Panel when the Escape that canceled a resize is held', async () => {
        const user = userEvent.setup();
        const { onPanelOpenChange, splitter } = await draw();
        await user.keyboard('{ArrowLeft>}{Escape>3}');
        expect(splitter).toHaveAttribute('aria-valuenow', '400');
        expect(onPanelOpenChange).not.toHaveBeenCalled();
    });
});

describe('Frame Sidebar shortcut', () => {
    afterEach(() => setPlatform());

    const press = (init) => fireEvent.keyDown(document.body, { key: '[', ...init });
    const isDocked = () => Boolean(document.querySelector('.plus-frame--sidebar-docked'));

    it.each(['apple', 'other'])('takes Ctrl+[ and Cmd+[ on %s, once per press, and not with Alt', (platform) => {
        setPlatform(platform);
        withWindowWidth(1440, () => render(<Frame sidebar={<div>Nav</div>}><div>Page content</div></Frame>));
        expect(isDocked()).toBe(true);
        press({ ctrlKey: true });
        expect(isDocked()).toBe(false);
        press({ ctrlKey: true, repeat: true });
        expect(isDocked()).toBe(false);
        press({ metaKey: true });
        expect(isDocked()).toBe(true);
        press({ ctrlKey: true, altKey: true });
        press({});
        expect(isDocked()).toBe(true);
    });
});

describe('Frame agent layer', () => {
    let previousWidth;
    beforeEach(() => {
        previousWidth = window.innerWidth;
        setWidth(1440);
    });
    afterEach(() => setWidth(previousWidth));

    const find = (agent) => agent.snapshot().find((item) => item.component === 'frame');
    const act1 = (agent, action, args) => act(async () => {
        await agent.act({ steps: [{ ref: find(agent).ref, action, args }] });
    });
    const draw = (withPanel = true) => render(
        <Frame
            panelStorageKey={null}
            sidebar={<div>Nav</div>}
            panel={withPanel ? <div>Details</div> : undefined}
            panelLabel="Details"
        >
            <div>Page</div>
        </Frame>,
    );

    it('reports its state', () => {
        draw();
        const entry = find(createAgent());
        expect(entry).toBeDefined();
        expect(entry.sidebar).toBe('docked');
        expect(entry.panel).toBe('closed');
        expect(entry.panelWidth).toBe(FRAME_LAYOUT.panelDefault);
    });

    it('opens the Panel with setPanelOpen(true)', async () => {
        draw();
        const agent = createAgent();
        await act1(agent, 'setPanelOpen', [true]);
        await screen.findByRole('complementary', { name: 'Details' });
        expect(find(agent).panel).toBe('overlay');
    });

    it('closes a docked Sidebar with setSidebarOpen(false), and ignores a non-boolean', async () => {
        draw();
        const agent = createAgent();
        await act1(agent, 'setSidebarOpen', ['no']);
        expect(find(agent).sidebar).toBe('docked');
        await act1(agent, 'setSidebarOpen', [false]);
        await waitFor(() => expect(find(agent).sidebar).toBe('collapsed'));
    });

    it('gives panel null without a Panel', () => {
        draw(false);
        const entry = find(createAgent());
        expect(entry.panel).toBeNull();
        expect(entry.panelWidth).toBeNull();
    });
});
