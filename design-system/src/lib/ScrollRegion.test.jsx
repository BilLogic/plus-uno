import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScrollRegion } from './ScrollRegion';

describe('ScrollRegion', () => {
    let size;
    let observers;

    beforeEach(() => {
        size = { scrollWidth: 100, clientWidth: 100, scrollHeight: 400, clientHeight: 100 };
        observers = [];
        for (const name of Object.keys(size)) {
            vi.spyOn(HTMLElement.prototype, name, 'get').mockImplementation(() => size[name]);
        }
        vi.stubGlobal('ResizeObserver', class {
            constructor(callback) { this.callback = callback; observers.push(this); }
            observe() {}
            unobserve() {}
            disconnect() {}
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    // ui-sdk measures when the browser reports a size, first after the element mounts.
    const report = () => act(() => observers.forEach((observer) => observer.callback([])));
    const region = () => screen.getByTestId('region');

    it('is a tab stop while it scrolls and holds no control', () => {
        render(<ScrollRegion data-testid="region"><p>Long text</p></ScrollRegion>);
        report();
        expect(region()).toHaveAttribute('tabindex', '0');
    });

    it('is no tab stop when Tab can reach a control inside it', () => {
        render(<ScrollRegion data-testid="region"><button type="button">Go</button></ScrollRegion>);
        report();
        expect(region().tabIndex).toBe(-1);
    });

    it('is no tab stop while everything fits', () => {
        size.scrollHeight = 100;
        render(<ScrollRegion data-testid="region"><p>Short</p></ScrollRegion>);
        report();
        expect(region().tabIndex).toBe(-1);
    });

    it('takes `scrollingProps` only while it scrolls', async () => {
        render(<ScrollRegion data-testid="region" scrollingProps={{ role: 'region', 'aria-label': 'Notes' }}><p>Text</p></ScrollRegion>);
        report();
        expect(screen.getByRole('region', { name: 'Notes' })).toBe(region());
        size.scrollHeight = 100;
        report();
        await waitFor(() => expect(region()).not.toHaveAttribute('role'));
        expect(region()).not.toHaveAttribute('aria-label');
    });

    it('keeps its own tab stop beside its controls with `ownTabStop`, only while it scrolls', async () => {
        render(<ScrollRegion ownTabStop data-testid="region"><button type="button">Go</button></ScrollRegion>);
        report();
        await waitFor(() => expect(region().tabIndex).toBe(0));
        size.scrollHeight = 100;
        report();
        await waitFor(() => expect(region().tabIndex).toBe(-1));
    });

    it('renders its own element, leaves overflow to its class, and passes its ref and props on', () => {
        const ref = React.createRef();
        render(<ScrollRegion as="main" ref={ref} data-testid="region" className="mine" style={{ maxHeight: '200px' }} />);
        expect(ref.current).toBe(region());
        expect(region().tagName).toBe('MAIN');
        expect(region()).toHaveClass('mine');
        expect(region().style.overflow).toBe('');
        expect(region().style.scrollbarWidth ?? '').toBe('');
        expect(region().style.maxHeight).toBe('200px');
    });
});
