import React from 'react';
import { act, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EXAMPLE_SELECTOR, isSkipped, stampHeadingIds, TocDocsContainer } from '../../.storybook/docs-toc.jsx';
import { DocsTabs, DocsTab } from '../src/storybook-docs/docs-tabs.jsx';

let capturedContainerProps = null;
vi.mock('@storybook/addon-docs/blocks', () => ({
    DocsContainer: (props) => {
        capturedContainerProps = props;
        return <div data-testid="docs-container">{props.children}</div>;
    },
    useOf: vi.fn(),
    ArgTypes: () => null,
    Markdown: ({ children }) => <div>{children}</div>,
}));

const mount = (html) => {
    document.body.innerHTML = `<div class="sbdocs-content">${html}</div>`;
    return document.body;
};

afterEach(() => {
    document.body.innerHTML = '';
});

describe('docs "On this page" rail fence', () => {
    it.each(['sb-ds-figure-row', 'sb-ds-figure-stack', 'sb-ds-figure-box', 'sb-ds-dodont-card', 'docs-story'])(
        'skips a heading inside .%s and leaves it without an id',
        (cls) => {
            const root = mount(`<h2>Page section</h2><div class="${cls}"><div><h3>Maya joined late</h3></div></div>`);
            stampHeadingIds(root);
            expect(root.querySelector('h2').id).toBe('page-section');
            const inner = root.querySelector('h3');
            expect(isSkipped(inner)).toBe(true);
            expect(inner.id).toBe('');
        },
    );

    it('still lists a prose heading', () => {
        const root = mount('<h3>Decisions</h3>');
        expect(isSkipped(root.querySelector('h3'))).toBe(false);
    });

    it("keeps Tocbot's ignoreSelector in step with the page-side fence", () => {
        const preview = readFileSync(resolve(__dirname, '../../.storybook/preview.jsx'), 'utf8');
        const [, selector] = preview.match(/ignoreSelector:\s*'([^']+)'/);
        const ignored = selector.split(',').map((s) => s.trim());
        for (const part of EXAMPLE_SELECTOR.split(',').map((s) => s.trim())) expect(ignored).toContain(`${part} *`);
        expect(ignored).toContain('.skip-toc');
    });

    it('stamps heading ids when content changes between tabs', () => {
        const root = mount('<h2>Overview</h2><h3>Interactive playground</h3>');
        stampHeadingIds(root);
        expect(root.querySelector('h2').id).toBe('overview');
        expect(root.querySelector('h3').id).toBe('interactive-playground');

        // Tab changes: Usage tab mounts its own headings inside .sbdocs-content
        root.querySelector('.sbdocs-content').innerHTML = '<h2>When to use</h2><h3>Best practices</h3>';
        stampHeadingIds(root);
        expect(root.querySelector('h2').id).toBe('when-to-use');
        expect(root.querySelector('h3').id).toBe('best-practices');
    });

    it('updates unsafeTocbotOptions on TocDocsContainer when plus-docs-tab-change is dispatched', () => {
        const mockContext = {
            parameters: {
                docs: {
                    toc: {
                        title: 'On this page',
                        unsafeTocbotOptions: {
                            headingSelector: 'h2, h3',
                        },
                    },
                },
            },
        };

        const { unmount } = render(<TocDocsContainer context={mockContext}><div>Doc body</div></TocDocsContainer>);
        expect(capturedContainerProps.context.parameters.docs.toc.unsafeTocbotOptions._tab).toBe(null);

        act(() => {
            window.dispatchEvent(new CustomEvent('plus-docs-tab-change', { detail: 'usage' }));
        });

        expect(capturedContainerProps.context.parameters.docs.toc.unsafeTocbotOptions._tab).toBe('usage');
        expect(capturedContainerProps.context.parameters.docs.toc.unsafeTocbotOptions.headingSelector).toBe('h2, h3');
        unmount();
    });

    it('dispatches plus-docs-tab-change when DocsTabs renders with active tab', () => {
        const listener = vi.fn();
        window.addEventListener('plus-docs-tab-change', listener);

        const { unmount } = render(
            <DocsTabs>
                <DocsTab label="Examples" id="examples"><p>Examples</p></DocsTab>
                <DocsTab label="Usage" id="usage"><p>Usage</p></DocsTab>
            </DocsTabs>
        );

        expect(listener).toHaveBeenCalledWith(expect.objectContaining({ detail: 'examples' }));

        unmount();
        window.removeEventListener('plus-docs-tab-change', listener);
    });
});
