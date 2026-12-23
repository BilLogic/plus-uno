import { afterEach, describe, expect, it, vi } from 'vitest';
import { assertIconsWhole } from './drawn-glyph';

// The measuring itself needs a real browser: the Icon story `SweepFindsBrokenIcons` covers it.
const pageWith = (load) => {
    const doc = document.implementation.createHTMLDocument();
    doc.body.innerHTML = '<i class="fa-solid fa-robot"></i>';
    Object.defineProperty(doc, 'fonts', { value: { load } });
    return doc.body;
};

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe('assertIconsWhole without the icon fonts', () => {
    it('says once a page that it measured nothing, and fails no story', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const canvasElement = pageWith(async () => []);
        await assertIconsWhole({ canvasElement });
        await assertIconsWhole({ canvasElement });
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toMatch(/no icon on this page was measured/);
    });

    it('stops waiting for a download that never ends', async () => {
        vi.useFakeTimers();
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const done = assertIconsWhole({ canvasElement: pageWith(() => new Promise(() => {})) });
        await vi.runAllTimersAsync();
        await done;
        expect(warn).toHaveBeenCalledTimes(1);
    });
});
