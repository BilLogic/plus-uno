/**
 * `Tabs`, on ui-sdk's `Tabs`.
 *
 * ui-sdk owns the WAI-ARIA tabs pattern itself (roving tabindex, arrow-key
 * navigation, the `aria-controls`/`aria-labelledby` pairing) — these tests
 * cover this wrapper's own contract: the `value`/`defaultValue`/`onValueChange`
 * props, the appearance/alignment classes, the narrow forms, and that arbitrary props still reach the underlying tab.
 */
import { render, screen, fireEvent, within, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Tabs from './Tabs';
import Dialog from '@/components/messaging/Dialog';
import Frame from '../../containers/Frame/Frame';
import { PageWidthContext } from '@/lib/pageWidth';

const renderTabs = (props = {}) =>
    render(
        <Tabs defaultValue="one" {...props}>
            <Tabs.Tab value="one">One</Tabs.Tab>
            <Tabs.Tab value="two">Two</Tabs.Tab>
            <Tabs.Tab value="three">Three</Tabs.Tab>
        </Tabs>,
    );

describe('Tabs — roles', () => {
    it('renders a tablist whose items are tabs', () => {
        renderTabs();
        const tablist = screen.getByRole('tablist');
        expect(within(tablist).getAllByRole('tab')).toHaveLength(3);
    });

    it('names the tablist with aria-label and does not place it on the root', () => {
        const { container } = renderTabs({ 'aria-label': 'Sections' });
        expect(screen.getByRole('tablist', { name: 'Sections' })).toBeInTheDocument();
        expect(container.firstChild).not.toHaveAttribute('aria-label');
    });

    it('names the tablist with aria-labelledby and does not place it on the root', () => {
        const { container } = render(
            <div>
                <h2 id="tabs-heading">Sections</h2>
                <Tabs defaultValue="one" aria-labelledby="tabs-heading">
                    <Tabs.Tab value="one">One</Tabs.Tab>
                    <Tabs.Tab value="two">Two</Tabs.Tab>
                </Tabs>
            </div>,
        );
        expect(screen.getByRole('tablist', { name: 'Sections' })).toBeInTheDocument();
        expect(container.querySelector('.plus-tabs')).not.toHaveAttribute('aria-labelledby');
    });

    it('marks exactly the active tab aria-selected', () => {
        renderTabs();
        const [one, two, three] = screen.getAllByRole('tab');
        expect(one).toHaveAttribute('aria-selected', 'true');
        expect(two).toHaveAttribute('aria-selected', 'false');
        expect(three).toHaveAttribute('aria-selected', 'false');
    });

    it('renders buttons, not anchors', () => {
        const { container } = renderTabs();
        expect(container.querySelectorAll('button[role="tab"]')).toHaveLength(3);
        expect(container.querySelector('a')).not.toBeInTheDocument();
    });

    it('marks a disabled tab disabled', () => {
        render(
            <Tabs defaultValue="one">
                <Tabs.Tab value="one">One</Tabs.Tab>
                <Tabs.Tab value="two" disabled>
                    Two
                </Tabs.Tab>
            </Tabs>,
        );
        expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-disabled', 'true');
    });
});

describe('Tabs — panels', () => {
    const withPanels = (props = {}) =>
        render(
            <Tabs defaultValue="one" {...props}>
                <Tabs.Tab value="one">One</Tabs.Tab>
                <Tabs.Tab value="two">Two</Tabs.Tab>
                <Tabs.Panel value="one">First panel</Tabs.Panel>
                <Tabs.Panel value="two">Second panel</Tabs.Panel>
            </Tabs>,
        );

    it('points each tab at its panel, and the panel back at its tab', () => {
        withPanels();
        const [one] = screen.getAllByRole('tab');
        const panel = screen.getByRole('tabpanel');
        expect(one.getAttribute('aria-controls')).toBe(panel.getAttribute('id'));
        expect(panel.getAttribute('aria-labelledby')).toBe(one.getAttribute('id'));
    });

    it('shows the active panel and hides the inactive one', () => {
        withPanels();
        expect(screen.getByText('First panel')).toBeInTheDocument();
        expect(screen.queryByText('Second panel')).not.toBeInTheDocument();
    });

    it('switches the panel when a tab is clicked', () => {
        withPanels();
        fireEvent.click(screen.getByRole('tab', { name: 'Two' }));
        expect(screen.getByText('Second panel')).toBeInTheDocument();
        expect(screen.queryByText('First panel')).not.toBeInTheDocument();
    });

    it('puts the panel in the tab sequence only when it holds nothing focusable', () => {
        const { unmount } = withPanels();
        expect(screen.getByRole('tabpanel')).toHaveAttribute('tabindex', '0');
        unmount();
        render(
            <Tabs defaultValue="one">
                <Tabs.Tab value="one">First</Tabs.Tab>
                <Tabs.Panel value="one"><button type="button">Save</button></Tabs.Panel>
            </Tabs>,
        );
        expect(screen.getByRole('tabpanel')).not.toHaveAttribute('tabindex');
    });

    it('supports numeric keys, and keeps the last value when value becomes undefined', () => {
        const onValueChange = vi.fn();
        const { rerender } = render(
            <Tabs value={1} onValueChange={onValueChange}>
                <Tabs.Tab value={1}>First</Tabs.Tab>
                <Tabs.Tab value={2}>Second</Tabs.Tab>
                <Tabs.Panel value={1}>Panel 1</Tabs.Panel>
                <Tabs.Panel value={2}>Panel 2</Tabs.Panel>
            </Tabs>,
        );
        fireEvent.click(screen.getByRole('tab', { name: 'Second' }));
        expect(onValueChange).toHaveBeenCalledWith(2, expect.anything());

        rerender(
            <Tabs value={2} onValueChange={onValueChange}>
                <Tabs.Tab value={1}>First</Tabs.Tab>
                <Tabs.Tab value={2}>Second</Tabs.Tab>
                <Tabs.Panel value={1}>Panel 1</Tabs.Panel>
                <Tabs.Panel value={2}>Panel 2</Tabs.Panel>
            </Tabs>,
        );
        expect(screen.getByText('Panel 2')).toBeInTheDocument();

        // Passing value={undefined} after a controlled value leaves the last one in place.
        rerender(
            <Tabs value={undefined} onValueChange={onValueChange}>
                <Tabs.Tab value={1}>First</Tabs.Tab>
                <Tabs.Tab value={2}>Second</Tabs.Tab>
                <Tabs.Panel value={1}>Panel 1</Tabs.Panel>
                <Tabs.Panel value={2}>Panel 2</Tabs.Panel>
            </Tabs>,
        );
        expect(screen.getByText('Panel 2')).toBeInTheDocument();
    });
});

describe('Tabs — keyboard', () => {
    // `activateOnFocus` moves selection via an internal effect, one tick after
    // the keydown handler moves roving focus — hence the `waitFor`s below.
    it('moves selection and focus together on ArrowRight', async () => {
        renderTabs();
        const tabs = screen.getAllByRole('tab');
        tabs[0].focus();
        fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
        await waitFor(() => expect(tabs[1]).toHaveAttribute('aria-selected', 'true'));
        expect(tabs[1]).toHaveFocus();
    });

    it('wraps from the last tab to the first', async () => {
        renderTabs({ defaultValue: 'three' });
        const tabs = screen.getAllByRole('tab');
        tabs[2].focus();
        fireEvent.keyDown(tabs[2], { key: 'ArrowRight' });
        await waitFor(() => expect(tabs[0]).toHaveAttribute('aria-selected', 'true'));
    });

    it('reaches a disabled tab with the arrow keys but does not select it', async () => {
        // ui-sdk's own choice, unlike the old hand-rolled strip (which walked
        // past a disabled tab entirely): a disabled tab stays in the arrow-key
        // path so its existence is discoverable, but `activateOnFocus` never
        // selects it.
        render(
            <Tabs defaultValue="one">
                <Tabs.Tab value="one">One</Tabs.Tab>
                <Tabs.Tab value="two" disabled>
                    Two
                </Tabs.Tab>
                <Tabs.Tab value="three">Three</Tabs.Tab>
            </Tabs>,
        );
        const tabs = screen.getAllByRole('tab');
        tabs[0].focus();
        fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
        await waitFor(() => expect(tabs[1]).toHaveFocus());
        expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
        expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    });
});

describe('Tabs — selection', () => {
    it('calls onValueChange with the value when a tab is clicked', () => {
        const onValueChange = vi.fn();
        renderTabs({ onValueChange });
        fireEvent.click(screen.getByRole('tab', { name: 'Three' }));
        expect(onValueChange).toHaveBeenCalledWith('three', expect.anything());
    });

    it('follows value when the caller controls it, and does not self-select', () => {
        const onValueChange = vi.fn();
        const { rerender } = render(
            <Tabs value="one" onValueChange={onValueChange}>
                <Tabs.Tab value="one">One</Tabs.Tab>
                <Tabs.Tab value="two">Two</Tabs.Tab>
            </Tabs>,
        );
        fireEvent.click(screen.getByRole('tab', { name: 'Two' }));
        expect(screen.getAllByRole('tab')[0]).toHaveAttribute('aria-selected', 'true');
        expect(onValueChange).toHaveBeenCalledWith('two', expect.anything());

        rerender(
            <Tabs value="two" onValueChange={onValueChange}>
                <Tabs.Tab value="one">One</Tabs.Tab>
                <Tabs.Tab value="two">Two</Tabs.Tab>
            </Tabs>,
        );
        expect(screen.getAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true');
    });
});

describe('Tabs — appearance', () => {
    it('applies the appearance class to the root', () => {
        const { container } = renderTabs({ appearance: 'pill' });
        expect(container.firstChild).toHaveClass('plus-tabs--appearance-pill');
    });

    it('has one size: no spacing or size prop', () => {
        const { container } = renderTabs();
        expect(container.firstChild).toHaveClass('plus-tabs--appearance-default');
        expect(container.firstChild.className).not.toMatch(/plus-tabs--spacing/);
        expect(Tabs.propTypes.size).toBeUndefined();
        expect(Tabs.propTypes.spacing).toBeUndefined();
    });

    it('applies the alignment class to the tablist', () => {
        renderTabs({ alignment: 'center' });
        expect(screen.getByRole('tablist')).toHaveClass('plus-tabs-list--center');
    });

    it('passes arbitrary props through to the underlying tab', () => {
        render(
            <Tabs defaultValue="one">
                <Tabs.Tab value="one" data-testid="custom-tab">
                    One
                </Tabs.Tab>
            </Tabs>,
        );
        expect(screen.getByTestId('custom-tab')).toBeInTheDocument();
    });
});

describe('Tabs — overflow collapse', () => {
    // jsdom has no layout: each hidden tab copy is 100px, More 60px, the row 380px.
    // Three tabs and More fit (360), a fourth does not, so three tabs show and two fold.
    let restore;
    let containerWidth = 380;
    const resizeCallbacks = new Set();
    const triggerResize = async () => {
        await act(async () => {
            for (const cb of resizeCallbacks) cb([]);
            await new Promise((resolve) => requestAnimationFrame(resolve));
        });
    };
    beforeEach(() => {
        containerWidth = 380;
        resizeCallbacks.clear();
        const rect = Element.prototype.getBoundingClientRect;
        const client = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth');
        Element.prototype.getBoundingClientRect = function width() {
            const w = this.hasAttribute('data-tab-ghost') ? 100 : this.hasAttribute('data-tab-more-ghost') ? 60 : 0;
            return { width: w, height: 0, top: 0, left: 0, right: w, bottom: 0, x: 0, y: 0, toJSON() {} };
        };
        Object.defineProperty(Element.prototype, 'clientWidth', {
            configurable: true,
            get() { return this.classList?.contains('plus-tabs') ? containerWidth : 0; },
        });
        const origResizeObserver = globalThis.ResizeObserver;
        globalThis.ResizeObserver = class MockResizeObserver {
            constructor(callback) {
                this.callback = callback;
                resizeCallbacks.add(callback);
            }
            observe() {}
            unobserve() {}
            disconnect() {
                resizeCallbacks.delete(this.callback);
            }
        };
        restore = () => {
            Element.prototype.getBoundingClientRect = rect;
            if (client) Object.defineProperty(Element.prototype, 'clientWidth', client);
            else delete Element.prototype.clientWidth;
            globalThis.ResizeObserver = origResizeObserver;
        };
    });
    afterEach(() => restore());

    const renderFolded = (props = {}) => render(
        <Tabs defaultValue="a" {...props}>
            {['a', 'b', 'c', 'd', 'e'].map((k) => <Tabs.Tab key={k} value={k}>{`Tab ${k}`}</Tabs.Tab>)}
            <Tabs.Panel value="e">Panel e</Tabs.Panel>
        </Tabs>,
    );

    it('shows the tabs that fit and names the hidden count on More', () => {
        renderFolded();
        const tabs = screen.getAllByRole('tab');
        expect(tabs.map((t) => t.textContent)).toEqual(['Tab a', 'Tab b', 'Tab c', expect.stringContaining('More')]);
        expect(screen.getByRole('tab', { name: 'More, 2 more tabs' })).toBeInTheDocument();
    });

    it('lists every hidden tab by name and selects one from the menu', async () => {
        const onValueChange = vi.fn();
        const user = userEvent.setup();
        renderFolded({ onValueChange });
        await user.click(screen.getByRole('tab', { name: /^More/ }));
        const rows = await screen.findAllByRole('menuitemradio');
        expect(rows.map((r) => r.textContent)).toEqual(['Tab d', 'Tab e']);
        await user.click(rows[1]);
        expect(onValueChange).toHaveBeenCalledWith('e', undefined);
        await waitFor(() => expect(screen.queryAllByRole('menu')).toHaveLength(0));
        expect(screen.getByRole('tab', { name: /^More/ })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByText('Panel e')).toBeInTheDocument();
    });

    it('does not jump out of the open More menu when pressing End', async () => {
        const user = userEvent.setup();
        renderFolded();
        await user.click(screen.getByRole('tab', { name: /^More/ }));
        const rows = await screen.findAllByRole('menuitemradio');
        rows[0].focus();
        await user.keyboard('{End}');
        expect(screen.getByRole('tab', { name: /^More/ })).not.toHaveFocus();
        expect(rows[rows.length - 1]).toHaveFocus();
    });

    it('does not reopen the More menu after a resize that folded and unfolded More', async () => {
        const user = userEvent.setup();
        renderFolded();
        await user.click(screen.getByRole('tab', { name: /^More/ }));
        expect(screen.getByRole('menu')).toBeInTheDocument();

        containerWidth = 600;
        await triggerResize();
        expect(screen.queryByRole('tab', { name: /^More/ })).toBeNull();
        expect(screen.queryByRole('menu')).toBeNull();

        containerWidth = 380;
        await triggerResize();
        expect(screen.getByRole('tab', { name: /^More/ })).toBeInTheDocument();
        expect(screen.queryByRole('menu')).toBeNull();
    });

    it('moves focus to More when the focused tab folds away', async () => {
        containerWidth = 600;
        renderFolded();
        expect(screen.queryByRole('tab', { name: /^More/ })).toBeNull();
        const tabD = screen.getByRole('tab', { name: 'Tab d' });
        tabD.focus();
        expect(tabD).toHaveFocus();

        containerWidth = 380;
        await triggerResize();
        expect(screen.queryByRole('tab', { name: 'Tab d' })).toBeNull();
        expect(screen.getByRole('tab', { name: /^More/ })).toHaveFocus();
    });

    it('does not move focus to More when focus was moved to blank page before resize', async () => {
        const user = userEvent.setup();
        containerWidth = 600;
        renderFolded();
        expect(screen.queryByRole('tab', { name: /^More/ })).toBeNull();
        const tabD = screen.getByRole('tab', { name: 'Tab d' });
        await user.click(tabD);
        expect(tabD).toHaveFocus();

        await user.click(document.body);
        expect(document.activeElement).toBe(document.body);

        containerWidth = 380;
        await triggerResize();
        expect(screen.queryByRole('tab', { name: 'Tab d' })).toBeNull();
        expect(screen.getByRole('tab', { name: /^More/ })).not.toHaveFocus();
    });

    it('moves focus to the unfolded tab when More unfolds away', async () => {
        containerWidth = 380;
        renderFolded();
        const more = screen.getByRole('tab', { name: /^More/ });
        more.focus();
        expect(more).toHaveFocus();

        containerWidth = 600;
        await triggerResize();
        expect(screen.queryByRole('tab', { name: /^More/ })).toBeNull();
        expect(screen.getByRole('tab', { name: 'Tab d' })).toHaveFocus();
    });

    it('moves focus to the unfolded tab when More unfolds with focus inside its menu', async () => {
        const user = userEvent.setup();
        containerWidth = 380;
        renderFolded();
        const more = screen.getByRole('tab', { name: /^More/ });
        await user.click(more);
        const rows = await screen.findAllByRole('menuitemradio');
        rows[0].focus();
        expect(rows[0]).toHaveFocus();

        containerWidth = 600;
        await triggerResize();
        expect(screen.queryByRole('tab', { name: /^More/ })).toBeNull();
        expect(screen.getByRole('tab', { name: 'Tab d' })).toHaveFocus();
    });

    it('does not open the view menu when a pill strip with More open narrows', async () => {
        const user = userEvent.setup();
        const { rerender } = render(
            <PageWidthContext.Provider value={{ narrow: false }}>
                <Tabs defaultValue="a" appearance="pill">
                    {['a', 'b', 'c', 'd', 'e'].map((k) => <Tabs.Tab key={k} value={k}>{`Tab ${k}`}</Tabs.Tab>)}
                </Tabs>
            </PageWidthContext.Provider>,
        );
        const more = screen.getByRole('tab', { name: /^More/ });
        await user.click(more);
        expect(screen.getByRole('menu')).toBeInTheDocument();

        rerender(
            <PageWidthContext.Provider value={{ narrow: true }}>
                <Tabs defaultValue="a" appearance="pill">
                    {['a', 'b', 'c', 'd', 'e'].map((k) => <Tabs.Tab key={k} value={k}>{`Tab ${k}`}</Tabs.Tab>)}
                </Tabs>
            </PageWidthContext.Provider>,
        );
        expect(screen.getByRole('button', { name: 'Tab a' })).toBeInTheDocument();
        expect(screen.queryByRole('menu')).toBeNull();
    });

    it('does not reopen More when an underline strip with More open narrows and widens', async () => {
        const user = userEvent.setup();
        const { rerender } = render(
            <PageWidthContext.Provider value={{ narrow: false }}>
                <Tabs defaultValue="a" appearance="default">
                    {['a', 'b', 'c', 'd', 'e'].map((k) => <Tabs.Tab key={k} value={k}>{`Tab ${k}`}</Tabs.Tab>)}
                </Tabs>
            </PageWidthContext.Provider>,
        );
        const more = screen.getByRole('tab', { name: /^More/ });
        await user.click(more);
        expect(screen.getByRole('menu')).toBeInTheDocument();

        rerender(
            <PageWidthContext.Provider value={{ narrow: true }}>
                <Tabs defaultValue="a" appearance="default">
                    {['a', 'b', 'c', 'd', 'e'].map((k) => <Tabs.Tab key={k} value={k}>{`Tab ${k}`}</Tabs.Tab>)}
                </Tabs>
            </PageWidthContext.Provider>,
        );
        expect(screen.queryByRole('menu')).toBeNull();

        rerender(
            <PageWidthContext.Provider value={{ narrow: false }}>
                <Tabs defaultValue="a" appearance="default">
                    {['a', 'b', 'c', 'd', 'e'].map((k) => <Tabs.Tab key={k} value={k}>{`Tab ${k}`}</Tabs.Tab>)}
                </Tabs>
            </PageWidthContext.Provider>,
        );
        expect(screen.getByRole('tab', { name: /^More/ })).toBeInTheDocument();
        expect(screen.queryByRole('menu')).toBeNull();
    });

    it('moves focus to the view menu button when a pill strip narrows with a tab focused', async () => {
        const { rerender } = render(
            <PageWidthContext.Provider value={{ narrow: false }}>
                <Tabs defaultValue="a" appearance="pill">
                    {['a', 'b', 'c', 'd', 'e'].map((k) => <Tabs.Tab key={k} value={k}>{`Tab ${k}`}</Tabs.Tab>)}
                </Tabs>
            </PageWidthContext.Provider>,
        );
        const tabA = screen.getByRole('tab', { name: 'Tab a' });
        tabA.focus();
        expect(tabA).toHaveFocus();

        rerender(
            <PageWidthContext.Provider value={{ narrow: true }}>
                <Tabs defaultValue="a" appearance="pill">
                    {['a', 'b', 'c', 'd', 'e'].map((k) => <Tabs.Tab key={k} value={k}>{`Tab ${k}`}</Tabs.Tab>)}
                </Tabs>
            </PageWidthContext.Provider>,
        );

        const trigger = screen.getByRole('button', { name: 'Tab a' });
        expect(trigger).toHaveFocus();
    });

    it('moves focus to the next tab when the focused tab is removed', async () => {
        const { rerender } = render(
            <Tabs defaultValue="a">
                {['a', 'b', 'c'].map((k) => <Tabs.Tab key={k} value={k}>{`Tab ${k}`}</Tabs.Tab>)}
            </Tabs>,
        );
        const tabB = screen.getByRole('tab', { name: 'Tab b' });
        tabB.focus();
        expect(tabB).toHaveFocus();

        await act(async () => {
            rerender(
                <Tabs defaultValue="a">
                    {['a', 'c'].map((k) => <Tabs.Tab key={k} value={k}>{`Tab ${k}`}</Tabs.Tab>)}
                </Tabs>,
            );
        });

        expect(screen.getByRole('tab', { name: 'Tab c' })).toHaveFocus();
    });

    it('moves focus to the next tab when the focused tab is removed while More is rendered', async () => {
        containerWidth = 380;
        const { rerender } = render(
            <Tabs defaultValue="a">
                {['a', 'b', 'c', 'd', 'e'].map((k) => <Tabs.Tab key={k} value={k}>{`Tab ${k}`}</Tabs.Tab>)}
            </Tabs>,
        );
        expect(screen.getByRole('tab', { name: /^More/ })).toBeInTheDocument();
        const tabB = screen.getByRole('tab', { name: 'Tab b' });
        tabB.focus();
        expect(tabB).toHaveFocus();

        await act(async () => {
            rerender(
                <Tabs defaultValue="a">
                    {['a', 'c', 'd', 'e'].map((k) => <Tabs.Tab key={k} value={k}>{`Tab ${k}`}</Tabs.Tab>)}
                </Tabs>,
            );
        });

        expect(screen.getByRole('tab', { name: 'Tab c' })).toHaveFocus();
    });

    it('does not steal focus from a tab panel when an element inside the panel unmounts', async () => {
        const PanelContent = ({ showButton }) => (
            <div>
                {showButton && <button type="button">Inside panel</button>}
                <span>Panel text</span>
            </div>
        );
        const { rerender } = render(
            <Tabs defaultValue="a">
                <Tabs.Tab value="a">Tab a</Tabs.Tab>
                <Tabs.Tab value="b">Tab b</Tabs.Tab>
                <Tabs.Panel value="a">
                    <PanelContent showButton />
                </Tabs.Panel>
            </Tabs>,
        );
        const button = screen.getByRole('button', { name: 'Inside panel' });
        button.focus();
        expect(button).toHaveFocus();

        await act(async () => {
            rerender(
                <Tabs defaultValue="a">
                    <Tabs.Tab value="a">Tab a</Tabs.Tab>
                    <Tabs.Tab value="b">Tab b</Tabs.Tab>
                    <Tabs.Panel value="a">
                        <PanelContent showButton={false} />
                    </Tabs.Panel>
                </Tabs>,
            );
        });

        expect(screen.getByRole('tab', { name: 'Tab a' })).not.toHaveFocus();
    });

    it('lets an agent read the folded selection, choose a folded tab by key or label, and blocks disabled tabs', async () => {
        const agent = createAgent();
        const onValueChange = vi.fn();
        render(
            <Tabs defaultValue="a" aria-label="Sections" onValueChange={onValueChange}>
                <Tabs.Tab value="a">Tab a</Tabs.Tab>
                <Tabs.Tab value="b">Tab b</Tabs.Tab>
                <Tabs.Tab value="c">Tab c</Tabs.Tab>
                <Tabs.Tab value="d">Tab d</Tabs.Tab>
                <Tabs.Tab value="e">Tab e</Tabs.Tab>
                <Tabs.Tab value="f" disabled>Tab f</Tabs.Tab>
                <Tabs.Panel value="d">Panel d</Tabs.Panel>
                <Tabs.Panel value="e">Panel e</Tabs.Panel>
            </Tabs>,
        );

        const entry = agent.snapshot().find((c) => c.component === 'tabs');
        expect(entry).toBeDefined();
        expect(entry.label).toBe('Sections');

        await agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args: ['e'] }] });
        expect(onValueChange).toHaveBeenLastCalledWith('e', expect.anything());
        expect(agent.snapshot().find((c) => c.ref === entry.ref).value).toBe('e');
        expect(screen.getByRole('tab', { name: /^More/ })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByText('Panel e')).toBeInTheDocument();

        await agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args: ['Tab d'] }] });
        expect(onValueChange).toHaveBeenLastCalledWith('d', expect.anything());
        expect(screen.getByText('Panel d')).toBeInTheDocument();

        const beforeDisabled = agent.snapshot().find((c) => c.ref === entry.ref).value;
        const blocked = await agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args: ['f'] }] });
        expect(blocked.ok).toBe(false);
        expect(agent.snapshot().find((c) => c.ref === entry.ref).value).toBe(beforeDisabled);
    });

    it('moves from the last visible tab to More and back with the arrow keys', async () => {
        const user = userEvent.setup();
        renderFolded();
        const more = screen.getByRole('tab', { name: /^More/ });
        screen.getByRole('tab', { name: 'Tab c' }).focus();
        await user.keyboard('{ArrowRight}');
        expect(more).toHaveFocus();
        await user.keyboard('{ArrowLeft}');
        expect(screen.getByRole('tab', { name: 'Tab c' })).toHaveFocus();
    });

    it('keeps More out of the tab order until it holds the selection, and selects the tab an arrow key lands on from More', async () => {
        const user = userEvent.setup();
        renderFolded();
        const more = screen.getByRole('tab', { name: /^More/ });
        expect(more).toHaveAttribute('tabindex', '-1');
        more.focus();
        await user.keyboard('{ArrowLeft}');
        expect(screen.getByRole('tab', { name: 'Tab c' })).toHaveFocus();
        expect(screen.getByRole('tab', { name: 'Tab c' })).toHaveAttribute('aria-selected', 'true');
    });

    it('loops through More: the first tab steps back onto it, End and Home bracket the strip', async () => {
        const user = userEvent.setup();
        renderFolded();
        const more = screen.getByRole('tab', { name: /^More/ });
        screen.getByRole('tab', { name: 'Tab a' }).focus();
        await user.keyboard('{ArrowLeft}');
        expect(more).toHaveFocus();
        await user.keyboard('{Home}');
        expect(screen.getByRole('tab', { name: 'Tab a' })).toHaveFocus();
        await user.keyboard('{End}');
        expect(more).toHaveFocus();
    });

    it('wraps instead of folding when overflow is wrap or the strip is justified', () => {
        renderFolded({ overflow: 'wrap' });
        expect(screen.queryByRole('tab', { name: /^More/ })).toBeNull();
        expect(screen.getAllByRole('tab')).toHaveLength(5);
    });

    it('has no More when every tab fits', () => {
        render(
            <Tabs defaultValue="a">
                <Tabs.Tab value="a">A</Tabs.Tab>
                <Tabs.Tab value="b">B</Tabs.Tab>
            </Tabs>,
        );
        expect(screen.queryByRole('tab', { name: /^More/ })).toBeNull();
    });
});

describe('Tabs — narrow', () => {
    const VIEWS = ['Active', 'Inactive', 'All'];
    const renderViews = (props = {}) => render(
        <Tabs appearance="pill" defaultValue="Active" {...props}>
            {VIEWS.map((k) => <Tabs.Tab key={k} value={k}>{k}</Tabs.Tab>)}
            {VIEWS.map((k) => <Tabs.Panel key={k} value={k}>{`${k} list`}</Tabs.Panel>)}
        </Tabs>,
    );

    it('menu: shows only the selected pill, a menu button with a chevron', () => {
        renderViews({ overflow: 'menu' });
        expect(screen.queryByRole('tablist')).toBeNull();
        const trigger = screen.getByRole('button', { name: 'Active' });
        expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger.querySelector('.fa-angle-down')).not.toBeNull();
        expect(screen.getByText('Active list')).toBeInTheDocument();
    });

    it('menu: lists every view, the selected one checked, and picking one selects it', async () => {
        const onValueChange = vi.fn();
        const user = userEvent.setup();
        renderViews({ overflow: 'menu', onValueChange });
        await user.click(screen.getByRole('button', { name: 'Active' }));
        const rows = await screen.findAllByRole('menuitemradio');
        expect(rows.map((r) => r.textContent)).toEqual(VIEWS);
        expect(rows.map((r) => r.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false']);
        expect(rows[0].querySelector('.fa-check')).not.toBeNull();
        await user.click(rows[1]);
        expect(onValueChange).toHaveBeenCalledWith('Inactive', undefined);
        await waitFor(() => expect(screen.queryAllByRole('menu')).toHaveLength(0));
        expect(screen.getByRole('button', { name: 'Inactive' })).toBeInTheDocument();
        expect(screen.getByText('Inactive list')).toBeInTheDocument();
    });

    it('menu: opens from the keyboard on the checked row, and ArrowDown then Enter picks the next view', async () => {
        const onValueChange = vi.fn();
        const user = userEvent.setup();
        renderViews({ overflow: 'menu', onValueChange });
        screen.getByRole('button', { name: 'Active' }).focus();
        await user.keyboard('{Enter}');
        const rows = await screen.findAllByRole('menuitemradio');
        expect(rows).toHaveLength(3);
        await waitFor(() => expect(rows[0]).toHaveFocus());
        await user.keyboard('{ArrowDown}');
        expect(rows[1]).toHaveFocus();
        await user.keyboard('{Enter}');
        expect(onValueChange).toHaveBeenCalledWith('Inactive', undefined);
        await waitFor(() => expect(screen.queryAllByRole('menuitemradio')).toHaveLength(0));
        expect(screen.getByRole('button', { name: 'Inactive' })).toBeInTheDocument();
        expect(screen.getByText('Inactive list')).toBeInTheDocument();
    });

    it('menu: opens on the checked row when it is not the first, by keyboard and by mouse', async () => {
        const user = userEvent.setup();
        renderViews({ overflow: 'menu', defaultValue: 'Inactive' });
        const trigger = screen.getByRole('button', { name: 'Inactive' });
        const checked = () => screen.getByRole('menuitemradio', { name: 'Inactive' });
        trigger.focus();
        await user.keyboard('{Enter}');
        await waitFor(() => expect(checked()).toHaveFocus());
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('menuitemradio', { name: 'All' })).toHaveFocus();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        await user.click(trigger);
        await waitFor(() => expect(checked()).toHaveFocus());
    });

    it('menu: names the trigger from the strip label and labels the panel with it', () => {
        const { container } = renderViews({ overflow: 'menu', 'aria-label': 'Views' });
        const trigger = screen.getByRole('button', { name: 'Views: Active' });
        expect(container.firstChild).not.toHaveAttribute('aria-label');
        const panel = screen.getByText('Active list');
        expect(panel.getAttribute('aria-labelledby')).toBe(trigger.id);
        expect(document.getElementById(panel.getAttribute('aria-labelledby'))).toBe(trigger);
    });

    it('scroll: keeps every tab in one row with no More', () => {
        const { container } = renderViews({ appearance: 'default', overflow: 'scroll' });
        expect(container.firstChild).toHaveClass('plus-tabs--scroll');
        expect(screen.getAllByRole('tab')).toHaveLength(3);
        expect(screen.queryByRole('tab', { name: /^More/ })).toBeNull();
    });

    describe('auto (the default), read from the page width', () => {
        const onPage = (narrow, props) => render(
            <PageWidthContext.Provider value={narrow === undefined ? null : { narrow }}>
                <Tabs defaultValue="Active" {...props}>
                    {VIEWS.map((k) => <Tabs.Tab key={k} value={k}>{k}</Tabs.Tab>)}
                </Tabs>
            </PageWidthContext.Provider>,
        );

        it('on a narrow page, a pill strip becomes the view menu', () => {
            onPage(true, { appearance: 'pill' });
            expect(screen.queryByRole('tablist')).toBeNull();
            expect(screen.getByRole('button', { name: 'Active' })).toHaveAttribute('aria-haspopup', 'menu');
        });

        it('on a narrow page, an underline strip scrolls', () => {
            const { container } = onPage(true, {});
            expect(container.querySelector('.plus-tabs')).toHaveClass('plus-tabs--scroll');
            expect(screen.getAllByRole('tab')).toHaveLength(3);
        });

        it('on a wide page, and outside a Frame, it folds into More, as collapse does', () => {
            const { container, unmount } = onPage(false, { appearance: 'pill' });
            expect(screen.getByRole('tablist')).toBeInTheDocument();
            expect(container.querySelector('.plus-tabs')).toHaveClass('plus-tabs--collapse');
            unmount();
            const outside = onPage(undefined, { appearance: 'pill' });
            expect(screen.getByRole('tablist')).toBeInTheDocument();
            expect(outside.container.querySelector('.plus-tabs')).toHaveClass('plus-tabs--collapse');
        });

        it('does not narrow a justified strip, or one whose overflow is set', () => {
            const { unmount } = onPage(true, { appearance: 'pill', alignment: 'justified' });
            expect(screen.getByRole('tablist')).toBeInTheDocument();
            unmount();
            const { container } = onPage(true, { appearance: 'pill', overflow: 'collapse' });
            expect(screen.getByRole('tablist')).toBeInTheDocument();
            expect(container.querySelector('.plus-tabs')).toHaveClass('plus-tabs--collapse');
        });

        describe('inside a Frame', () => {
            let innerWidth;
            beforeEach(() => { innerWidth = window.innerWidth; });
            afterEach(() => { window.innerWidth = innerWidth; });
            // jsdom has no layout, so the Frame keeps the window width it starts from.
            const atWidth = (width, ui) => {
                window.innerWidth = width;
                return render(<Frame>{ui}</Frame>);
            };
            const dialogTabs = [
                { key: 'details', label: 'Details', content: <p>Details panel</p> },
                { key: 'students', label: 'Students', content: <p>Students panel</p> },
            ];

            it("a Dialog's tabs stay wide inside a wide Frame", () => {
                const { container } = atWidth(1280, <Dialog title="Session settings" tabs={dialogTabs} defaultActiveTab="details" />);
                const strip = container.querySelector('.plus-dialog-tabs');
                expect(strip).toHaveClass('plus-tabs--collapse');
                expect(strip).not.toHaveClass('plus-tabs--scroll');
                expect(screen.getByRole('tab', { name: 'Students' })).toBeInTheDocument();
            });

            it("a Dialog with its own header names its tabs, as it names itself, by `ariaLabel`", () => {
                atWidth(1280, <Dialog header={<p>Ana, Grade 7</p>} ariaLabel="Student" tabs={dialogTabs} defaultActiveTab="details" />);
                expect(screen.getByRole('tablist', { name: 'Student' })).toBeInTheDocument();
            });

            it('an agent lists the tabs of a view menu by a name of their own, and still picks a view by the menu\'s name', async () => {
                const agent = createAgent();
                atWidth(600, (
                    <Tabs appearance="pill" defaultValue="Active" aria-label="Views">
                        {VIEWS.map((k) => <Tabs.Tab key={k} value={k}>{k}</Tabs.Tab>)}
                    </Tabs>
                ));
                const entry = agent.snapshot().find((item) => item.component === 'tabs');
                expect(entry.label).toBe('Tabs');
                expect(entry.items.map((item) => item.label)).toEqual(VIEWS);
                expect(screen.queryByRole('tablist')).toBeNull();
                const pick = await agent.act({ steps: [{ ref: 'Views', action: 'press', args: [VIEWS.at(-1)] }] });
                expect(pick).toMatchObject({ ok: true });
                await waitFor(() => expect(screen.getByRole('button', { name: `Views: ${VIEWS.at(-1)}` })).toBeInTheDocument());
            });

            it('a pill strip becomes the view menu inside a Frame under 768', () => {
                atWidth(600, (
                    <Tabs appearance="pill" defaultValue="Active">
                        {VIEWS.map((k) => <Tabs.Tab key={k} value={k}>{k}</Tabs.Tab>)}
                    </Tabs>
                ));
                expect(screen.queryByRole('tablist')).toBeNull();
                expect(screen.getByRole('button', { name: 'Active' })).toHaveAttribute('aria-haspopup', 'menu');
            });
        });
    });
});
