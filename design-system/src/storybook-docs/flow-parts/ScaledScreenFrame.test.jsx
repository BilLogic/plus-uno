import React from 'react';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ScaledScreenFrame } from './ScaledScreenFrame.jsx';
import { TURN_TIMEOUT_MS } from './frameTurns.js';

const STORY_ID = 'screens-toolkit-sessions-overview--nothing-open';
const SECOND_STORY_ID = 'screens-toolkit-sessions-overview--with-sessions';
const SCREEN_HREF = '/?path=/docs/screens-toolkit-sessions-overview--docs';

afterEach(() => {
    vi.useRealTimers();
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

    it('does not let the story hear the focus it loses, so an open menu stays open', async () => {
        const { button, iframe } = renderBesideButton({ href: SCREEN_HREF });
        fireEvent.load(iframe);
        const heard = vi.fn();
        iframe.contentWindow.addEventListener('focusout', heard, true);
        /* jsdom sends the frame's window no focus events, so blur() sends the one a browser would. */
        const lose = () => iframe.contentWindow.dispatchEvent(new Event('focusout'));
        vi.spyOn(iframe, 'blur').mockImplementation(lose);
        iframe.focus(); // loading handed focus back; the story takes it again

        fireEvent(window, new Event('blur'));
        await waitFor(() => expect(document.activeElement).toBe(button));
        expect(iframe.blur).toHaveBeenCalled();
        expect(heard).not.toHaveBeenCalled();

        lose();
        expect(heard).toHaveBeenCalledTimes(1);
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

    it('gives only the first near frame an iframe src, and starts the second after the first finishes', async () => {
        const { container } = render(
            <div>
                <ScaledScreenFrame storyId={STORY_ID} label="First screen" href={SCREEN_HREF} />
                <ScaledScreenFrame storyId={SECOND_STORY_ID} label="Second screen" />
            </div>,
        );

        const [first, second] = container.querySelectorAll('[data-scaled-screen-frame]');
        const firstIframe = first.querySelector('iframe');
        expect(firstIframe?.getAttribute('src')).toContain(STORY_ID);
        expect(second.querySelector('iframe')?.getAttribute('src')).toBeFalsy();

        let finished;
        let onFinished;
        firstIframe.contentWindow.__STORYBOOK_ADDONS_CHANNEL__ = {
            last: () => finished,
            on: (name, listener) => { if (name === 'storyFinished') onFinished = listener; },
        };

        fireEvent.load(firstIframe);
        expect(second.querySelector('iframe')?.getAttribute('src')).toBeFalsy();

        finished = [{ storyId: STORY_ID }];
        act(() => { onFinished(); });

        await waitFor(() => {
            expect(second.querySelector('iframe')?.getAttribute('src')).toContain(SECOND_STORY_ID);
        });
    });

    it('hands picture focus back before the next frame starts', () => {
        const { container, getByRole } = render(
            <div>
                <button type="button">Before frame</button>
                <ScaledScreenFrame storyId={STORY_ID} label="First screen" href={SCREEN_HREF} />
                <ScaledScreenFrame storyId={SECOND_STORY_ID} label="Second screen" />
            </div>,
        );

        const button = getByRole('button', { name: 'Before frame' });
        const [first, second] = container.querySelectorAll('[data-scaled-screen-frame]');
        const firstIframe = first.querySelector('iframe');
        vi.spyOn(window, 'focus').mockImplementation(() => {});
        button.focus();
        firstIframe.focus();

        let finished;
        let onFinished;
        let activeDuringRelease = null;
        firstIframe.contentWindow.__STORYBOOK_ADDONS_CHANNEL__ = {
            last: () => finished,
            on: (name, listener) => {
                if (name === 'storyFinished') {
                    onFinished = () => {
                        listener();
                        activeDuringRelease = document.activeElement;
                    };
                }
            },
        };

        fireEvent.load(firstIframe);
        finished = [{ storyId: STORY_ID }];
        act(() => { onFinished(); });

        expect(activeDuringRelease).toBe(button);
        expect(second.querySelector('iframe')?.getAttribute('src')).toContain(SECOND_STORY_ID);
    });

    it('leaves focus with a picture that is still playing after an earlier one finished', () => {
        vi.useFakeTimers();
        vi.spyOn(window, 'focus').mockImplementation(() => {});
        const { container, getByRole } = render(
            <div>
                <button type="button">Before frames</button>
                <ScaledScreenFrame storyId={STORY_ID} label="First screen" href={SCREEN_HREF} />
                <ScaledScreenFrame storyId={SECOND_STORY_ID} label="Second screen" href={SCREEN_HREF} />
            </div>,
        );
        getByRole('button', { name: 'Before frames' }).focus();
        const [first, second] = container.querySelectorAll('[data-scaled-screen-frame]');
        fireEvent.load(first.querySelector('iframe'));

        const playing = second.querySelector('iframe');
        playing.contentWindow.__STORYBOOK_ADDONS_CHANNEL__ = { last: () => undefined, on: () => {} };
        fireEvent.load(playing);
        playing.focus();
        fireEvent.blur(window);
        act(() => { vi.advanceTimersByTime(100); });

        expect(document.activeElement).toBe(playing);
    });

    it('starts the next frame when the active frame unmounts', async () => {
        const { container, rerender } = render(
            <div>
                <ScaledScreenFrame storyId={STORY_ID} label="First screen" href={SCREEN_HREF} />
                <ScaledScreenFrame storyId={SECOND_STORY_ID} label="Second screen" />
            </div>,
        );

        const [, secondBefore] = container.querySelectorAll('[data-scaled-screen-frame]');
        expect(secondBefore.querySelector('iframe')?.getAttribute('src')).toBeFalsy();

        rerender(
            <div>
                <ScaledScreenFrame storyId={SECOND_STORY_ID} label="Second screen" />
            </div>,
        );

        await waitFor(() => {
            const secondAfter = container.querySelector('[data-scaled-screen-frame]');
            expect(secondAfter.querySelector('iframe')?.getAttribute('src')).toContain(SECOND_STORY_ID);
        });
    });

    it('gives up its turn after the safety timeout if a story never finishes', () => {
        vi.useFakeTimers();

        const { container } = render(
            <div>
                <ScaledScreenFrame storyId={STORY_ID} label="First screen" href={SCREEN_HREF} />
                <ScaledScreenFrame storyId={SECOND_STORY_ID} label="Second screen" />
            </div>,
        );

        const [first, second] = container.querySelectorAll('[data-scaled-screen-frame]');
        const firstIframe = first.querySelector('iframe');
        firstIframe.contentWindow.__STORYBOOK_ADDONS_CHANNEL__ = {
            last: () => undefined,
            on: () => {},
        };
        fireEvent.load(firstIframe);
        expect(second.querySelector('iframe')?.getAttribute('src')).toBeFalsy();

        act(() => {
            vi.advanceTimersByTime(TURN_TIMEOUT_MS);
        });

        expect(second.querySelector('iframe')?.getAttribute('src')).toContain(SECOND_STORY_ID);
    });

    it('leaves focus with a story that is still playing when its turn times out', () => {
        vi.useFakeTimers();
        vi.spyOn(window, 'focus').mockImplementation(() => {});
        const { container, getByRole } = render(
            <div>
                <button type="button">Before frame</button>
                <ScaledScreenFrame storyId={STORY_ID} label="First screen" href={SCREEN_HREF} />
            </div>,
        );
        const button = getByRole('button', { name: 'Before frame' });
        const iframe = container.querySelector('iframe');
        let onFinished;
        iframe.contentWindow.__STORYBOOK_ADDONS_CHANNEL__ = {
            last: () => undefined,
            on: (name, listener) => { onFinished = listener; },
        };
        button.focus();
        fireEvent.load(iframe);
        iframe.focus();

        act(() => { vi.advanceTimersByTime(TURN_TIMEOUT_MS); });
        expect(document.activeElement).toBe(iframe);

        act(() => { onFinished(); });
        expect(document.activeElement).toBe(button);
    });

    it('waits for a new turn when the story changes away and back', () => {
        const page = (secondStoryId) => (
            <div>
                <ScaledScreenFrame storyId="first--story" label="First screen" />
                <ScaledScreenFrame storyId={secondStoryId} label="Second screen" />
            </div>
        );
        const { container, rerender } = render(page(STORY_ID));
        const [first, second] = container.querySelectorAll('[data-scaled-screen-frame]');
        fireEvent.load(first.querySelector('iframe'));
        expect(second.querySelector('iframe')).not.toBeNull();

        const third = render(<ScaledScreenFrame storyId="third--story" label="Third screen" />);
        rerender(page(SECOND_STORY_ID));
        expect(third.container.querySelector('iframe')).not.toBeNull();
        expect(second.querySelector('iframe')).toBeNull();
        rerender(page(STORY_ID));
        expect(second.querySelector('iframe')).toBeNull();
    });

    it('releases the turn after load when no Storybook channel is reachable or storyFinished already fired', () => {
        const { container, unmount } = render(
            <div>
                <ScaledScreenFrame storyId={STORY_ID} label="First screen" href={SCREEN_HREF} />
                <ScaledScreenFrame storyId={SECOND_STORY_ID} label="Second screen" />
            </div>,
        );

        const [first, second] = container.querySelectorAll('[data-scaled-screen-frame]');
        fireEvent.load(first.querySelector('iframe'));
        expect(second.querySelector('iframe')?.getAttribute('src')).toContain(SECOND_STORY_ID);
        unmount();

        const secondRun = render(
            <div>
                <ScaledScreenFrame storyId={STORY_ID} label="First screen" href={SCREEN_HREF} />
                <ScaledScreenFrame storyId={SECOND_STORY_ID} label="Second screen" />
            </div>,
        );
        const [firstPre, secondPre] = secondRun.container.querySelectorAll('[data-scaled-screen-frame]');
        const preIframe = firstPre.querySelector('iframe');
        preIframe.contentWindow.__STORYBOOK_ADDONS_CHANNEL__ = {
            last: () => [{ storyId: STORY_ID }],
            on: () => {},
        };
        fireEvent.load(preIframe);
        expect(secondPre.querySelector('iframe')?.getAttribute('src')).toContain(SECOND_STORY_ID);
    });
});
