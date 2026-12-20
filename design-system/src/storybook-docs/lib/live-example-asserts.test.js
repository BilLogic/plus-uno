import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectFullScale, expectNotInert } from './live-example-asserts.js';

describe('live-example-asserts', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('passes expectNotInert when only Base UI popup siblings are marked inert', async () => {
        const host = document.createElement('div');
        host.innerHTML = '<div data-base-ui-inert inert></div><button type="button">Open</button>';
        await expectNotInert(host);
    });

    it('passes the page under a Frame\'s modal Panel, and fails the same page under a docked one', async () => {
        const row = (panel) => {
            const host = document.createElement('div');
            host.innerHTML = `<div class="plus-frame__row"><div class="plus-frame__surface" inert></div><div class="plus-frame__panel" ${panel}></div></div>`;
            return host;
        };
        await expectNotInert(row('aria-modal="true"'));
        await expect(expectNotInert(row(''))).rejects.toThrow();
    });

    it('fails expectNotInert when a non-Base-UI descendant or ancestor is inert', async () => {
        const host = document.createElement('div');
        host.innerHTML = '<div inert><button type="button">Trapped</button></div>';
        await expect(expectNotInert(host)).rejects.toThrow();

        const parent = document.createElement('div');
        parent.setAttribute('inert', '');
        const child = document.createElement('div');
        parent.appendChild(child);
        await expect(expectNotInert(child)).rejects.toThrow();
    });

    it('passes expectFullScale when transform is none and fails when scaled down', async () => {
        const host = document.createElement('div');
        const stage = document.createElement('div');
        const frame = document.createElement('div');
        frame.className = 'plus-frame';
        stage.appendChild(frame);
        host.appendChild(stage);

        vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => ({
            transform: el.style.transform || 'none',
            zoom: el.style.zoom || '1',
        }));

        await expectFullScale(host);

        stage.style.transform = 'matrix(0.6, 0, 0, 0.6, 0, 0)';
        await expect(expectFullScale(host)).rejects.toThrow();
    });
});
