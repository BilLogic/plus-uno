// @vitest-environment node
import fs from 'node:fs';
import { COLOR_PRESETS, colorName, isSolidColor, needsDarkCheck } from './colorPresets';

const dsCss = fs.readFileSync(
    new URL('../../../../stylesheet/plus-ds.css', import.meta.url),
    'utf8',
);

function resolveLightToken(token) {
    let current = token;
    for (let step = 0; step < 10; step += 1) {
        const start = dsCss.indexOf(`${current}:`);
        if (start === -1) {
            throw new Error(`Token ${current} not found in plus-ds.css`);
        }
        const colon = start + current.length + 1;
        const semi = dsCss.indexOf(';', colon);
        const raw = dsCss.slice(colon, semi).trim();
        const match = /^var\((--[^,)]+)/.exec(raw);
        if (!match) {
            return raw;
        }
        current = match[1];
    }
    throw new Error(`Token ${token} did not resolve to a hex color`);
}

describe('COLOR_PRESETS', () => {
    it('matches every preset value to its light-mode token in plus-ds.css', () => {
        for (const { value, token } of COLOR_PRESETS) {
            const hex = resolveLightToken(token);
            expect(hex.toLowerCase()).toBe(value);
        }
    });
});

describe('colorName', () => {
    it('returns the preset label when a color matches a preset', () => {
        for (const { value, label } of COLOR_PRESETS) {
            expect(colorName(value)).toBe(label);
            expect(colorName(value.toUpperCase())).toBe(label);
        }
    });

    it('describes non-preset colors in plain words', () => {
        expect(colorName('#000000')).toBe('black');
        expect(colorName('#ffffff')).toBe('white');
        expect(colorName('#2a6fb0')).toBe('blue');
        expect(colorName('#0a1f44')).toMatch(/^dark /);
    });

    it('returns unrecognized text as is', () => {
        expect(colorName('bluish')).toBe('bluish');
        expect(colorName('not a color')).toBe('not a color');
    });
});

describe('isSolidColor', () => {
    it('accepts opaque colors and rejects translucent or invalid text', () => {
        expect(isSolidColor('#2A6')).toBe(true);
        expect(isSolidColor('teal')).toBe(true);
        expect(isSolidColor('#2a6fb080')).toBe(false);
        expect(isSolidColor('bluish')).toBe(false);
        expect(isSolidColor('')).toBe(false);
    });
});

describe('needsDarkCheck', () => {
    it('returns true for white and false for every preset', () => {
        expect(needsDarkCheck('#ffffff')).toBe(true);
        for (const { value } of COLOR_PRESETS) {
            expect(needsDarkCheck(value)).toBe(false);
        }
    });
});
