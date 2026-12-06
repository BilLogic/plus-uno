import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import LoginKeyFlows, { KEY_FLOWS } from './LoginKeyFlows.jsx';
import LoginOverview from './LoginOverview.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Login › LoginOverview', () => {
    it('renders the overview with screens, parts, and declared patterns', () => {
        render(<LoginOverview />);

        expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Screens' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Flow-local parts' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Patterns' })).toBeInTheDocument();

        expect(screen.getByText('Log in')).toBeInTheDocument();
        expect(screen.getByText('Before you start')).toBeInTheDocument();
        expect(screen.getByText('Try a demo')).toBeInTheDocument();
        expect(screen.getByText('Login shell')).toBeInTheDocument();
        expect(screen.getByText('Log in card')).toBeInTheDocument();
    });
});

describe('Flows › Login › LoginKeyFlows', () => {
    it('renders all key flows walks pointing at Journey stories', () => {
        render(<LoginKeyFlows />);

        expect(screen.getByRole('heading', { level: 1, name: 'Key flows' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Walks' })).toBeInTheDocument();

        for (const flow of KEY_FLOWS) {
            expect(screen.getByText(flow.title)).toBeInTheDocument();
            expect(screen.getByText(flow.description)).toBeInTheDocument();
            const link = screen.getByRole('link', { name: `Open ${flow.title} in Journey` });
            expect(link).toBeInTheDocument();
            expect(link).toHaveAttribute('href', `./?path=/story/${flow.storyId}`);
        }
    });
});
