import { describe, expect, it } from 'vitest';
import { anatomyPartsAreWhole } from './anatomy-asserts.js';

/** A figure whose picture is `canvas` wide, holding one part laid out at `part`; jsdom has no layout, so each box is stated. */
const figureWith = ({ canvas, part }) => {
    const host = document.createElement('div');
    host.innerHTML = `
        <section aria-labelledby="heading-anatomy"><figure>
            <div class="picture"><div class="part"></div><span data-anatomy-marker="1"></span></div>
        </figure></section>`;
    const box = ({ left, width }) => ({ left, right: left + width, top: 0, bottom: 40, width, height: 40 });
    const picture = host.querySelector('.picture');
    picture.getBoundingClientRect = () => box(canvas);
    host.querySelector('.part').getBoundingClientRect = () => box(part);
    host.querySelector('[data-anatomy-marker]').getBoundingClientRect = () => box({ left: 0, width: 24 });
    Object.defineProperty(host.querySelector('[data-anatomy-marker]'), 'offsetParent', { value: picture });
    return host;
};

const PARTS = [{ label: 'Action', selector: '.part' }];

describe('anatomyPartsAreWhole', () => {
    it('passes when the part is drawn whole inside the figure', async () => {
        await anatomyPartsAreWhole(figureWith({ canvas: { left: 0, width: 968 }, part: { left: 100, width: 800 } }), PARTS);
    });

    it('fails when the figure edge clips the part', async () => {
        await expect(anatomyPartsAreWhole(figureWith({ canvas: { left: 0, width: 968 }, part: { left: 100, width: 1100 } }), PARTS)).rejects.toThrow(/not clipped by the figure edge/);
    });

    it('fails when a part has no element in the figure', async () => {
        await expect(anatomyPartsAreWhole(figureWith({ canvas: { left: 0, width: 968 }, part: { left: 0, width: 100 } }), [{ label: 'Gone', selector: '.absent' }])).rejects.toThrow(/its element exists/);
    });
});
