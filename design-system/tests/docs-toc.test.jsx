import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { EXAMPLE_SELECTOR, isSkipped, stampHeadingIds } from '../../.storybook/docs-toc.jsx';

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
});
