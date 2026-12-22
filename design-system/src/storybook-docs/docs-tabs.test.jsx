import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DocsTab, DocsTabs } from './docs-tabs.jsx';

vi.mock('@storybook/addon-docs/blocks', () => ({
    ArgTypes: () => <p>props table</p>,
    Markdown: ({ children }) => <div>{children}</div>,
    useOf: () => ({ preparedMeta: { argTypes: { size: {} }, component: { name: 'Widget' } } }),
}));

const page = () => (
    <DocsTabs of={{}}>
        <DocsTab tab="examples"><p>examples content</p></DocsTab>
        <DocsTab tab="usage"><p>usage content</p></DocsTab>
    </DocsTabs>
);
const tab = (name) => screen.getByRole('tab', { name });
const tabParam = () => new URLSearchParams(window.location.search).get('tab');

describe('DocsTabs', () => {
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
});
