import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TocDocsContainer } from '../../.storybook/docs-toc.jsx';

vi.mock('@storybook/addon-docs/blocks', () => ({
    DocsContainer: ({ children }) => <div className="sbdocs-content">{children}</div>,
}));

describe('docs "On this page" rail across tabs', () => {
    it('is built again when the open tab changes the headings', async () => {
        const options = { headingSelector: 'h2, h3' };
        const toc = { unsafeTocbotOptions: options };
        const context = { projectAnnotations: { parameters: { docs: { toc } } } };
        const page = (heading) => <TocDocsContainer context={context}><h2 key={heading}>{heading}</h2></TocDocsContainer>;

        const { rerender } = render(page('Examples of it'));
        await new Promise((done) => { setTimeout(done, 300); });
        expect(toc.unsafeTocbotOptions).toBe(options);

        rerender(page('When to use it'));
        // Storybook builds the rail again only for a new options object.
        await waitFor(() => expect(toc.unsafeTocbotOptions).not.toBe(options));
        expect(toc.unsafeTocbotOptions).toEqual(options);
    });
});
