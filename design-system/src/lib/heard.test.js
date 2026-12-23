import { afterEach, describe, expect, it } from 'vitest';
import { listen } from './heard';

const settled = () => new Promise((resolve) => { setTimeout(resolve); });

describe('listen', () => {
    let ears;
    afterEach(() => {
        ears.stop();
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
});
