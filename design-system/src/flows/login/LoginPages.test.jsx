import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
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

        expect(screen.getAllByRole('link', { name: 'Log in' })).toHaveLength(2);
        expect(screen.getByRole('link', { name: 'Before you start' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Try a demo' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Accept the tutor agreements' })).toBeInTheDocument();
    });
});
