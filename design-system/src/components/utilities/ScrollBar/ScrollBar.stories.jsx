import React from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { expectWholeRing } from '@/storybook-docs/lib/focus-ring.js';
import { expectNoStateChange, expectNotAControl } from '@/storybook-docs/lib/label-states.js';
import { ScrollBar } from '@/components';
import { DemoLabel } from '@/storybook-docs/lib/docs-demo-parts';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Utilities/Scrollbar',
    component: ScrollBar,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'ScrollBar wraps scrollable content and turns on its scrolling. The scrollbar is the one every scrolling box has: the system’s own, shown while the region is pointed at, tabbed to or scrolled. Supports vertical (default, with maxHeight) and horizontal orientations.'
            }
        }
    },
    argTypes: groupArgTypes(ScrollBar, {
        children: { table: { disable: true } },
        onClick: {
            storyOnly: true,
            table: { disable: true },
        },
        style: { table: { disable: true } },
        // DESIGN
        maxHeight: {
            control: 'text',
            description: 'Maximum height before vertical scrolling begins (e.g., "240px")',
            table: { category: 'Design' }
        },
        horizontal: {
            control: 'boolean',
            description: 'Scroll horizontally instead of vertically',
            table: { category: 'Design' }
        },

        // DEVELOPMENT
        id: {
            control: false,
            table: { disable: true, category: 'Development' }
        },
        className: {
            control: false,
            table: { disable: true, category: 'Development' }
        }
    })
};

const demoBox = {
    border: 'var(--border-width-default) solid var(--ds-border)',
    borderRadius: 'var(--radius-lg)',
    padding: 'var(--pad-x-lg)'
};

const sessionRows = [
    'Maya K. — Two-step equations (Lincoln Middle)',
    'Jordan T. — Linear graphs (North High)',
    'Elena R. — Fraction operations (Roosevelt K-8)',
    'Marcus B. — Reading comprehension (Lincoln Middle)',
    'Priya S. — Ratios and rates (Oak Creek Elementary)',
    'Noah W. — Paragraph structure (Westview Academy)',
    'Sofia L. — Slope-intercept form (North High)',
    'Liam D. — Main idea summary (Roosevelt K-8)',
    'Chloe M. — Proportional reasoning (Lincoln Middle)',
    'Ethan H. — Vocabulary in context (Oak Creek Elementary)',
    'Zoe P. — Systems of equations (North High)',
    'Ava C. — Informational text (Westview Academy)',
    'Leo G. — Order of operations (Roosevelt K-8)',
    'Nora F. — Evidence-based claims (Lincoln Middle)',
    'Owen K. — Function tables (North High)',
    'Hannah V. — Inference practice (Westview Academy)',
    'Lucas M. — Decimal division (Roosevelt K-8)',
    'Grace T. — Point of view (Oak Creek Elementary)',
    'Caleb R. — Angle pairs (Lincoln Middle)',
    'Ruby S. — Argument writing (North High)',
];

const lessonCards = [
    'Warm-up check',
    'Two-step equations',
    'Graphing lines',
    'Slope practice',
    'Function tables',
    'Word problems',
    'Ratios and rates',
    'Fraction review',
    'Reading fluency',
    'Main idea claims',
    'Exit ticket',
    'Session reflection',
];

function TallContent({ count = 12 }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
            {sessionRows.slice(0, count).map((row, i) => (
                <p key={i} className="body-sm" style={{ margin: 0 }}>
                    {row}
                </p>
            ))}
        </div>
    );
}

function WideContent({ count = 12 }) {
    return (
        <div style={{ display: 'flex', gap: 'var(--inline-lg)', width: 'max-content' }}>
            {lessonCards.slice(0, count).map((title, i) => (
                <div
                    key={i}
                    style={{
                        ...demoBox,
                        minWidth: '160px' /* demo frame */,
                        backgroundColor: 'var(--ds-surface-sunken)'
                    }}
                >
                    <p className="body-sm" style={{ margin: 0 }}>{title}</p>
                </div>
            ))}
        </div>
    );
}

export const Overview = () => (
    <div style={{ width: '100%', maxWidth: '600px' /* token gap: 600px */ }}>
        <div style={demoBox}>
            <ScrollBar maxHeight={'200px' /* token gap: 200px */}>
                <TallContent />
            </ScrollBar>
        </div>
    </div>
);

export const Layout = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-3xl)', width: '100%', maxWidth: '600px' /* token gap: 600px */ }}>
        <section>
            <DemoLabel>VERTICAL (DEFAULT)</DemoLabel>
            <p className="body-sm" style={{ marginBottom: 'var(--stack-xl)' }}>
                Content scrolls vertically once it exceeds maxHeight.
            </p>
            <div style={demoBox}>
                <ScrollBar maxHeight="160px" /* demo frame */>
                    <TallContent />
                </ScrollBar>
            </div>
        </section>
        <section>
            <DemoLabel>HORIZONTAL</DemoLabel>
            <p className="body-sm" style={{ marginBottom: 'var(--stack-xl)' }}>
                Wide content scrolls sideways with the same scrollbar.
            </p>
            <div style={demoBox}>
                <ScrollBar horizontal>
                    <WideContent />
                </ScrollBar>
            </div>
        </section>
    </div>
);

export const Content = () => (
    <div style={{ width: '100%', maxWidth: '600px' /* token gap: 600px */ }}>
        <p className="body-sm" style={{ marginBottom: 'var(--stack-xl)' }}>
            A list panel with its scrollbar hidden until used.
        </p>
        <div style={{ ...demoBox, padding: 0 }}>
            <ScrollBar maxHeight={'220px' /* token gap: 220px */}>
                <div style={{ padding: 'var(--pad-x-lg)' }}>
                    <TallContent count={16} />
                </div>
            </ScrollBar>
        </div>
    </div>
);

/**
 * Interactive Playground
 * Customize scrollbar wrapper attributes in real-time.
 */
export const Interactive = {
    args: {
        maxHeight: '200px' /* token gap: 200px */,
        horizontal: false
    },
    render: (args) => (
        <div style={{ width: '100%', maxWidth: '600px' /* token gap: 600px */ }}>
            <div style={demoBox}>
                <ScrollBar {...args}>
                    {args.horizontal ? <WideContent /> : <TallContent />}
                </ScrollBar>
            </div>
        </div>
    )
};

/* ------------------------------------------------------------------- states */


const Subject = (props) => (
    <ScrollBar maxHeight="160px" /* demo frame */ aria-label="Session notes" {...props}>
        {sessionRows.map((row, i) => <p key={i}>{row}</p>)}
    </ScrollBar>
);
const root = (canvasElement) => canvasElement.querySelector('.plus-scrollbar');

/** Rest: scroll region. */
export const Rest = {
    render: () => <Subject />,
    play: async ({ canvasElement }) => {
        const el = root(canvasElement);
        await expect(getComputedStyle(el).overflowY).toBe('auto');
        await expect(el.scrollHeight).toBeGreaterThan(el.clientHeight);
    },
};

/** Hovered: a display component has no hover layer, so nothing moves. */
export const Hovered = {
    render: () => <Subject />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(root(canvasElement), ':hover', 'scroll region');
    },
};

/** Pressed: no pressed layer either. */
export const Pressed = {
    render: () => <Subject />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(root(canvasElement), ':active', 'scroll region');
    },
};

/** Focused: the region takes focus from Tab so the keyboard can scroll it, and shows the focus ring around it. */
export const Focused = {
    render: () => <Subject />,
    play: async ({ canvasElement }) => {
        await waitFor(() => expect(root(canvasElement).tabIndex).toBe(0));
        await userEvent.tab();
        await expectWholeRing(canvasElement, root(canvasElement), 'the region', { radius: 4 });
    },
};

/** Tab stop: only a region that scrolls and holds no control takes one. */
export const TabStop = {
    parameters: { docs: { disable: true } },
    render: () => (
        <>
            <Subject id="text" />
            <ScrollBar id="fits" aria-label="Short list"><p>{sessionRows[0]}</p></ScrollBar>
            <ScrollBar id="controls" maxHeight="160px" /* demo frame */ aria-label="Session links">
                {sessionRows.map((row, i) => <p key={i}><a href="#session">{row}</a></p>)}
            </ScrollBar>
        </>
    ),
    play: async ({ canvasElement }) => {
        const at = (id) => canvasElement.querySelector(`#${id}`);
        await waitFor(() => expect(at('text').tabIndex, 'text that scrolls').toBe(0));
        at('text').focus();
        await userEvent.tab();
        await expect(at('controls').querySelector('a'), 'Tab goes to the first link, past the region that fits').toHaveFocus();
    },
};

/** The scrollbar is the system's own: nothing at rest, shown while used, and always in a menu. */
export const HiddenUntilUsed = {
    render: () => (
        <div style={{ display: 'flex', gap: 'var(--inline-2xl)' }}>
            <ScrollBar aria-label="Session notes" maxHeight="96px" /* demo frame */>
                {Array.from({ length: 12 }, (_, i) => <p key={i}>{`Note ${i + 1}`}</p>)}
            </ScrollBar>
            <div data-testid="plain" role="group" aria-label="Plain box" tabIndex={0} style={{ overflowY: 'auto', maxHeight: '96px' /* demo frame */ }}>
                {Array.from({ length: 12 }, (_, i) => <p key={i}>{`Row ${i + 1}`}</p>)}
            </div>
            <div role="menu" aria-label="Choices" style={{ overflowY: 'auto', maxHeight: '96px' /* demo frame */ }}>
                {Array.from({ length: 12 }, (_, i) => <div role="menuitem" tabIndex={-1} key={i}>{`Choice ${i + 1}`}</div>)}
            </div>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const region = canvasElement.querySelector('.plus-scrollbar');
        const menu = canvasElement.querySelector('[role="menu"]');
        const barOf = (el) => getComputedStyle(el).scrollbarColor;
        const CLEAR = 'rgba(0, 0, 0, 0) rgba(0, 0, 0, 0)';
        await expect(barOf(region), 'at rest the bar is clear').toBe(CLEAR);
        await expect(barOf(menu), 'a menu shows its bar at rest').not.toBe(CLEAR);
        // The bar's size is the system's.
        await expect(getComputedStyle(region).scrollbarWidth).toBe('auto');

        region.scrollTop = 40;
        await waitFor(() => expect(barOf(region), 'scrolling shows it').not.toBe(CLEAR));
        await waitFor(() => expect(barOf(region), 'and a second later it is clear again').toBe(CLEAR), { timeout: 2500 });

        // Any box that scrolls, not only this part (ScrollArea marks its own).
        const plain = canvasElement.querySelector('[data-testid="plain"]');
        plain.scrollTop = 40;
        await waitFor(() => expect(plain).toHaveAttribute('data-scrolling'));
        await expect(barOf(plain), 'a plain box shows its bar when scrolled').not.toBe(CLEAR);

        await userEvent.tab();
        await expect(region).toHaveFocus();
        await expect(barOf(region), 'tabbing to it shows it').not.toBe(CLEAR);
    },
};
