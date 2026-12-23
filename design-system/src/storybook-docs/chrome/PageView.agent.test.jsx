import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it } from 'vitest';
import { PageView } from './PageView';

afterEach(cleanup);

describe('PageView, for an agent', () => {
    it.each([['with its bar', 'always'], ['with no bar, as when the page fits', undefined]])('is listed by its name while closed, %s', (_, mode) => {
        const { container } = render(<PageView mode={mode}><p>A page</p></PageView>);
        expect(Boolean(container.querySelector('.plus-page-view__bar'))).toBe(mode === 'always');
        const entry = createAgent().snapshot().find((c) => c.component === 'page-view');
        expect(entry?.label).toBe('Full screen preview');
    });

    it('adds nothing a screen reader hears while closed', () => {
        const { container } = render(<PageView mode="always"><p>A page</p></PageView>);
        expect(container.querySelector('[role="dialog"]')).toBeNull();
        const title = [...container.querySelectorAll('span')].find((el) => el.textContent === 'Full screen preview');
        expect(title?.closest('[hidden]')).toBeTruthy();
    });
});
