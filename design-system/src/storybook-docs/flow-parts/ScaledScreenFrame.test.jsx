import React from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ScaledScreenFrame } from './ScaledScreenFrame.jsx';

const STORY_ID = 'screens-toolkit-sessions-overview--nothing-open';
const SCREEN_HREF = '/?path=/docs/screens-toolkit-sessions-overview--docs';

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
                storyId={STORY_ID}
                label="Sessions: Nothing open"
                href={SCREEN_HREF}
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
                storyId={STORY_ID}
                label="Sessions: Nothing open"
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

    const renderBesideButton = (props) => {
        const { container, getByRole } = render(
            <div>
                <button type="button">Before frame</button>
                <ScaledScreenFrame storyId={STORY_ID} label="Sessions: Nothing open" {...props} />
            </div>,
        );
        const button = getByRole('button', { name: 'Before frame' });
        const iframe = container.querySelector('iframe');
        vi.spyOn(window, 'focus').mockImplementation(() => {});
        button.focus();
        iframe.focus();
        return { button, iframe };
    };
    const settle = () => new Promise((resolve) => { setTimeout(resolve, 20); });

    it('hands focus back to the page after the blur event, not during it', async () => {
        const { button, iframe } = renderBesideButton({ href: SCREEN_HREF });

        fireEvent(window, new Event('blur'));
        expect(document.activeElement).toBe(iframe);

        await waitFor(() => expect(document.activeElement).toBe(button));
    });

    it('leaves focus alone until the story has finished playing', async () => {
        const { button, iframe } = renderBesideButton({ href: SCREEN_HREF });
        let finished;
        let onFinished;
        iframe.contentWindow.__STORYBOOK_ADDONS_CHANNEL__ = {
            last: () => finished,
            on: (name, listener) => { onFinished = listener; },
        };

        fireEvent.load(iframe);
        await settle();
        expect(document.activeElement).toBe(iframe);

        finished = [{ storyId: STORY_ID }];
        onFinished();
        await waitFor(() => expect(document.activeElement).toBe(button));
    });

    it('keeps focus on the frame when href is omitted', async () => {
        const { iframe } = renderBesideButton({});

        fireEvent(window, new Event('blur'));
        await settle();
        expect(document.activeElement).toBe(iframe);
    });
});
