import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import LoginOverview from './LoginOverview.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Login › LoginOverview', () => {
    it('renders the overview with roles, blueprint scenarios, flows, and screens', () => {
        render(<LoginOverview />);

        expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Roles' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Blueprint scenarios' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Screens' })).toBeInTheDocument();

        const flows = document.querySelector('section[aria-labelledby="heading-flows"]');
        const screens = document.querySelector('section[aria-labelledby="heading-screens"]');
        expect(within(flows).getByRole('link', { name: 'Log in' })).toBeInTheDocument();
        expect(within(screens).getByRole('link', { name: 'Log in' })).toBeInTheDocument();
        expect(within(screens).getByRole('link', { name: 'Before you start' })).toBeInTheDocument();
        expect(within(flows).getByRole('link', { name: 'Try a demo' })).toBeInTheDocument();
        expect(within(flows).getByRole('link', { name: 'Accept the tutor agreements' })).toBeInTheDocument();
    });
});
