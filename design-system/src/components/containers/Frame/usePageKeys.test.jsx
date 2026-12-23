import React, { useRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { setPlatform } from '@ui-sdk/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { usePageKeys } from './usePageKeys';

const Page = () => {
    const page = useRef(null);
    usePageKeys(page, useRef(null), false);
    return <div ref={page} data-testid="page" />;
};

const open = (height) => {
    render(<Page />);
    const page = screen.getByTestId('page');
    vi.spyOn(page, 'clientHeight', 'get').mockReturnValue(height);
    vi.spyOn(page, 'scrollHeight', 'get').mockReturnValue(5000);
    return page;
};

/** Chrome's own distances: `Frame.stories.jsx` holds them to the browser it runs in, one system at a time. */
describe('usePageKeys goes as far as the browser on each system', () => {
    afterEach(() => vi.restoreAllMocks());

    it.each([
        ['apple', 900, 860],
        ['apple', 200, 175],
        ['other', 900, 787.5],
        ['other', 200, 175],
    ])('on %s, a page %i high moves %i', (system, height, step) => {
        setPlatform(system);
        const page = open(height);
        fireEvent.keyDown(document.body, { key: 'PageDown' });
        expect(page.scrollTop).toBeCloseTo(step, 0);
    });
});
