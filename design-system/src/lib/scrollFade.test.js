// A listed box is faded by how far there is left to scroll each way (#4344).
import { describe, it, expect } from 'vitest';
import '@/components';

const found = (box) => box.dispatchEvent(Object.assign(new Event('animationstart', { bubbles: true }), { animationName: 'plus-fade-found' }));

describe('a box with more to scroll', () => {
    it('carries the distance left, up to the fade, and nothing once there is none', () => {
        const box = document.body.appendChild(document.createElement('div'));
        let height = 300;
        Object.defineProperties(box, { scrollHeight: { get: () => height }, clientHeight: { get: () => 100 } });
        const fade = () => [box.hasAttribute('data-fade'), box.style.getPropertyValue('--plus-fade-start'), box.style.getPropertyValue('--plus-fade-end')];
        found(box);
        expect(fade()).toEqual([true, '0px', '28px']);
        box.scrollTop = 190;
        box.dispatchEvent(new Event('scroll'));
        expect(fade()).toEqual([true, '28px', '10px']);
        box.scrollTop = 0;
        height = 100;
        box.dispatchEvent(new Event('scroll'));
        expect(fade()).toEqual([false, '0px', '0px']);
        box.remove();
    });
});
