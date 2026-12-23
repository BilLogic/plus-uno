import { announce } from '@ui-sdk/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { listen } from './heard';

const settled = () => new Promise((resolve) => { setTimeout(resolve); });

describe('listen', () => {
    let ears;
    afterEach(() => {
        ears.stop();
        vi.useRealTimers();
        document.body.replaceChildren();
    });

    it('hears text added to a live region and text changed in place, and nothing outside one', async () => {
        document.body.innerHTML = '<div role="status">Ready</div><p>Quiet</p>';
        const [region, plain] = document.body.children;
        ears = listen();
        region.textContent = 'Saved';
        await settled();
        region.firstChild.data = 'Saved again';
        await settled();
        plain.firstChild.data = 'Changed';
        plain.append(' more');
        await settled();
        expect(ears.said).toEqual(['Saved', 'Saved again']);
    });

    it('does not count a region that empties', async () => {
        document.body.innerHTML = '<div aria-live="polite">Saved</div>';
        ears = listen();
        document.body.firstChild.firstChild.data = '';
        await settled();
        expect(ears.said).toEqual([]);
    });

    it.each(['polite', 'assertive'])('leaves out the %s message asked for before it started', async (priority) => {
        vi.useFakeTimers();
        announce('Showing 7 of 7 tabs', { priority });
        // Not spoken yet: the last story or test ended here.
        await vi.advanceTimersByTimeAsync(50);
        ears = listen();
        await vi.advanceTimersByTimeAsync(60);
        expect(ears.said, 'the earlier message').toEqual([]);
        announce('Showing 7 of 7 tabs', { priority });
        await vi.advanceTimersByTimeAsync(400);
        expect(ears.said, 'the one asked for since').toEqual(['Showing 7 of 7 tabs']);
    });

    it('counts the same words twice when they are said twice', async () => {
        vi.useFakeTimers();
        ears = listen();
        announce('Showing 7 of 7 tabs');
        await vi.advanceTimersByTimeAsync(150);
        announce('Showing 7 of 7 tabs');
        await vi.advanceTimersByTimeAsync(150);
        expect(ears.said).toEqual(['Showing 7 of 7 tabs', 'Showing 7 of 7 tabs']);
    });
});
