import { afterEach, describe, expect, it, vi } from 'vitest';
import { landOnSection, onOpenSection } from './section-links.js';

describe('landOnSection', () => {
    afterEach(() => vi.restoreAllMocks());

    it('still lands in a page opened in a background tab, where frames stop until it is shown', () => {
        document.body.innerHTML = '';
        let now = 1000;
        let frame = null;
        vi.spyOn(performance, 'now').mockImplementation(() => now);
        vi.spyOn(Date, 'now').mockImplementation(() => now);
        vi.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => { frame = run; return 1; });
        const tick = (ms) => {
            const run = frame;
            frame = null;
            now += ms;
            run?.();
        };
        const settle = vi.fn();
        const remove = onOpenSection(() => false);
        landOnSection('later', { settle });

        tick(60_000);
        document.body.innerHTML = '<h2 id="later">Later</h2>';
        tick(16);
        expect(settle).toHaveBeenCalledWith(document.getElementById('later'));

        // It still ends: the section is held in place for a while, not for good.
        for (let i = 0; i < 1000; i += 1) tick(16);
        expect(frame).toBeNull();
        remove();
    });
});
