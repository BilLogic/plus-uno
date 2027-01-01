import React, { useEffect, useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import { expectGroundUnder } from '@/storybook-docs/lib/label-states.js';
import { expectInk, expectInsetRing } from '@/storybook-docs/lib/navigation-states.js';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { inTestRunner, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { Button } from '@/components';
import { groupArgTypes } from '@/lib/propGroups.js';
import Pagination from './Pagination';
import { DemoLabel } from '@/storybook-docs/lib/docs-demo-parts';

export default {
    title: 'Components/Navigation/Pagination',
    component: Pagination,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'Pagination for moving through paginated content: Previous and Next around the current page, one page either side and both ends. Pages are buttons; the current one carries aria-current.'
            }
        }
    },
    argTypes: groupArgTypes(Pagination, {
        children: {
            storyOnly: true,
            table: { disable: true },
        },
        onClick: {
            storyOnly: true,
            table: { disable: true },
        },
        style: {
            storyOnly: true,
            table: { disable: true },
        },
        navigator: {
            control: 'select',
            options: ['icon', 'text'],
            description: 'Previous and Next as a caret (icon) or as their labels (text)',
            table: { category: 'Content' }
        },
        spacing: {
            control: 'select',
            options: ['default', 'compact'],
            description: 'Row height: default is 32, compact is 24',
            table: { category: 'Design' }
        },
        page: {
            control: 'number',
            description: 'The current page, from 1',
            table: { category: 'Behavior' }
        },
        defaultPage: {
            control: false,
            description: 'The page it starts on when `page` is not passed',
            table: { category: 'Behavior' }
        },
        pageCount: {
            control: 'number',
            description: 'How many pages there are',
            table: { category: 'Content' }
        },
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

const Template = (args) => {
    const [page, setPage] = useState(args.page);

    useEffect(() => {
        setPage(args.page);
    }, [args.page]);

    return <Pagination {...args} page={page} onPageChange={setPage} />;
};

const paginationCanvas = { display: 'flex', flexDirection: 'column', gap: 'var(--card-stack-md)', padding: 'var(--card-stack-md)', backgroundColor: 'var(--ds-surface)' };
const contentVariantCard = {
    padding: 'var(--pad-x-md)',
    border: 'var(--border-width-default) solid var(--ds-border)',
    borderRadius: 'var(--radius-lg)',
    background: 'var(--ds-surface-sunken)',
};

function PaginationContentDemos() {
    return (
        <>
            <section>
                <div style={contentVariantCard}>
                    <Pagination
                        page={5}
                        pageCount={10}
                        navigator="icon"
                        spacing="default"
                        label="Icon pagination example"
                        onPageChange={(p) => console.log('Page:', p)}
                    />
                </div>
            </section>
            <section style={{ marginTop: 'var(--card-stack-md)' }}>
                <div style={contentVariantCard}>
                    <Pagination
                        page={5}
                        pageCount={10}
                        navigator="text"
                        spacing="default"
                        previousLabel="Previous"
                        nextLabel="Next"
                        label="Text pagination example"
                        onPageChange={(p) => console.log('Page:', p)}
                    />
                </div>
            </section>
        </>
    );
}

function PaginationSpacingDemos() {
    return (
        <>
            <section>
                <DemoLabel>ICON NAVIGATOR SPACINGS</DemoLabel>
                <p className="body-default" style={{ marginBottom: 'var(--stack-lg)', color: 'var(--ds-text-subtle)' }}>
                    Default and compact icon pagination.
                </p>
                <div style={contentVariantCard}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--pad-x-lg)' }}>
                        <Pagination page={1} pageCount={10} navigator="icon" spacing="compact" label="Icon pagination, compact" onPageChange={(p) => console.log('Page:', p)} />
                        <Pagination page={1} pageCount={10} navigator="icon" spacing="default" label="Icon pagination, default spacing" onPageChange={(p) => console.log('Page:', p)} />
                    </div>
                </div>
            </section>
            <section>
                <DemoLabel>TEXT NAVIGATOR SPACINGS</DemoLabel>
                <p className="body-default" style={{ marginBottom: 'var(--stack-lg)', color: 'var(--ds-text-subtle)' }}>
                    Default and compact text pagination with Previous and Next labels.
                </p>
                <div style={contentVariantCard}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--pad-x-lg)' }}>
                        <Pagination page={1} pageCount={10} navigator="text" spacing="compact" previousLabel="Previous" nextLabel="Next" label="Text pagination, compact" onPageChange={(p) => console.log('Page:', p)} />
                        <Pagination page={1} pageCount={10} navigator="text" spacing="default" previousLabel="Previous" nextLabel="Next" label="Text pagination, default spacing" onPageChange={(p) => console.log('Page:', p)} />
                    </div>
                </div>
            </section>
        </>
    );
}

function PaginationInteractionStatesDemos() {
    return (
        <>
            <section>
                <DemoLabel>FIRST PAGE</DemoLabel>
                <p className="body-default" style={{ marginBottom: 'var(--stack-lg)', color: 'var(--ds-text-subtle)' }}>
                    Previous control is disabled at the first page.
                </p>
                <div style={contentVariantCard}>
                    <Pagination
                        page={1}
                        pageCount={10}
                        navigator="icon"
                        spacing="default"
                        label="First page pagination example"
                        onPageChange={(p) => console.log('Page:', p)}
                    />
                </div>
            </section>
            <section>
                <DemoLabel>LAST PAGE</DemoLabel>
                <p className="body-default" style={{ marginBottom: 'var(--stack-lg)', color: 'var(--ds-text-subtle)' }}>
                    Next control is disabled at the last page.
                </p>
                <div style={contentVariantCard}>
                    <Pagination
                        page={10}
                        pageCount={10}
                        navigator="icon"
                        spacing="default"
                        label="Last page pagination example"
                        onPageChange={(p) => console.log('Page:', p)}
                    />
                </div>
            </section>
            <section>
                <DemoLabel>MIDDLE PAGE</DemoLabel>
                <p className="body-default" style={{ marginBottom: 'var(--stack-lg)', color: 'var(--ds-text-subtle)' }}>
                    Both previous and next controls are enabled.
                </p>
                <div style={contentVariantCard}>
                    <Pagination
                        page={5}
                        pageCount={10}
                        navigator="icon"
                        spacing="default"
                        label="Middle page pagination example"
                        onPageChange={(p) => console.log('Page:', p)}
                    />
                </div>
            </section>
        </>
    );
}

export const Content = () => (
    <div style={paginationCanvas}>
        <PaginationContentDemos />
    </div>
);

export const Spacing = () => (
    <div style={paginationCanvas}>
        <PaginationSpacingDemos />
    </div>
);

export const InteractionStates = () => (
    <div style={paginationCanvas}>
        <PaginationInteractionStatesDemos />
    </div>
);

const paginationPlaygroundArgs = {
    page: 5,
    pageCount: 10,
    navigator: 'icon',
    spacing: 'default'
};

export const Overview = Template.bind({});
Overview.args = { ...paginationPlaygroundArgs };
Overview.parameters = {
    docs: {
        source: { language: 'jsx', code: webAppSourceSnippets.pagination }
    }
};

/**
 * Interactive - Full controls for testing all props
 */
export const Interactive = Template.bind({});
Interactive.args = { ...paginationPlaygroundArgs };
Interactive.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page6 = canvas.getByRole('button', { name: 'Page 6' });
    await userEvent.click(page6);
    await expect(page6).toHaveAttribute('aria-current', 'page');
};

/**
 * The accessibility contract: every part is a named button, the current page
 * says so, a disabled Navigator keeps its tab stop and does nothing, and the
 * ellipsis is hidden from assistive technology.
 */
export const Accessibility = () => (
    <div style={paginationCanvas}>
        <Pagination page={1} pageCount={12} label="Sessions pages" onPageChange={fn()} />
    </div>
);
Accessibility.args = {};
Accessibility.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole('navigation', { name: 'Sessions pages' });
    const current = within(nav).getByRole('button', { name: 'Page 1' });
    await expect(current).toHaveAttribute('aria-current', 'page');

    const previous = within(nav).getByRole('button', { name: 'Previous' });
    await expect(previous).toHaveAttribute('aria-disabled', 'true');
    await expect(nav.querySelector('.plus-pagination__gap').closest('li')).toHaveAttribute('aria-hidden', 'true');

    // Keyboard: Tab reaches the disabled Navigator, then Page 1; Enter moves on.
    await userEvent.tab();
    await expect(previous).toHaveFocus();
    await userEvent.tab();
    await expect(current).toHaveFocus();
    await userEvent.tab();
    const two = within(nav).getByRole('button', { name: 'Page 2' });
    await expect(two).toHaveFocus();
};

/* ------------------------------------------------------------------- states */

const onDisabledChange = fn();
const StatePages = () => <Pagination page={1} pageCount={8} label="State pages" onPageChange={onDisabledChange} />;
const pageOf = (canvasElement, name) => within(canvasElement).getByRole('button', { name });

/** Rest: pages in subtle ink on the surface; the current page is named by aria-current. */
export const Rest = {
    render: () => <StatePages />,
    play: async ({ canvasElement }) => {
        const two = pageOf(canvasElement, 'Page 2');
        await expectInk(canvasElement, two, undefined, '--ds-text-subtle', 'page');
        await expectGroundUnder(canvasElement, two, undefined, '--ds-surface', 'page');
        await expect(pageOf(canvasElement, 'Page 1')).toHaveAttribute('aria-current', 'page');
    },
};

/** Hovered: the subtle neutral hovered fill on a page and an enabled Navigator. */
export const Hovered = {
    render: () => <StatePages />,
    play: async ({ canvasElement }) => {
        await expectGroundUnder(canvasElement, pageOf(canvasElement, 'Page 2'), ':hover', '--ds-background-neutral-subtle-hovered', 'page');
        await expectGroundUnder(canvasElement, pageOf(canvasElement, 'Next'), ':hover', '--ds-background-neutral-subtle-hovered', 'Next');
    },
};

/** Pressed: the subtle neutral pressed fill. */
export const Pressed = {
    render: () => <StatePages />,
    play: async ({ canvasElement }) => {
        await expectGroundUnder(canvasElement, pageOf(canvasElement, 'Page 2'), ':active', '--ds-background-neutral-subtle-pressed', 'page');
        await expectGroundUnder(canvasElement, pageOf(canvasElement, 'Next'), ':active', '--ds-background-neutral-subtle-pressed', 'Next');
    },
};

/** Focused: the 2px ring inside the segment, so a neighbor never covers it. */
export const Focused = {
    render: () => <StatePages />,
    play: async ({ canvasElement }) => {
        await expectInsetRing(canvasElement, pageOf(canvasElement, 'Page 2'), 'page');
        await expectInsetRing(canvasElement, pageOf(canvasElement, 'Next'), 'Next');
    },
};

/** Current: the selected fill and ink, medium, and no hover step of its own. */
export const Current = {
    render: () => <StatePages />,
    play: async ({ canvasElement }) => {
        const one = pageOf(canvasElement, 'Page 1');
        await expectGroundUnder(canvasElement, one, undefined, '--ds-background-selected', 'current page');
        await expectInk(canvasElement, one, undefined, '--ds-text-selected', 'current page');
        await expect(getComputedStyle(one).fontWeight).toBe('500');
        await expectGroundUnder(canvasElement, one, ':hover', '--ds-background-selected', 'hovered current page');
    },
};

/** Disabled: Previous on the first page keeps its tab stop, takes the disabled ground and ink, and does nothing. */
export const Disabled = {
    render: () => <StatePages />,
    play: async ({ canvasElement }) => {
        const previous = pageOf(canvasElement, 'Previous');
        await expect(previous).toHaveAttribute('aria-disabled', 'true');
        await expectGroundUnder(canvasElement, previous, undefined, '--ds-background-disabled', 'Previous');
        await expectInk(canvasElement, previous, undefined, '--ds-text-disabled', 'Previous');
        await expect(getComputedStyle(previous).pointerEvents, 'a pointer never reaches it').toBe('none');
        previous.focus();
        onDisabledChange.mockClear();
        await userEvent.keyboard('{Enter}');
        await expect(onDisabledChange, 'a disabled Previous does nothing').not.toHaveBeenCalled();
    },
};

/** The pill's outer height is its spacing's height, border included: 32 default, 24 compact. */
export const OuterHeight = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', alignItems: 'flex-start' }}>
            <Pagination page={2} pageCount={8} label="Default pages" />
            <Pagination page={2} pageCount={8} spacing="compact" label="Compact pages" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const outer = (name) => within(canvasElement).getByRole('navigation', { name }).firstElementChild.getBoundingClientRect().height;
        await expect(outer('Default pages')).toBe(32);
        await expect(outer('Compact pages')).toBe(24);
    },
};

const StepThrough = () => {
    const [page, setPage] = useState(1);
    return <Pagination page={page} pageCount={120} label="Step pages" onPageChange={setPage} />;
};

/** Previous and Next hold their places from the first page to the last, so people can press either one repeatedly. */
export const StepsInPlace = {
    render: () => <StepThrough />,
    play: async ({ canvasElement }) => {
        const left = (name) => pageOf(canvasElement, name).getBoundingClientRect().left;
        const start = { previous: left('Previous'), next: left('Next') };
        for (const name of ['Next', 'Next', 'Next', 'Next', 'Page 6', 'Page 120', 'Page 117', 'Previous', 'Previous', 'Page 1']) {
            await userEvent.click(pageOf(canvasElement, name));
            await expect({ previous: left('Previous'), next: left('Next') }, `after ${name}`).toEqual(start);
        }
    },
};

/** Below 768 the row reads Previous, "Page 1 of 120" and Next. It fits a phone, and Next holds its place when the number gains a digit. */
export const PhoneWidth = {
    // The docs show this story in a phone-wide frame, where the docs' floating button would cover the row.
    parameters: { fullPage: true, browserFrame: 'none' },
    render: () => <StepThrough />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const canvas = within(canvasElement);
        const box = (name) => pageOf(canvasElement, name).getBoundingClientRect();
        for (const width of [320, 375, 767]) {
            await withTestViewport(width, 800, async () => {
                while (!pageOf(canvasElement, 'Previous').ariaDisabled) await userEvent.click(pageOf(canvasElement, 'Previous'));
                await expect(canvas.getAllByRole('button')).toHaveLength(2);
                await expect(document.documentElement.scrollWidth, `no sideways scroll at ${width}`).toBeLessThanOrEqual(width);
                const words = document.createRange();
                words.selectNodeContents(canvas.getByText('Page 1 of 120'));
                const middle = ({ top, bottom }) => (top + bottom) / 2;
                await expect(Math.abs(middle(words.getBoundingClientRect()) - middle(box('Next'))), 'the words sit in the middle of the row').toBeLessThanOrEqual(1);
                const start = { previous: box('Previous').left, next: box('Next').left };
                await expect(box('Next').right, `Next is on screen at ${width}`).toBeLessThanOrEqual(width);
                for (let page = 2; page <= 11; page += 1) {
                    await userEvent.click(pageOf(canvasElement, 'Next'));
                    await expect(canvas.getByText(`Page ${page} of 120`)).toBeVisible();
                    await expect({ previous: box('Previous').left, next: box('Next').left }, `page ${page} at ${width}`).toEqual(start);
                }
                await expectInsetRing(canvasElement, pageOf(canvasElement, 'Next'), 'Next');
            });
        }
        await withTestViewport(768, 1024, async () => {
            await expect(canvas.getByRole('button', { name: 'Page 11' }), 'the numbers are back at 768').toHaveAttribute('aria-current', 'page');
        });
    },
};

const FocusRecoveryDemo = () => {
    const [pageCount, setPageCount] = useState(10);
    const [page, setPage] = useState(10);
    return (
        <div>
            <Button onClick={() => { setPageCount(5); setPage(5); }}>
                Reduce pages
            </Button>
            <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
        </div>
    );
};

/** When the page someone is on goes, focus moves to what took its place. */
export const FocusRecovery = {
    render: () => <FocusRecoveryDemo />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const page10 = canvas.getByRole('button', { name: 'Page 10' });
        page10.focus();
        await expect(page10).toHaveFocus();
        const reduceButton = canvas.getByRole('button', { name: 'Reduce pages' });
        reduceButton.click();
        const page5 = await canvas.findByRole('button', { name: 'Page 5' });
        await expect(page5).toHaveFocus();
    },
};
