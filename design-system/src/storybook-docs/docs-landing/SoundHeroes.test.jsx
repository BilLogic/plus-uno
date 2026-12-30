import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HEROES } from './hero-registry.jsx';

const IDS = ['when-to-play', 'sounds'].map((n) => `foundations-expression-sound-${n}`);
const ACCENT = 'var(--ds-background-brand-bold)';
const paints = (root) =>
    [...root.querySelectorAll('[fill],[stroke]')].flatMap((el) => [el.getAttribute('fill'), el.getAttribute('stroke')]).filter((v) => v && v !== 'none');
const draw = (id) => render(React.createElement(HEROES[id].Hero)).container;

describe('Sound heroes', () => {
    it.each(IDS)('%s has a drawing and a one-sentence description', (id) => {
        expect(HEROES[id]?.Hero).toBeTypeOf('function');
        expect(HEROES[id].description).toMatch(/^[A-Z].*\.$/);
    });

    it.each(IDS)('%s draws no text and paints only through tokens', (id) => {
        const c = draw(id);
        expect(c.querySelector('text')).toBeNull();
        expect(c.textContent).toBe('');
        for (const v of paints(c)) expect(/^var\(--(?:ds-|chart-)[a-z-]+\)$/.test(v), v).toBe(true);
    });

    it.each(IDS)('%s puts the brand accent on its subject', (id) => {
        expect(paints(draw(id))).toContain(ACCENT);
    });

    it('When to play is a run of events where only a few make a sound', () => {
        const c = draw('foundations-expression-sound-when-to-play');
        const sounding = c.querySelectorAll('[data-event="sound"]');
        const silent = c.querySelectorAll('[data-event="silent"]');
        expect(sounding.length).toBeGreaterThan(0);
        expect(silent.length).toBeGreaterThan(sounding.length);
        expect(c.querySelectorAll('[data-shape="waveform"]')).toHaveLength(sounding.length);
    });

    it('Sounds lists four sounds with exactly one playing', () => {
        const c = draw('foundations-expression-sound-sounds');
        expect(c.querySelectorAll('[data-sound]')).toHaveLength(4);
        expect(c.querySelectorAll('[data-sound="playing"]')).toHaveLength(1);
    });
});
