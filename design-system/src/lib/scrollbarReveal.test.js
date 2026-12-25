// The barrel loads the script that shows a scrollbar while its box scrolls (#4344).
import { describe, it, expect } from 'vitest';
import '@/components';

describe('a scrolled box', () => {
    it('is marked when the components are loaded', () => {
        const box = document.body.appendChild(document.createElement('div'));
        box.dispatchEvent(new Event('scroll'));
        expect(box.hasAttribute('data-scrolling')).toBe(true);
        box.remove();
    });
});
