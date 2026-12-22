import { useState } from 'react';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Flag, FlagGroup, FLAG_AUTO_CLOSE_MS, FLAG_APPEARANCES, useFlagQueue } from './Flag';
import { resetSound, unlockAudio } from '@/sound/play';
import { scoreFor } from '@/sound/score';
import { setSoundEnabled } from '@/sound/settings';

/**
 * How long a flag stays. Success and information close themselves after 8 seconds;
 * warning and error stay until the person dismisses them, because they ask
 * for something to be done.
 */
describe('Flag timing', () => {
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); });

    it('waits 8 seconds', () => {
        expect(FLAG_AUTO_CLOSE_MS).toBe(8000);
    });

    it.each(['normal', 'success', 'information'])('closes a %s flag after 8 seconds, not before', (appearance) => {
        const onClose = vi.fn();
        render(<Flag appearance={appearance} title="Saved" open onOpenChange={onClose}>Done.</Flag>);
        act(() => { vi.advanceTimersByTime(FLAG_AUTO_CLOSE_MS - 1); });
        expect(onClose).not.toHaveBeenCalled();
        act(() => { vi.advanceTimersByTime(1); });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it.each(['warning', 'error'])('keeps a %s flag open until it is dismissed', (appearance) => {
        const onClose = vi.fn();
        render(<Flag appearance={appearance} title="Upload failed" open onOpenChange={onClose}>Try again.</Flag>);
        act(() => { vi.advanceTimersByTime(60000); });
        expect(onClose).not.toHaveBeenCalled();
    });

    it('lets a caller set the wait on a flag that closes itself', () => {
        const onClose = vi.fn();
        render(<Flag appearance="success" title="Gone" open onOpenChange={onClose} delay={9000}>x</Flag>);
        act(() => { vi.advanceTimersByTime(8999); });
        expect(onClose).not.toHaveBeenCalled();
        act(() => { vi.advanceTimersByTime(1); });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('never closes a warning or error flag itself, even with autohide', () => {
        const onClose = vi.fn();
        render(<Flag appearance="error" title="Gone" open onOpenChange={onClose} autohide delay={3000}>x</Flag>);
        act(() => { vi.advanceTimersByTime(60000); });
        expect(onClose).not.toHaveBeenCalled();
    });
});

describe('Flag visibility', () => {
    it('renders nothing when open is false', () => {
        render(<Flag title="Saved" open={false} onOpenChange={() => {}}>Done.</Flag>);
        expect(screen.queryByText('Done.')).not.toBeInTheDocument();
    });

    it('shows by default even without an explicit open prop', () => {
        render(<Flag title="Saved" onOpenChange={() => {}}>Done.</Flag>);
        expect(screen.getByText('Done.')).toBeInTheDocument();
    });
});

describe('Flag appearance', () => {
    it('offers the five appearances', () => {
        expect(FLAG_APPEARANCES).toEqual(['normal', 'information', 'warning', 'error', 'success']);
    });

    it.each(FLAG_APPEARANCES)('marks a %s flag with its appearance', (appearance) => {
        render(<Flag appearance={appearance} title="T" autohide={false} data-testid="flag" />);
        expect(screen.getByTestId('flag')).toHaveClass(`plus-flag--${appearance}`);
    });

    it('is normal by default', () => {
        render(<Flag title="T" autohide={false} data-testid="flag" />);
        expect(screen.getByTestId('flag')).toHaveClass('plus-flag--normal');
    });

    it('is bold for every appearance but normal', () => {
        const { rerender } = render(<Flag title="T" autohide={false} data-testid="flag" />);
        expect(screen.getByTestId('flag')).not.toHaveClass('plus-flag--bold');
        for (const appearance of ['information', 'warning', 'error', 'success']) {
            rerender(<Flag appearance={appearance} title="T" autohide={false} data-testid="flag" />);
            expect(screen.getByTestId('flag')).toHaveClass('plus-flag--bold');
        }
    });

    it('needs only a title: the description is optional', () => {
        render(<Flag title="Saved" autohide={false} />);
        expect(screen.getByText('Saved')).toBeInTheDocument();
    });
});

describe('Flag actions and dismiss', () => {
    it('draws actions in order and calls their handlers', () => {
        const first = vi.fn();
        render(
            <Flag title="Upload failed" autohide={false} actions={[{ text: 'Retry', onClick: first }, { text: 'Details', href: '/details' }]}>
                Try again.
            </Flag>,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
        expect(first).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('link', { name: 'Details' })).toHaveAttribute('href', '/details');
    });

    it('leaves the flag up after an action, so an undone change is never committed', () => {
        const onDismiss = vi.fn();
        const onClick = vi.fn();
        render(<Flag title="Archived" timer onOpenChange={onDismiss} actions={[{ text: 'Undo', onClick }]} />);
        fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
        expect(onClick.mock.calls[0][0].type).toBe('click');
        expect(onDismiss).not.toHaveBeenCalled();
    });

    it.each(['normal', 'success'])('runs an action once while it is still working, on a %s flag', async (appearance) => {
        vi.useFakeTimers();
        try {
            let finish;
            const onClick = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
            const onDismiss = vi.fn();
            render(<Flag appearance={appearance} defaultExpanded title="Archived" delay={1000} onOpenChange={onDismiss} actions={[{ text: 'Undo', onClick }]} />);
            const undo = screen.getByRole('button', { name: 'Undo' });
            fireEvent.click(undo);
            fireEvent.click(undo);
            expect(onClick).toHaveBeenCalledTimes(1);
            expect(undo).toHaveAttribute('aria-busy', 'true');
            act(() => { vi.advanceTimersByTime(3000); });
            expect(onDismiss).not.toHaveBeenCalled();
            await act(async () => { finish(); });
            expect(undo).not.toHaveAttribute('aria-busy');
            fireEvent.click(undo);
            expect(onClick).toHaveBeenCalledTimes(2);
        } finally {
            vi.useRealTimers();
        }
    });

    it('shows a bold action working with the Button spinner', async () => {
        let finish;
        render(<Flag appearance="success" defaultExpanded title="Archived" actions={[{ text: 'Undo', onClick: () => new Promise((resolve) => { finish = resolve; }) }]} />);
        const undo = screen.getByRole('button', { name: 'Undo' });
        fireEvent.click(undo);
        expect(undo).toHaveClass('plus-btn--loading');
        expect(undo).toBeEnabled();
        await act(async () => { finish(); });
        expect(undo).not.toHaveClass('plus-btn--loading');
    });

    it.each(['normal', 'success'])('tells the page when an action fails, on a %s flag', async (appearance) => {
        const report = vi.spyOn(globalThis, 'reportError').mockImplementation(() => {});
        try {
            const failure = new Error('offline');
            render(<Flag appearance={appearance} defaultExpanded title="Archived" actions={[{ text: 'Undo', onClick: () => Promise.reject(failure) }]} />);
            await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Undo' })); });
            expect(report).toHaveBeenCalledWith(failure);
        } finally {
            report.mockRestore();
        }
    });

    it('labels the dismiss control "Dismiss" and calls onOpenChange', () => {
        const onDismiss = vi.fn();
        render(<Flag title="T" autohide={false} onOpenChange={onDismiss} />);
        fireEvent.click(screen.getByRole('button', { name: 'Dismiss flag' }));
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it.each(['information', 'warning', 'error', 'success'])('has no dismiss control on a bold %s flag', (appearance) => {
        render(<Flag appearance={appearance} title="T" autohide={false} actions={[{ text: 'Go' }]}>Body.</Flag>);
        expect(screen.queryByRole('button', { name: 'Dismiss flag' })).not.toBeInTheDocument();
    });

    it('draws an href action as a plain link on a default flag and a link drawn as a Button on a bold one', () => {
        const actions = [{ text: 'Open', href: '/open' }];
        const { unmount } = render(<Flag title="T" autohide={false} actions={actions} />);
        expect(screen.getByRole('link', { name: 'Open' })).not.toHaveClass('plus-btn');
        unmount();
        render(<Flag appearance="information" defaultExpanded title="T" autohide={false} actions={actions} />);
        expect(screen.queryByRole('button', { name: 'Open' })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Open' })).toHaveClass('plus-btn');
    });
});

describe('Flag bold actions', () => {
    it('draws each bold action as a compact PLUS Button, in the order given, and an href action navigates', () => {
        const onClick = vi.fn();
        render(<Flag appearance="warning" defaultExpanded title="T" autohide={false} actions={[{ text: 'Retry', onClick }, { text: 'Details', href: '/details', target: '_blank' }]} />);
        const retry = screen.getByRole('button', { name: 'Retry' });
        const details = screen.getByRole('link', { name: 'Details' });
        expect(retry.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(retry).toHaveTextContent('Retry');
        expect(retry).toHaveClass('plus-btn', 'plus-btn--compact');
        fireEvent.click(retry);
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(details).toHaveTextContent('Details');
        expect(details).toHaveClass('plus-btn', 'plus-btn--compact');
        expect(details).toHaveAttribute('href', '/details');
        expect(details).toHaveAttribute('target', '_blank');
    });

    it('keeps link actions plain on a normal flag', () => {
        render(<Flag title="T" autohide={false} actions={[{ text: 'Open', href: '/open' }]} />);
        expect(screen.getByRole('link', { name: 'Open' })).not.toHaveClass('plus-btn');
    });
});

describe('Flag icon', () => {
    it('shows the information icon by default and swaps for a status icon name or an element', () => {
        const { container, rerender } = render(<Flag title="T" autohide={false} />);
        expect(container.querySelector('.plus-flag-icon .fa-circle-info')).toBeInTheDocument();
        rerender(<Flag title="T" autohide={false} icon="circle-check" />);
        expect(container.querySelector('.plus-flag-icon .fa-circle-check')).toBeInTheDocument();
        rerender(<Flag title="T" autohide={false} icon={<span data-testid="avatar" />} />);
        expect(screen.getByTestId('avatar')).toBeInTheDocument();
    });

    it('ignores icon on a bold flag', () => {
        const { container } = render(<Flag appearance="error" title="T" autohide={false} icon="circle-check" />);
        expect(container.querySelector('.plus-flag-icon .fa-circle-exclamation')).toBeInTheDocument();
    });
});

describe('Flag expand on bold', () => {
    it('starts a bold flag collapsed and expands to the description and actions', () => {
        render(<Flag appearance="error" title="T" autohide={false} actions={[{ text: 'Retry' }]}>Details here.</Flag>);
        const toggle = screen.getByRole('button', { name: 'Expand' });
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByText('Details here.')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
        fireEvent.click(toggle);
        expect(screen.getByRole('button', { name: 'Collapse' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText('Details here.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    });

    it('can start expanded', () => {
        render(<Flag appearance="error" defaultExpanded title="T" autohide={false}>Details here.</Flag>);
        expect(screen.getByText('Details here.')).toBeInTheDocument();
    });

    it('has no chevron on a bold flag with a title only', () => {
        render(<Flag appearance="information" title="T" autohide={false} />);
        expect(screen.queryByRole('button', { name: 'Expand' })).not.toBeInTheDocument();
    });

    it('has no toggle on a flag that is not bold', () => {
        render(<Flag title="T" autohide={false}>Details here.</Flag>);
        expect(screen.queryByRole('button', { name: 'Expand' })).not.toBeInTheDocument();
        expect(screen.getByText('Details here.')).toBeInTheDocument();
    });
});

describe('FlagGroup', () => {
    it('sits top-end by default', () => {
        render(<FlagGroup data-testid="flags"><span>flag</span></FlagGroup>);
        const group = screen.getByTestId('flags');
        expect(group).toHaveAttribute('data-position', 'top-end');
        expect(group).toHaveAttribute('data-container-position', 'fixed');
    });

    it('takes a logical position as given', () => {
        render(<FlagGroup data-testid="flags" position="top-end"><span>flag</span></FlagGroup>);
        expect(screen.getByTestId('flags')).toHaveAttribute('data-position', 'top-end');
    });
});

describe('Flag timer', () => {
    afterEach(() => { vi.useRealTimers(); });
    const region = () => document.querySelector('.plus-flag').closest('section');
    const bar = () => document.querySelector('.plus-flag-timer .plus-progressbar-fill');

    it('draws the countdown bar only with timer', () => {
        const { rerender } = render(<Flag title="Archived" />);
        expect(bar()).toBeNull();
        expect(document.querySelector('.plus-flag')).not.toHaveClass('plus-flag--timer');
        rerender(<Flag title="Archived" timer />);
        expect(bar()).toBeInTheDocument();
        expect(document.querySelector('.plus-flag')).toHaveClass('plus-flag--timer');
    });

    it('counts only on a flag that closes itself', () => {
        const { rerender } = render(<Flag title="Archived" timer />);
        expect(document.querySelector('.plus-flag-timer')).toHaveAttribute('data-counting', 'true');
        rerender(<Flag title="Archived" timer autohide={false} />);
        expect(document.querySelector('.plus-flag-timer')).not.toHaveAttribute('data-counting');
        rerender(<Flag title="Failed" appearance="error" timer />);
        expect(document.querySelector('.plus-flag-timer')).not.toHaveAttribute('data-counting');
    });

    it('drops a stuck hover when the flag is closed', () => {
        const { rerender } = render(<Flag title="Saved" />);
        fireEvent.pointerEnter(region());
        rerender(<Flag title="Saved" open={false} />);
        rerender(<Flag title="Saved" open />);
        expect(document.querySelector('.plus-flag:not([data-leaving])')).not.toHaveAttribute('data-paused');
    });

    it('keeps a caller handler beside the pause', () => {
        const onMouseEnter = vi.fn();
        render(<Flag title="Saved" onMouseEnter={onMouseEnter} />);
        fireEvent.mouseEnter(document.querySelector('.plus-flag'));
        fireEvent.pointerEnter(region());
        expect(onMouseEnter).toHaveBeenCalled();
        expect(document.querySelector('.plus-flag')).toHaveAttribute('data-paused');
    });

    it('holds every flag in the group while one is hovered, and goes on with the time that was left', () => {
        vi.useFakeTimers();
        const first = vi.fn();
        const second = vi.fn();
        render(<FlagGroup><Flag title="One" delay={1000} onOpenChange={first} /><Flag title="Two" delay={1000} onOpenChange={second} /></FlagGroup>);
        act(() => { vi.advanceTimersByTime(600); });
        fireEvent.pointerEnter(region());
        for (const flag of document.querySelectorAll('.plus-flag')) expect(flag).toHaveAttribute('data-paused');
        act(() => { vi.advanceTimersByTime(5000); });
        expect(first).not.toHaveBeenCalled();
        fireEvent.pointerLeave(region());
        expect(document.querySelector('.plus-flag')).not.toHaveAttribute('data-paused');
        act(() => { vi.advanceTimersByTime(399); });
        expect(first).not.toHaveBeenCalled();
        act(() => { vi.advanceTimersByTime(2); });
        expect(first).toHaveBeenCalledTimes(1);
        expect(second).toHaveBeenCalledTimes(1);
    });

    it('holds while the keyboard is on it, also when the pointer leaves', () => {
        vi.useFakeTimers();
        const onDismiss = vi.fn();
        render(<><button type="button">Page</button><Flag title="Saved" delay={1000} onOpenChange={onDismiss} /></>);
        const flag = document.querySelector('.plus-flag');
        fireEvent.pointerEnter(region());
        fireEvent.keyDown(document.body, { key: 'Tab' });
        act(() => { screen.getByRole('button', { name: 'Dismiss flag' }).focus(); });
        fireEvent.pointerLeave(region());
        expect(flag).toHaveAttribute('data-paused');
        act(() => { vi.advanceTimersByTime(3000); });
        expect(onDismiss).not.toHaveBeenCalled();
        act(() => { screen.getByRole('button', { name: 'Page' }).focus(); });
        act(() => { vi.advanceTimersByTime(1001); });
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('holds while the window is away', () => {
        vi.useFakeTimers();
        const onDismiss = vi.fn();
        render(<Flag title="Saved" delay={1000} onOpenChange={onDismiss} />);
        fireEvent.blur(window);
        act(() => { vi.advanceTimersByTime(5000); });
        expect(onDismiss).not.toHaveBeenCalled();
        fireEvent.focus(window);
        act(() => { vi.advanceTimersByTime(1001); });
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('commits through onOpenChange once when the timer ends', () => {
        vi.useFakeTimers();
        const onDismiss = vi.fn();
        render(<Flag title="Archived" timer delay={1000} onOpenChange={onDismiss} actions={[{ text: 'Undo' }]} />);
        act(() => { vi.advanceTimersByTime(5000); });
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('starts the bar over when the caller keeps a flag whose time ran out', () => {
        vi.useFakeTimers();
        const countdown = { animationName: 'plus-flag-countdown', currentTime: 0 };
        const original = Element.prototype.getAnimations;
        Element.prototype.getAnimations = function getAnimations() {
            return this.matches('.plus-flag-timer') ? [countdown] : [];
        };
        try {
            render(<Flag title="Archived" timer delay={1000} onOpenChange={() => {}} />);
            act(() => { vi.advanceTimersByTime(999); });
            countdown.currentTime = 999;
            act(() => { vi.advanceTimersByTime(1); });
            expect(countdown.currentTime).toBe(0);
        } finally {
            Element.prototype.getAnimations = original;
        }
    });

    it('keeps the countdown under reduced motion', () => {
        render(<Flag title="Archived" timer reducedMotion />);
        expect(bar()).toBeInTheDocument();
        expect(document.querySelector('.plus-flag')).toHaveAttribute('data-reduced', 'true');
    });
});

describe('Flag exit', () => {
    afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

    const Controlled = ({ delay }) => {
        const [shown, setShown] = useState(true);
        return <Flag title="Saved" open={shown} delay={delay} onOpenChange={(open) => !open && setShown(false)}>Done.</Flag>;
    };
    const flagEl = () => document.querySelector('.plus-flag');
    // jsdom runs no CSS animation, so the exit is one the test ends itself.
    const holdExit = () => {
        let end;
        const finished = new Promise((resolve) => { end = resolve; });
        flagEl().getAnimations = () => [{ finished, pending: true, effect: { getComputedTiming: () => ({ endTime: 60000, localTime: 0 }) } }];
        return () => act(async () => end());
    };

    it('flies out when it times out, then is gone', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        render(<Controlled delay={1000} />);
        const endExit = holdExit();
        act(() => { vi.advanceTimersByTime(1000); });
        expect(flagEl()).toHaveAttribute('data-leaving', 'timeout');
        await endExit();
        expect(flagEl()).toBeNull();
    });

    it('fades in place when closed by hand, then is gone', async () => {
        render(<Controlled />);
        const endExit = holdExit();
        fireEvent.click(screen.getByRole('button', { name: 'Dismiss flag' }));
        expect(flagEl()).toHaveAttribute('data-leaving', 'hand');
        await endExit();
        expect(flagEl()).toBeNull();
    });

    it('under reduced motion it is still there right after the trigger, then gone after the fade', async () => {
        vi.stubGlobal('matchMedia', (query) => ({ matches: query.includes('reduce'), addEventListener() {}, removeEventListener() {} }));
        render(<Controlled />);
        const endExit = holdExit();
        fireEvent.click(screen.getByRole('button', { name: 'Dismiss flag' }));
        expect(flagEl()).toBeInTheDocument();
        await endExit();
        expect(flagEl()).toBeNull();
    });
});

describe('Flag closing', () => {
    afterEach(() => { vi.useRealTimers(); });

    it.each([
        ['close-press', () => fireEvent.click(screen.getByRole('button', { name: 'Dismiss flag' }))],
        ['escape-key', () => fireEvent.keyDown(document.querySelector('.plus-flag'), { key: 'Escape' })],
        ['timeout', () => act(() => { vi.advanceTimersByTime(FLAG_AUTO_CLOSE_MS); })],
    ])('tells the caller why: %s', (reason, close) => {
        vi.useFakeTimers();
        const onDismiss = vi.fn();
        render(<Flag title="Saved" onOpenChange={onDismiss} />);
        close();
        expect(onDismiss).toHaveBeenCalledTimes(1);
        expect(onDismiss).toHaveBeenCalledWith(false, expect.objectContaining({ reason }));
    });

    it('does not close a bold flag on Escape', () => {
        const onDismiss = vi.fn();
        render(<Flag appearance="success" title="Saved" onOpenChange={onDismiss} />);
        fireEvent.keyDown(document.querySelector('.plus-flag'), { key: 'Escape' });
        expect(onDismiss).not.toHaveBeenCalled();
    });

    it('stays when the caller keeps it open, and says once that its time ran out', () => {
        vi.useFakeTimers();
        const onDismiss = vi.fn();
        render(<Flag title="Saved" delay={1000} onOpenChange={onDismiss} />);
        act(() => { vi.advanceTimersByTime(5000); });
        expect(onDismiss).toHaveBeenCalledTimes(1);
        expect(document.querySelector('.plus-flag')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Dismiss flag' }));
        expect(onDismiss).toHaveBeenCalledTimes(2);
    });

    it('is not told when the caller closes it, and reports the end of the exit once', async () => {
        const onDismiss = vi.fn();
        const onExited = vi.fn();
        const { container, rerender } = render(<Flag title="Saved" onOpenChange={onDismiss} onExited={onExited} />);
        rerender(<Flag title="Saved" open={false} onOpenChange={onDismiss} onExited={onExited} />);
        await waitFor(() => expect(container).toBeEmptyDOMElement());
        expect(onDismiss).not.toHaveBeenCalled();
        expect(onExited).toHaveBeenCalledTimes(1);
    });
});

describe('Flag keyboard and speech', () => {
    it('F6 moves focus to the newest flag and back', () => {
        const Page = ({ more }) => (
            <>
                <button type="button">Page</button>
                <FlagGroup>{more && <Flag title="Newest" />}<Flag title="First" /></FlagGroup>
            </>
        );
        const { rerender } = render(<Page />);
        rerender(<Page more />);
        const page = screen.getByRole('button', { name: 'Page' });
        act(() => { page.focus(); });
        fireEvent.keyDown(page, { key: 'F6' });
        expect(screen.getByRole('listitem', { name: 'Newest' })).toHaveFocus();
        fireEvent.keyDown(document.activeElement, { key: 'F6' });
        expect(page).toHaveFocus();
    });

    it('is a named, described item in a named region', () => {
        render(<FlagGroup aria-label="Saves"><Flag title="Saved">Done.</Flag></FlagGroup>);
        expect(screen.getByRole('region', { name: 'Saves' })).toBeInTheDocument();
        const flag = screen.getByRole('listitem', { name: 'Saved' });
        expect(flag).toHaveAccessibleDescription('Done.');
        expect(flag).not.toHaveAttribute('aria-live');
    });

    it('hands the group element to a caller ref', () => {
        const ref = { current: null };
        render(<FlagGroup ref={ref}><Flag title="Saved" /></FlagGroup>);
        expect(ref.current).toHaveClass('plus-flag-container');
        expect(ref.current).not.toHaveAttribute('popover');
    });

    it('is a landmark over the page, and a plain group in its flow', () => {
        const { rerender } = render(<FlagGroup><Flag title="Saved" /></FlagGroup>);
        expect(screen.getByRole('region', { name: 'Notifications' })).toBeInTheDocument();
        rerender(<FlagGroup containerPosition="static"><Flag title="Saved" /></FlagGroup>);
        expect(screen.queryByRole('region')).toBeNull();
        expect(screen.getByRole('group', { name: 'Notifications' })).toBeInTheDocument();
    });

    it.each([['error', 'assertive'], ['warning', 'assertive'], ['success', 'polite'], ['normal', 'polite']])('reads a %s flag out once, %s', async (appearance, politeness) => {
        const title = `Spoken ${appearance}`;
        render(<Flag appearance={appearance} title={title} autohide={false} />);
        const spoken = () => [...document.querySelectorAll('[aria-live]')].filter((el) => el.textContent.includes(title));
        await waitFor(() => expect(spoken()).toHaveLength(1));
        expect(spoken()[0]).toHaveAttribute('aria-live', politeness);
    });
});

describe('Flag agent layer', () => {
    const flagIn = (agent) => agent.snapshot().find((entry) => entry.component === 'flag');

    it('tells an agent its name and state, and lets it dismiss', async () => {
        const agent = createAgent();
        const onDismiss = vi.fn();
        render(<Flag title="Notes saved" autohide={false} onOpenChange={onDismiss}>Maya can read them.</Flag>);
        const flag = flagIn(agent);
        expect(flag).toMatchObject({ label: 'Notes saved', appearance: 'normal', expanded: true, paused: false, dismissible: true });
        expect(flag.actions).toEqual(expect.arrayContaining(['dismiss', 'expand', 'collapse']));
        const result = await agent.act({ steps: [{ ref: flag.ref, action: 'dismiss' }] });
        expect(result.ok).toBe(true);
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('opens and closes a bold flag, and cannot dismiss it', async () => {
        const agent = createAgent();
        const onDismiss = vi.fn();
        render(<Flag appearance="error" title="Upload failed" onOpenChange={onDismiss}>Too large.</Flag>);
        const { ref } = flagIn(agent);
        expect(flagIn(agent)).toMatchObject({ expanded: false, dismissible: false });
        await agent.act({ steps: [{ ref, action: 'expand' }] });
        expect(screen.getByText('Too large.')).toBeInTheDocument();
        await agent.act({ steps: [{ ref, action: 'collapse' }] });
        expect(screen.queryByText('Too large.')).not.toBeInTheDocument();
        await agent.act({ steps: [{ ref, action: 'dismiss' }] });
        expect(onDismiss).not.toHaveBeenCalled();
    });
});

describe('useFlagQueue', () => {
    const ids = (flags) => flags.map(({ id }) => id);
    const flag = (id) => ({ id, title: id });

    it('shows the newest up to the cap; the older ones wait and come back', () => {
        const { result } = renderHook(() => useFlagQueue([flag('f1'), flag('f2')], { maxVisible: 2 }));
        expect(ids(result.current.visible)).toEqual(['f2', 'f1']);
        act(() => { result.current.push(flag('f3')); });
        expect(ids(result.current.visible)).toEqual(['f3', 'f2']);
        expect(ids(result.current.queued)).toEqual(['f1']);
        act(() => { result.current.dismiss('f3'); });
        expect(ids(result.current.visible)).toEqual(['f2', 'f1']);
        expect(result.current.queued).toEqual([]);
        act(() => { result.current.clear(); });
        expect(result.current.visible).toEqual([]);
    });

    it('gives a flag an id, and updates one that is already there', () => {
        const { result } = renderHook(() => useFlagQueue());
        let made;
        act(() => { made = result.current.pushBurst([{ title: 'One' }, { title: 'Two' }]); });
        expect(new Set(made).size).toBe(2);
        act(() => { result.current.push({ id: made[0], title: 'One, changed' }); });
        expect(result.current.visible.map(({ title }) => title)).toEqual(['Two', 'One, changed']);
    });

    it('drives a FlagGroup: a dismissed flag leaves, and the one waiting comes up', async () => {
        const Queue = () => {
            const queue = useFlagQueue([flag('f1'), flag('f2'), flag('f3')], { maxVisible: 2 });
            return <FlagGroup flags={queue.visible} onDismiss={queue.dismiss} />;
        };
        render(<Queue />);
        expect(screen.queryByText('f1')).toBeNull();
        fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss flag' })[0]);
        await waitFor(() => expect(screen.queryByText('f3')).toBeNull());
        expect(screen.getAllByRole('listitem').map((el) => el.querySelector('.plus-flag-title').textContent)).toEqual(['f2', 'f1']);
    });
});

/** A stand-in for Web Audio that records every node it starts, as in the sound runtime's tests. */
function fakeAudioContext() {
    const made = [];
    const starts = [];
    const param = (value = 0) => ({ value, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
    const node = (extra = {}) => ({ connect: vi.fn(), start: vi.fn((t) => starts.push(t)), stop: vi.fn(), ...extra });
    class FakeAudioContext {
        constructor() {
            this.currentTime = 1;
            this.sampleRate = 8000;
            this.state = 'running';
            this.destination = node();
            made.push(this);
        }
        resume() { return Promise.resolve(); }
        close() { this.state = 'closed'; }
        createGain() { return node({ gain: param(1) }); }
        createOscillator() { return node({ type: 'sine', frequency: param() }); }
        createBiquadFilter() { return node({ type: 'lowpass', frequency: param(), Q: param() }); }
        createBufferSource() { return node({ buffer: null }); }
        createConvolver() { return node({ buffer: null }); }
        createDynamicsCompressor() {
            return node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
        }
        createBuffer(channels, length) {
            const data = Array.from({ length: channels }, () => new Float32Array(length));
            return { getChannelData: (ch) => data[ch] };
        }
    }
    return { FakeAudioContext, made, starts };
}

/**
 * Flag's enter plays Notify as it lands (its motion registry row): the sound
 * starts at the `spatial.default` spring's 90% time minus Notify's pickup.
 * The tests read what is scheduled, never audio frames.
 */
describe('Flag sound', () => {
    let audio;
    const originalMatchMedia = window.matchMedia;
    const reducedMotion = (matches) => {
        window.matchMedia = vi.fn().mockReturnValue({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    };

    beforeEach(() => {
        resetSound();
        window.localStorage.clear();
        audio = fakeAudioContext();
        window.AudioContext = audio.FakeAudioContext;
        unlockAudio();
        audio.starts.length = 0; // the unlock's silent sample is not the flag's sound
    });
    afterEach(() => {
        resetSound();
        delete window.AudioContext;
        window.matchMedia = originalMatchMedia;
    });

    it('plays once, on enter, not on a re-render', () => {
        reducedMotion(false);
        const { rerender } = render(<Flag title="Saved" />);
        const count = audio.starts.length;
        rerender(<Flag title="Saved again" />);
        expect(audio.starts).toHaveLength(count);
    });

    it('with the setting off, schedules nothing', () => {
        reducedMotion(false);
        setSoundEnabled(false);
        render(<Flag title="Saved" />);
        expect(audio.starts).toHaveLength(0);
    });

    it('with sound={false}, schedules nothing: the app decides when a flag is quiet', () => {
        reducedMotion(false);
        render(<Flag title="Saved" sound={false} />);
        expect(audio.starts).toHaveLength(0);
    });

    it('under reduced motion still requests sound', () => {
        render(<Flag title="Saved" reducedMotion />);
        expect(audio.starts.length).toBeGreaterThan(0);
    });

    it('an empty sound override stays silent', () => {
        render(<Flag title="Saved" sound="" />);
        expect(audio.starts).toHaveLength(0);
    });

    it('an error flag plays Error; the other appearances play Notify', () => {
        reducedMotion(false);
        const toneCount = (token) => scoreFor(token).events.length;
        render(<Flag title="Failed" appearance="error" />);
        expect(audio.starts).toHaveLength(toneCount('error'));
        audio.starts.length = 0;
        render(<Flag title="Saved" appearance="success" />);
        expect(audio.starts).toHaveLength(toneCount('notify'));
        expect(toneCount('error')).not.toBe(toneCount('notify'));
    });

    it('the sound prop names a token', () => {
        reducedMotion(false);
        render(<Flag title="Prompt" sound="prompt" />);
        expect(audio.starts.length).toBe(scoreFor('prompt').events.length);
    });

    it('marks the surface with the reduced value the sound and the enter share', () => {
        reducedMotion(false);
        const flagEl = () => screen.getByText('Saved').closest('.plus-flag');
        const { rerender } = render(<Flag title="Saved" reducedMotion />);
        expect(flagEl()).toHaveAttribute('data-reduced', 'true');
        rerender(<FlagGroup reducedMotion><Flag title="Saved" /></FlagGroup>);
        expect(flagEl()).toHaveAttribute('data-reduced', 'true');
    });

    it('flags that arrive together enter 20 ms apart and sound once', () => {
        reducedMotion(false);
        render(<FlagGroup><Flag title="One" /><Flag title="Two" /></FlagGroup>);
        expect(audio.starts).toHaveLength(scoreFor('notify').events.length);
        expect(screen.getByText('Two').closest('.plus-flag').style.animationDelay).toBe('20ms');
    });

    it('a closed flag plays nothing', () => {
        reducedMotion(false);
        render(<Flag title="Saved" open={false} />);
        expect(audio.starts).toHaveLength(0);
    });
});
