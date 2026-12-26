// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { settleAnimations } from './overlay-motion-plays';

afterEach(() => {
    vi.useRealTimers();
});

const fakeAnimation = ({ playState = 'running', iterations = 1, finished } = {}) => {
    let resolveFinished;
    const promise = finished ?? new Promise((resolve) => {
        resolveFinished = resolve;
    });
    const animation = {
        playState,
        effect: { getComputedTiming: () => ({ iterations }) },
        finished: promise,
        finishNow: () => {
            animation.playState = 'finished';
            resolveFinished?.();
        },
    };
    return animation;
};

describe('settleAnimations', () => {
    it('waits for running finite animations and follow-up animations spawned while waiting', async () => {
        vi.useFakeTimers();
        const first = fakeAnimation();
        const second = fakeAnimation();
        const active = [first];
        const element = { getAnimations: () => active };

        const start = Date.now();
        let settled = false;
        const run = settleAnimations(element, 1000).then(() => {
            settled = true;
        });

        await Promise.resolve();
        expect(settled).toBe(false);

        // Spawn a follow-up animation (e.g. PresenceSlot's delayed fade) before the first ends.
        active.push(second);
        first.finishNow();
        await vi.advanceTimersByTimeAsync(0);
        expect(settled).toBe(false);

        second.finishNow();
        await run;
        expect(settled).toBe(true);
        expect(Date.now() - start).toBeLessThan(1000);
    });

    it.each(['data-swapping', 'data-gliding'])('waits out a spring marked "%s", which getAnimations does not list', async (mark) => {
        const nav = document.createElement('nav');
        nav.innerHTML = `<div ${mark}="true"></div>`;
        nav.getAnimations = () => [];
        let settled = false;
        const run = settleAnimations(nav, 1000).then(() => {
            settled = true;
        });
        await new Promise((resolve) => setTimeout(resolve, 60));
        expect(settled).toBe(false);
        nav.firstChild.removeAttribute(mark);
        await run;
        expect(settled).toBe(true);
    });

    it.each(['enter', 'exit-fade', 'reorder'])('waits for a table row in its "%s" motion between two of its phases', async (phase) => {
        const table = document.createElement('table');
        table.innerHTML = `<tbody><tr data-row-motion="${phase}"><td>No lead</td></tr></tbody>`;
        table.getAnimations = () => [];
        let settled = false;
        const run = settleAnimations(table, 1000).then(() => {
            settled = true;
        });
        await new Promise((resolve) => setTimeout(resolve, 60));
        expect(settled).toBe(false);

        delete table.querySelector('tr').dataset.rowMotion;
        await run;
        expect(settled).toBe(true);
    });

    it('ignores infinite-iteration and paused animations', async () => {
        const looping = fakeAnimation({ iterations: Infinity });
        const paused = fakeAnimation({ playState: 'paused' });
        const element = { getAnimations: () => [looping, paused] };

        await expect(settleAnimations(element, 50)).resolves.toBeUndefined();
    });

    it('caps the wait so a stuck or looping animation cannot hang', async () => {
        vi.useFakeTimers();
        const stuck = fakeAnimation();
        const element = { getAnimations: () => [stuck] };

        let settled = false;
        const run = settleAnimations(element, 150).then(() => {
            settled = true;
        });

        await vi.advanceTimersByTimeAsync(100);
        expect(settled).toBe(false);

        await vi.advanceTimersByTimeAsync(50);
        await run;
        expect(settled).toBe(true);
    });

    it('waits for a PresenceSlot that is entering even when no animation is running', async () => {
        vi.useFakeTimers();
        let phase = 'entering';
        const element = {
            getAnimations: () => [],
            querySelector: () => (phase === 'entering' ? {} : null),
            querySelectorAll: () => [],
        };

        let settled = false;
        const run = settleAnimations(element, 1000).then(() => {
            settled = true;
        });

        await vi.advanceTimersByTimeAsync(100);
        expect(settled).toBe(false);

        phase = 'settled';
        await vi.advanceTimersByTimeAsync(20);
        await run;
        expect(settled).toBe(true);
    });
});
