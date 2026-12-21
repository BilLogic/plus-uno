import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ScaledScreenFrame } from './ScaledScreenFrame.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
});

describe('ScaledScreenFrame', () => {
    it('makes the embedded frame inert without console errors when href is provided', () => {
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        const { container } = render(
            <ScaledScreenFrame
                storyId="screens-toolkit-sessions--default"
                label="Sessions: Default"
                href="/?path=/docs/screens-toolkit-sessions--docs"
            />,
        );

        const frame = container.querySelector('[data-scaled-screen-frame]');
        expect(frame).not.toBeNull();
        expect(frame).toHaveAttribute('inert');
        expect(frame).toHaveAttribute('aria-hidden', 'true');

        const iframe = frame.querySelector('iframe');
        expect(iframe).not.toBeNull();
        expect(iframe).toHaveAttribute('tabindex', '-1');
        expect(iframe.style.pointerEvents).toBe('none');

        const inertErrors = errorSpy.mock.calls.filter((args) =>
            args.some((arg) => String(arg).includes('inert')),
        );
        expect(inertErrors).toEqual([]);
    });

    it('keeps the embedded frame interactive when href is omitted', () => {
        const { container } = render(
            <ScaledScreenFrame
                storyId="screens-toolkit-sessions--default"
                label="Sessions: Default"
            />,
        );

        const frame = container.querySelector('[data-scaled-screen-frame]');
        expect(frame).not.toBeNull();
        expect(frame).not.toHaveAttribute('inert');
        expect(frame).not.toHaveAttribute('aria-hidden');

        const iframe = frame.querySelector('iframe');
        expect(iframe).not.toBeNull();
        expect(iframe).not.toHaveAttribute('tabindex');
        expect(iframe.style.pointerEvents).toBe('auto');
    });
});
