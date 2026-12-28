import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ComponentExample } from '@/storybook-docs/ds-docs-layout.jsx';
import { LiveAnatomy, TypeCard } from '@/storybook-docs/lib/docs-page-parts.jsx';
import Section from './Section';
import Tabs from '../../navigation/Tabs/Tabs';
import * as SectionModule from './Section';
import * as Cases from './SectionCases.jsx';
import { PageWidthContext } from '@/lib/pageWidth';

/** A Section on a narrow page: the Frame's page width, under 768. */
const onNarrowPage = (ui) => <PageWidthContext.Provider value={{ narrow: true }}>{ui}</PageWidthContext.Provider>;

vi.mock('@storybook/addon-docs/blocks', () => ({
    ArgTypes: () => null,
    Canvas: () => <div data-testid="docs-canvas" />,
    Controls: () => null,
    Source: () => null,
    Stories: () => null,
    Story: () => <div data-testid="docs-story" />,
    useOf: () => ({}),
}));

/**
 * The Section container follows the Figma Section: no fill and no pad of its
 * own, a `_Section header` of five types, a body laid out single, split or
 * as subsections, an optional footer, a toolbar, and a loading header. Sizes and colors are asserted in the browser,
 * in the `Components/Containers/Section` stories; this file holds structure.
 */
const section = (container) => container.querySelector('section');

describe('Section', () => {
    it('has no fill and no pad by default', () => {
        const { container } = render(<Section title="Sessions">Body</Section>);
        const cls = section(container).className;
        expect(cls).not.toMatch(/plus-container-section-pad-/);
        expect(cls).not.toMatch(/plus-container-section-bg-/);
    });

    describe('spacing', () => {
        it('puts the default step on the Section, and each other step on request', () => {
            const { container, rerender } = render(<Section title="Flag">Body</Section>);
            expect(section(container).className).toContain('plus-container-section-spacing-default');
            rerender(<Section title="Flag" spacing="compact">Body</Section>);
            expect(section(container).className).toContain('plus-container-section-spacing-compact');
            rerender(<Section title="Flag" spacing="spacious">Body</Section>);
            expect(section(container).className).toContain('plus-container-section-spacing-spacious');
        });

        it('takes no fill prop: a padded box with a fill is a Card', () => {
            const removed = { fill: 'subtle' };
            const { container } = render(<Section title="Flag" {...removed}>Body</Section>);
            expect(section(container).className).not.toMatch(/plus-container-section-fill-/);
        });
    });

    describe('header types', () => {
        it('draws the three-row header: views and format, then search, filters and count', () => {
            const { container } = render(
                <Section
                    title="Students"
                    views={<div data-testid="views" />}
                    format={<div data-testid="format" />}
                    search={<div data-testid="search" />}
                    filters={[{ key: 'status', label: 'Status', text: 'All' }]}
                >
                    Body
                </Section>,
            );
            const rows = container.querySelectorAll('.plus-section-row');
            expect(rows).toHaveLength(2);
            expect(within(rows[0]).getByTestId('views')).toBeInTheDocument();
            expect(within(rows[0]).getByTestId('format')).toBeInTheDocument();
            expect(within(rows[1]).getByTestId('search')).toBeInTheDocument();
            expect(within(rows[1]).getByRole('button', { name: /Status/ })).toBeInTheDocument();
        });

        it('`custom` swaps title and description for the header slot and keeps the title as a hidden name', () => {
            render(
                <Section title="This week" description="Not shown" header={<p>Week of October 20</p>}>
                    Body
                </Section>,
            );
            expect(screen.getByText('Week of October 20')).toBeInTheDocument();
            expect(screen.getByRole('heading', { name: 'This week' }).closest('.visually-hidden')).not.toBeNull();
            expect(screen.queryByText('Not shown')).toBeNull();
        });
    });

    describe('loading', () => {
        it('holds the header unseen and marks the section busy', () => {
            const { container } = render(
                <Section title="Sessions" description="This week" views={<button type="button">All</button>} isLoading>
                    Body
                </Section>,
            );
            expect(section(container)).toHaveAttribute('aria-busy', 'true');
            const shell = container.querySelector('.plus-container-section-loading__shell');
            expect(shell).toHaveAttribute('aria-hidden', 'true');
            expect(shell).toHaveAttribute('inert');
            // The one heading in the accessibility tree is the visually hidden one.
            expect(screen.getAllByRole('heading', { name: 'Sessions' })).toHaveLength(1);
            expect(screen.getByRole('heading', { name: 'Sessions' }).closest('.visually-hidden')).not.toBeNull();
            // The text stays in the unseen shell for layout; none of it is exposed.
            expect(screen.getByText('This week').closest('[aria-hidden="true"]')).toBe(shell);
            expect(screen.queryByRole('button', { name: 'All' })).toBeNull();
            expect(screen.getByText('Body')).toBeInTheDocument();
        });

        it('adds no loading header when there is nothing to hold', () => {
            const { container } = render(<Section isLoading>Body</Section>);
            expect(container.querySelector('.plus-container-section-loading')).toBeNull();
        });
    });

    describe('title is optional', () => {
        it('isTitleHidden keeps the heading and the name, drops the visible title and its gap', () => {
            const { container } = render(
                <Section title="Students" isTitleHidden named views={<div>Views</div>}>Body</Section>,
            );
            const heading = screen.getByRole('heading', { name: 'Students' });
            expect(heading.closest('.visually-hidden')).not.toBeNull();
            expect(screen.getByRole('region', { name: 'Students' })).toBe(section(container));
            expect(container.querySelector('.plus-container-section-title-row')).toBeNull();
            expect(screen.getByText('Views')).toBeInTheDocument();
        });

        it('with no rows the hidden heading adds no header block', () => {
            const { container } = render(<Section title="Students" isTitleHidden>Body</Section>);
            expect(container.querySelector('.plus-container-section-header')).toBeNull();
            expect(screen.getByRole('heading', { name: 'Students' })).toBeInTheDocument();
        });
    });

    describe('layout', () => {
        it('single by default: the content slot alone', () => {
            const { container } = render(<Section title="S">Body</Section>);
            expect(container.querySelector('.plus-container-section-content').className).toContain('plus-container-section-content--single');
        });

        it('split puts the side slot beside the content', () => {
            const { container } = render(
                <Section title="S" layout="split" side={<p>Tutor on call</p>}>
                    <p>Upcoming</p>
                </Section>,
            );
            const body = container.querySelector('.plus-container-section-content--split');
            expect(within(body.querySelector('.plus-container-section-main')).getByText('Upcoming')).toBeInTheDocument();
            expect(within(body.querySelector('.plus-container-section-side')).getByText('Tutor on call')).toBeInTheDocument();
        });

        it('subsections stack the nested sections as h3s under the h2', () => {
            const { container } = render(
                <Section title="Settings" layout="subsections">
                    <Section title="Profile">A</Section>
                    <Section title="Notifications">B</Section>
                </Section>,
            );
            expect(container.querySelector('.plus-container-section-content--subsections')).not.toBeNull();
            const tags = screen.getAllByRole('heading').map((h) => [h.tagName.toLowerCase(), h.textContent]);
            expect(tags).toEqual([['h2', 'Settings'], ['h3', 'Profile'], ['h3', 'Notifications']]);
        });

        it('renders the footer after the body', () => {
            const { container } = render(
                <Section title="S" footer={<a href="#all">View all</a>}>Body</Section>,
            );
            const parts = [...section(container).children].map((el) => el.className.split(' ')[0]);
            expect(parts).toEqual(['plus-container-section-header', 'plus-container-section-content', 'plus-container-section-footer']);
        });
    });
});

describe('Section named', () => {
    it('is a region named by its title only when asked', () => {
        const { unmount } = render(<Section title="Flag 1" named>Body</Section>);
        expect(screen.getByRole('region', { name: 'Flag 1' })).toBeInTheDocument();
        unmount();
        render(<Section title="Flag 1">Body</Section>);
        expect(screen.queryByRole('region')).toBeNull();
    });
});

describe('Container docs live examples', () => {
    it('TypeCard links both thumbnail and title without a duplicate tab stop, resolving to ComponentExample', () => {
        const { container } = render(
            <div>
                <TypeCard thumb={<div>Thumb</div>} title="List" to="#list">The view bar alone.</TypeCard>
                <TypeCard thumb={<div>Thumb</div>} title="View bar, one view" to="#view-bar-one-view">One pill.</TypeCard>
                <TypeCard thumb={<div>Thumb</div>} title="Frame" to="components-containers-frame">The shell.</TypeCard>
                <ComponentExample of={{}} title="List" description="The view bar alone." />
                <ComponentExample of={{}} title="View bar, one view" description="One pill." />
            </div>,
        );

        const listLink = screen.getByRole('link', { name: 'List' });
        expect(listLink).toHaveAttribute('href', '#list');
        expect(screen.getByRole('link', { name: 'Frame' })).toHaveAttribute('href', '?path=/docs/components-containers-frame--docs');
        expect(screen.getAllByRole('link')).toHaveLength(3);

        const thumbs = container.querySelectorAll('[data-type-thumb]');
        expect(thumbs[0].tagName).toBe('A');
        expect(thumbs[0]).toHaveAttribute('href', '#list');
        expect(thumbs[0]).toHaveAttribute('tabindex', '-1');
        expect(thumbs[0]).toHaveAttribute('aria-hidden', 'true');

        for (const href of ['#list', '#view-bar-one-view']) {
            const target = container.querySelector(href);
            expect(target).not.toBeNull();
            expect(target.tagName).toBe('H3');
        }

        const ids = [...container.querySelectorAll('[id]')].map((el) => el.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it('LiveAnatomy stays scaled and inert by default, and goes live and focusable when opted in', () => {
        const parts = [{ selector: '[data-part="header"]', label: 'Header' }];
        const { container, rerender } = render(
            <LiveAnatomy width={960} title="Section anatomy" parts={parts}>
                <div data-part="header">
                    <button type="button">Add students</button>
                </div>
            </LiveAnatomy>,
        );
        expect(screen.getByRole('img', { name: /Section anatomy/ })).toBeInTheDocument();
        expect(container.querySelector('[inert]')).not.toBeNull();

        rerender(
            <LiveAnatomy live title="Section anatomy" parts={parts}>
                <div data-part="header">
                    <button type="button">Add students</button>
                </div>
            </LiveAnatomy>,
        );
        expect(screen.queryByRole('img', { name: /Section anatomy/ })).toBeNull();
        expect(container.querySelector('[inert]')).toBeNull();
        const button = screen.getByRole('button', { name: 'Add students' });
        expect(button.closest('[aria-hidden="true"]')).toBeNull();
        button.focus();
        expect(button).toHaveFocus();
    });

    it('SectionCases render real PLUS components for every do/dont pair', () => {
        const r1 = render(<Cases.CardStandsAlone />);
        expect(screen.getByRole('heading', { name: 'Upcoming session' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Join session' })).toBeInTheDocument();
        r1.unmount();

        const r2 = render(<Cases.SectionRepeatsCard />);
        expect(screen.getAllByRole('heading', { name: 'Upcoming session' })).toHaveLength(2);
        expect(screen.getByRole('button', { name: 'Join session' })).toBeInTheDocument();
        r2.unmount();

        const r3 = render(<Cases.ActionsInTitleRow />);
        expect(screen.getByRole('heading', { name: 'Students' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'More section actions' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Add students' })).toBeInTheDocument();
        r3.unmount();

        const r3b = render(<Cases.TitleRowAboveHeaderRows />);
        expect(screen.getByRole('heading', { name: 'Students' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'All students' })).toBeInTheDocument();
        r3b.unmount();

        const r3c = render(<Cases.TitleInViewsRow />);
        expect(screen.queryByRole('heading', { name: 'Students' }), 'the title sits in the views row, not in a heading').toBeNull();
        expect(screen.getByRole('tab', { name: 'All students' })).toBeInTheDocument();
        r3c.unmount();

        const r4 = render(<Cases.ActionsInTwoHomes />);
        expect(screen.getByRole('heading', { name: 'Students' })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: 'Add students' })).toHaveLength(2);
        r4.unmount();

        const r5 = render(<Cases.RightSideInOrder />);
        expect(screen.getByRole('heading', { name: 'Sessions' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Status: All' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'New session' })).toBeInTheDocument();
        r5.unmount();

        const r6 = render(<Cases.RightSideCrowded />);
        expect(screen.getByRole('heading', { name: 'Sessions' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'New session' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument();
        r6.unmount();

        const r7 = render(<Cases.SaveUnderFields />);
        expect(screen.getByRole('heading', { name: 'Add a guardian' })).toBeInTheDocument();
        expect(screen.getByRole('group', { name: 'Guardian details' }).closest('form')).not.toBeNull();
        expect(screen.getByRole('textbox', { name: /^Guardian name/ })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Add guardian' })).toHaveAttribute('type', 'submit');
        expect(screen.getByRole('button', { name: 'View all' })).toBeInTheDocument();
        r7.unmount();

        const r8 = render(<Cases.FooterCommits />);
        expect(screen.getByRole('heading', { name: 'Contact details' })).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Guardian name' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
        r8.unmount();
    });
});

describe('Section header rows', () => {
    const filters = [
        { key: 'status', label: 'Status', text: 'Upcoming' },
        { key: 'group', label: 'Group', text: 'All' },
        { key: 'date', label: 'Date', text: 'All time' },
    ];
    const rows = (container) => [...container.querySelectorAll('.plus-section-rows > .plus-section-row')];

    it('draws views and the format switch in row 2, Search and filters in row 3', () => {
        const { container } = render(
            <Section
                title="Sessions"
                views={<div data-testid="views" />}
                format={<div data-testid="format" />}
                search={<div data-testid="search" />}
                filters={filters}
            >
                Body
            </Section>,
        );
        const [row2, row3] = rows(container);
        expect(within(row2).getByTestId('views')).toBeInTheDocument();
        expect(within(row2).getByTestId('format')).toBeInTheDocument();
        expect(within(row3).getByTestId('search')).toBeInTheDocument();
        expect(within(row3).getByRole('button', { name: 'Status: Upcoming' })).toBeInTheDocument();
    });

    it('drops row 2 without views and moves the format switch to the end of row 3', () => {
        const { container } = render(
            <Section title="Students" format={<div data-testid="format" />} search={<div />} filters={filters}>Body</Section>,
        );
        const found = rows(container);
        expect(found).toHaveLength(1);
        expect(within(found[0]).getByTestId('format')).toBeInTheDocument();
    });

    it('drops row 3 when there is nothing to search or filter', () => {
        const { container } = render(<Section title="Reflections" views={<div />}>Body</Section>);
        expect(rows(container)).toHaveLength(1);
    });

    it('ends row 3 with the count, and Reset filters joins once a filter is applied', () => {
        const onClearAll = vi.fn();
        const applied = filters.map((f, i) => ({ ...f, isSelected: i < 2 }));
        render(<Section title="Sessions" search={<div />} filters={applied} count="3 of 12" onClearAll={onClearAll}>Body</Section>);
        expect(screen.getByText('3 of 12')).toBeInTheDocument();
        screen.getByRole('button', { name: 'Reset filters' }).click();
        expect(onClearAll).toHaveBeenCalled();
    });

    it('hides its Reset filters while a No matches state offers one', () => {
        const applied = filters.map((f, i) => ({ ...f, isSelected: i < 2 }));
        render(<Section title="Sessions" search={<div />} filters={applied} count="0 of 12" onClearAll={() => {}} hasNoMatches>Body</Section>);
        expect(screen.queryByRole('button', { name: 'Reset filters' })).toBeNull();
        expect(screen.getByText('0 of 12')).toBeInTheDocument();
    });

    it('shows the count without Reset filters while nothing is applied', () => {
        render(<Section title="Sessions" search={<div />} filters={filters} count="12 sessions" onClearAll={() => {}}>Body</Section>);
        expect(screen.getByRole('status')).toHaveTextContent('12 sessions');
        expect(screen.queryByRole('button', { name: 'Reset filters' })).toBeNull();
    });

    it('ends the search row with its count when search is present and a filter is unselected', () => {
        render(
            <Section
                title="Sessions"
                search={<div />}
                filters={[{ key: 'status', label: 'Status', text: 'All', isSelected: false }]}
                count="12 sessions"
                onClearAll={() => {}}
            >
                Body
            </Section>,
        );
        expect(screen.getByRole('status')).toHaveTextContent('12 sessions');
        expect(screen.queryByRole('button', { name: 'Reset filters' })).toBeNull();
    });

    it('shows no count when search is absent and a filter is unselected', () => {
        render(
            <Section
                title="Sessions"
                filters={[{ key: 'status', label: 'Status', text: 'All', isSelected: false }]}
                count="12 sessions"
            >
                Body
            </Section>,
        );
        expect(screen.queryByRole('status')).toBeNull();
        expect(screen.queryByText('12 sessions')).toBeNull();
    });

    it('folds four or more filters into one Filter button, never three and More filters', () => {
        const onOpenFilters = vi.fn();
        const many = [...filters, { key: 'grade', label: 'Grade', text: 'All', isSelected: true }, { key: 'tutor', label: 'Tutor', text: 'Any' }];
        render(<Section title="Sessions" search={<div />} filters={many} onOpenFilters={onOpenFilters}>Body</Section>);
        expect(screen.queryByRole('button', { name: 'Date: All time' })).toBeNull();
        expect(screen.queryByRole('button', { name: /More filters/ })).toBeNull();
        const trigger = screen.getByRole('button', { name: /^Filter/ });
        expect(trigger).toHaveTextContent('1');
        trigger.click();
        expect(onOpenFilters).toHaveBeenCalled();
    });

    it('keeps the Primary\'s other props when it folds on a narrow page', async () => {
        const { default: Button } = await import('../../buttons/Button');
        const actions = (
            <>
                <Button text="Add students" iconBefore="plus" appearance="primary" href="/students/new" data-testid="add" aria-describedby="hint" />
            </>
        );
        render(onNarrowPage(<Section title="Students" actions={actions}>Body</Section>));
        const add = screen.getByTestId('add');
        expect(add).toHaveAttribute('href', '/students/new');
        expect(add).toHaveAttribute('aria-describedby', 'hint');
        expect(add).toHaveAccessibleName('Add students');
        expect(add).not.toHaveTextContent('Add students');
    });

    it('draws a filterMenu after Search in place of the triggers', () => {
        render(<Section title="Sessions" search={<div data-testid="search" />} filters={filters} filterMenu={<button type="button">Filters</button>}>Body</Section>);
        expect(screen.getByRole('button', { name: 'Filters' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Date: All time' })).toBeNull();
    });

    it('ends a filterMenu row with the count and Reset filters once a count is given', () => {
        const menu = <button type="button">Filters</button>;
        const { rerender } = render(<Section title="Sessions" search={<div />} filterMenu={menu} onClearAll={() => {}}>Body</Section>);
        expect(screen.queryByRole('button', { name: 'Reset filters' })).toBeNull();
        rerender(<Section title="Sessions" search={<div />} filterMenu={menu} count="3 of 12" onClearAll={() => {}}>Body</Section>);
        expect(screen.getByText('3 of 12')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Reset filters' })).toBeInTheDocument();
    });

    it('keeps the labeled Primary on a wide page and folds it to an icon-only primary on a narrow one', async () => {
        const { default: Button } = await import('../../buttons/Button');
        const actions = <Button text="Add students" iconBefore="plus" appearance="primary" onClick={() => {}} />;
        const { unmount } = render(<Section title="Students" actions={actions}>Body</Section>);
        expect(screen.getByRole('button', { name: 'Add students' }), 'outside a Frame the page counts as wide').toHaveTextContent('Add students');
        unmount();
        render(onNarrowPage(<Section title="Students" actions={actions}>Body</Section>));
        const icon = screen.getByRole('button', { name: 'Add students' });
        expect(icon).not.toHaveTextContent('Add students');
        expect(icon.className).toMatch(/primary/);
    });

    it('follows the page width, not its own box: a narrow window outside a Frame stays wide', async () => {
        const { default: Button } = await import('../../buttons/Button');
        const before = window.innerWidth;
        window.innerWidth = 600;
        try {
            render(<Section title="Students" search={<div />} filters={filters} actions={<Button text="Add students" iconBefore="plus" appearance="primary" />}>Body</Section>);
            expect(screen.getByRole('button', { name: 'Add students' })).toHaveTextContent('Add students');
            expect(screen.getByRole('button', { name: 'Status: Upcoming' })).toBeInTheDocument();
        } finally {
            window.innerWidth = before;
        }
    });

    it('hands a filter entry\'s trigger to its menu, so the same button opens it', () => {
        const menu = vi.fn((trigger) => <div data-testid="menu-wrap">{trigger}</div>);
        render(<Section title="Sessions" search={<div />} filters={[{ key: 'status', label: 'Status', text: 'Upcoming', isSelected: true, menu }]}>Body</Section>);
        const trigger = screen.getByRole('button', { name: 'Status: Upcoming' });
        expect(menu).toHaveBeenCalled();
        expect(screen.getByTestId('menu-wrap')).toContainElement(trigger);
        expect(trigger).toHaveAttribute('aria-pressed', 'true');
    });

    it('keeps the count and Reset filters on a narrow page', () => {
        const applied = filters.map((f, i) => ({ ...f, isSelected: i === 0 }));
        render(onNarrowPage(<Section title="Sessions" search={<div />} filters={applied} count="3 of 12" onClearAll={() => {}}>Body</Section>));
        expect(screen.getByText('3 of 12')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Reset filters' })).toBeInTheDocument();
    });

    it('folds the triggers into one Filter button with the applied count on a narrow page', () => {
        const applied = filters.map((f, i) => ({ ...f, isSelected: i === 0 }));
        render(onNarrowPage(<Section title="Sessions" search={<div data-testid="search" />} filters={applied}>Body</Section>));
        expect(screen.queryByRole('button', { name: 'Status: Upcoming' })).toBeNull();
        expect(screen.getByRole('button', { name: /^Filter/ })).toHaveTextContent('1');
    });
});

describe('Section retired header props', () => {
    it('no longer exports the toolbar, the tabs or the Add view props', () => {
        expect(SectionModule.SectionToolbar).toBeUndefined();
        expect(Section.Toolbar).toBeUndefined();
        ['tabs', 'toolbar', 'onAddView', 'addViewLabel', 'onMoreFilters'].forEach((name) => expect(Section.propTypes[name], name).toBeUndefined());
    });

    it('stays quiet for the three-row slots', async () => {
        vi.resetModules();
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { default: Fresh } = await import('./Section');
        render(<Fresh title="S" views={<div />} search={<div />} filters={[{ key: 'a', label: 'Status', text: 'All' }]}>Body</Fresh>);
        expect(warn).not.toHaveBeenCalled();
        warn.mockRestore();
    });

    it('holds the three-row slots while loading', () => {
        const { container } = render(<Section title="S" views={<div />} isLoading>Body</Section>);
        expect(container.querySelector('.plus-container-section-loading__shell .plus-section-row--views')).not.toBeNull();
    });
});

describe('Section: Tabs in the views row switch a panel', () => {
    const views = (props) => (
        <Tabs appearance="pill" aria-label="Views" {...props}>
            <Tabs.Tab value="all">All</Tabs.Tab>
            <Tabs.Tab value="done">Done</Tabs.Tab>
        </Tabs>
    );

    it('links every tab to the content, which the chosen tab names', () => {
        render(<Section title="Lessons" views={views()}>rows</Section>);
        const panel = screen.getByRole('tabpanel', { name: 'All' });
        expect(panel).toHaveTextContent('rows');
        screen.getAllByRole('tab').forEach((tab) => expect(tab).toHaveAttribute('aria-controls', panel.id));
        fireEvent.click(screen.getByRole('tab', { name: 'Done' }));
        expect(screen.getByRole('tabpanel', { name: 'Done' })).toBe(panel);
    });

    it('names the panel by a tab whose value has a space', () => {
        render(
            <Section title="Students" views={<Tabs aria-label="Views"><Tabs.Tab value="All students">All students</Tabs.Tab></Tabs>}>rows</Section>,
        );
        expect(screen.getByRole('tabpanel', { name: 'All students' })).toBeInTheDocument();
    });

    it('adds no panel while loading, where the header is a hidden shell', () => {
        const { container } = render(<Section isLoading title="Lessons" views={views()}>rows</Section>);
        expect(container.querySelector('[role="tabpanel"]')).toBeNull();
    });

    it('adds no panel on a narrow page, where the views are a menu button', () => {
        render(onNarrowPage(<Section title="Lessons" views={views()}>rows</Section>));
        expect(screen.queryByRole('tabpanel')).toBeNull();
    });

    it('leaves Tabs that bring their own panels alone', () => {
        render(
            <Section title="Lessons" views={<Tabs aria-label="Views"><Tabs.Tab value="all">All</Tabs.Tab><Tabs.Panel value="all">own</Tabs.Panel></Tabs>}>rows</Section>,
        );
        expect(screen.getByRole('tabpanel')).toHaveTextContent('own');
    });
});
