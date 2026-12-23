import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DocsTab, DocsTabs } from './docs-tabs.jsx';
import { landOnSection, sectionInAddress } from './lib/section-links.js';

const meta = vi.hoisted(() => ({ current: {} }));

vi.mock('@storybook/addon-docs/blocks', () => ({
    ArgTypes: () => <p>props table</p>,
    Markdown: ({ children }) => <pre>{children}</pre>,
    useOf: () => ({ preparedMeta: meta.current }),
}));

/** What Storybook knows about a page: the props its stories describe, the component (named as the build names it) and the stories file. */
const WITH_ARGS = { argTypes: { size: {} }, component: { name: 'K' } };
const metaOf = (file, argTypes = {}) => ({ argTypes, component: { name: 'K' }, parameters: { fileName: `./design-system/src/components/${file}` } });

const page = () => (
    <DocsTabs of={{}}>
        <DocsTab tab="examples"><p>examples content</p></DocsTab>
        <DocsTab tab="usage"><p>usage content</p></DocsTab>
    </DocsTabs>
);
const tab = (name) => screen.getByRole('tab', { name });
const tabParam = () => new URLSearchParams(window.location.search).get('tab');

describe('DocsTabs', () => {
    beforeEach(() => { meta.current = WITH_ARGS; });
    afterEach(() => window.history.replaceState(null, '', window.location.pathname));

    it('is the PLUS Tabs, one tab stop with the arrows moving inside it', async () => {
        const user = userEvent.setup();
        render(page());
        expect(screen.getByRole('tablist').closest('.plus-tabs')).not.toBeNull();

        await user.tab();
        expect(tab('Examples')).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(tab('Code')).toHaveFocus();
        expect(tab('Code')).toHaveAttribute('aria-selected', 'true');
        await user.keyboard('{End}');
        expect(tab('Usage')).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(tab('Examples')).toHaveFocus();
        await user.keyboard('{ArrowLeft}');
        expect(tab('Usage')).toHaveFocus();
        await user.tab();
        expect(screen.getByRole('tabpanel', { name: 'Usage' })).toHaveFocus();
    });

    it('draws only the open panel, so a page has one set of headings', async () => {
        const user = userEvent.setup();
        render(page());
        expect(screen.queryByText('usage content')).toBeNull();
        await user.click(tab('Usage'));
        expect(screen.getByText('usage content')).toBeInTheDocument();
        expect(screen.queryByText('examples content')).toBeNull();
    });

    it('keeps the open tab in the address, and opens the one a link names', async () => {
        const user = userEvent.setup();
        const { unmount } = render(page());
        await user.click(tab('Usage'));
        const linked = tabParam();
        expect(linked).toBeTruthy();
        unmount();

        render(page());
        expect(tab('Usage')).toHaveAttribute('aria-selected', 'true');
        await user.click(tab('Examples'));
        expect(tabParam()).toBeNull();
    });

    it.each([
        ['Page', 'containers/Page/Page.stories.jsx', ['title', 'header', 'banner']],
        ['Panel', 'containers/Panel/Panel.stories.jsx', ['width', 'children']],
        ['Popup', 'containers/Popup/Popup.stories.jsx', ['trigger', 'placement']],
        ['SplitButton', 'buttons/SplitButton/SplitButton.stories.jsx', ['children']],
    ])('gives %s a Code tab from its generated file when its stories describe no props', async (name, file, props) => {
        const user = userEvent.setup();
        meta.current = metaOf(file);
        render(page());
        await user.click(tab('Code'));
        expect(screen.getByText(`import { ${name} } from '@/components';`)).toBeInTheDocument();
        const table = await screen.findByText(/^\| Prop \| Type \| Default \| Description \|/);
        for (const prop of props) expect(table.textContent).toContain(`| \`${prop}\` |`);
        expect(screen.queryByText('props table')).toBeNull();
    });

    it("names the part on a part's page, not the parent whose generated file it shows", async () => {
        const user = userEvent.setup();
        meta.current = metaOf('navigation/Sidebar/SidebarTab.stories.jsx', { text: {} });
        render(page());
        await user.click(tab('Code'));
        expect(screen.getByText("import { SidebarTab } from '@/components';")).toBeInTheDocument();
        expect(screen.getByText('props table')).toBeInTheDocument();
        expect(tab('Harness')).toBeInTheDocument();
    });

    it('gives a page with an authored Slots table a Code tab, with no Props heading over nothing', async () => {
        const user = userEvent.setup();
        meta.current = {};
        render(
            <DocsTabs of={{}}>
                <DocsTab tab="examples"><p>examples content</p></DocsTab>
                <DocsTab tab="code"><p>slots table</p></DocsTab>
            </DocsTabs>,
        );
        await user.click(tab('Code'));
        expect(screen.getByText('slots table')).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Props' })).toBeNull();
    });

    it('never prints the name the build gave the component', async () => {
        const user = userEvent.setup();
        render(page());
        await user.click(tab('Code'));
        expect(screen.getByText('props table')).toBeInTheDocument();
        expect(screen.queryByText(/import \{/)).toBeNull();
    });

    it('opens the tab that holds the section a link names', async () => {
        Element.prototype.scrollIntoView = vi.fn();
        render(
            <DocsTabs of={{}}>
                <DocsTab tab="examples"><p>examples content</p></DocsTab>
                <DocsTab tab="usage"><div><h3 id="keep-the-title-short">Keep the title short.</h3></div></DocsTab>
            </DocsTabs>,
        );
        expect(tab('Examples')).toHaveAttribute('aria-selected', 'true');
        const stop = landOnSection('keep-the-title-short');
        await waitFor(() => expect(tab('Usage')).toHaveAttribute('aria-selected', 'true'));
        await waitFor(() => expect(Element.prototype.scrollIntoView.mock.contexts[0]).toBe(document.getElementById('keep-the-title-short')));
        expect(tabParam()).toBeTruthy();
        stop();
    });

    describe('an address with a tab and a section', () => {
        const withSections = () => (
            <DocsTabs of={{}}>
                <DocsTab tab="examples"><h2 id="types">Types</h2></DocsTab>
                <DocsTab tab="usage"><h2 id="best-practices">Best practices</h2></DocsTab>
            </DocsTabs>
        );
        const base = '?path=/docs/components-containers-modal--docs';

        // Storybook moves the query after the hash when a page loads.
        it.each([`${base}&tab=plus-usage#best-practices`, `${base}#best-practices&tab=plus-usage`])('opens the tab and names the section on a fresh load: %s', (address) => {
            window.history.replaceState(null, '', address);
            render(withSections());
            expect(tab('Usage')).toHaveAttribute('aria-selected', 'true');
            expect(sectionInAddress()).toBe('best-practices');
        });

        it('drops the section when the new tab does not hold it, so a reload stays on the tab', async () => {
            const user = userEvent.setup();
            window.history.replaceState(null, '', `${base}#best-practices&tab=plus-usage`);
            const { unmount } = render(withSections());
            await user.click(tab('Code'));
            expect(window.location.search).toBe(`${base}&tab=plus-code`);
            expect(window.location.hash).toBe('');
            unmount();

            render(withSections());
            expect(tab('Code')).toHaveAttribute('aria-selected', 'true');
            expect(sectionInAddress()).toBeNull();
        });

        it('keeps the section when a link to it opens its tab', async () => {
            window.history.replaceState(null, '', `${base}#best-practices`);
            render(withSections());
            const stop = landOnSection('best-practices');
            await waitFor(() => expect(tab('Usage')).toHaveAttribute('aria-selected', 'true'));
            expect(window.location.hash).toBe('#best-practices');
            stop();
        });
    });
});
