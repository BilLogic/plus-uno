import { describe, expect, it } from 'vitest';

import { escapeCategory } from './PlusChart';

describe('escapeCategory', () => {
    it('keeps a line break and escapes the rest', () => {
        expect(escapeCategory('Nov 3–9<br>15 of 40 min')).toBe('Nov 3–9<br>15 of 40 min');
        expect(escapeCategory('<b>A</b><br/>B & C')).toBe('&lt;b&gt;A&lt;/b&gt;<br>B &amp; C');
    });
});
