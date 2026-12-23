import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it } from 'vitest';
import { Frame, Page } from '@/components';

afterEach(cleanup);

describe('Frame, for an agent', () => {
    it('is listed as the page layout, which opens and closes the sidebar and panel', () => {
        render(<Frame><Page title="Sessions"><p>Body</p></Page></Frame>);
        const entry = createAgent().snapshot().find((c) => c.component === 'frame');
        expect(entry?.label).toBe('Page layout');
    });

    it('gives a screen reader no new name', () => {
        render(<Frame><Page title="Sessions"><p>Body</p></Page></Frame>);
        expect(screen.getByText('Page layout').closest('[hidden]')).toBeTruthy();
        expect(screen.queryByRole('generic', { name: 'Page layout' })).toBeNull();
    });
});
