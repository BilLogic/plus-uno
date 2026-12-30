import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { GapRow, PartPage } from './PartPage.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('PartPage template', () => {
    it('renders the block headings in order, Rules above Anatomy', () => {
        render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div data-testid="mock-container">Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    builtFrom: { components: ['Button'], containers: ['Card'], patterns: ['Forms'] },
                    whereUsed: ['Log in'],
                    states: ['Default'],
                }}
                stories={{
                    Default: {
                        name: 'Default',
                        render: () => <div>Default state render</div>,
                    },
                }}
                anatomy={[{ label: 'Main container', selector: '[data-testid="mock-container"]', component: 'Card', description: 'Holds content' }]}
                rules={['A rule for testing.']}
                shared
            />,
        );

        const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
        expect(headings).toEqual([
            'The part',
            'Rules',
            'Anatomy',
            'Built from',
            'Where used',
            'Properties',
        ]);

        // Tag "Flow-local"
        expect(screen.getByText('Flow-local')).toBeInTheDocument();

        // Anatomy legend
        expect(screen.getByRole('list', { name: 'Anatomy legend' })).toBeInTheDocument();
        expect(screen.getByText('Main container')).toBeInTheDocument();

        // Built from tags
        expect(screen.getByText('Button')).toBeInTheDocument();
        expect(screen.getByText('Card')).toBeInTheDocument();
        expect(screen.getByText('Forms')).toBeInTheDocument();

        // Where used tags
        expect(screen.getByText('Log in')).toBeInTheDocument();

        // States
        expect(screen.getByText('Default state render')).toBeInTheDocument();

        // Rules
        expect(screen.getByText('A rule for testing.')).toBeInTheDocument();
    });

    it('marks a Core Part as "Core component" rather than "Flow-local"', () => {
        render(
            <PartPage
                part="TestCorePart"
                flow="Toolkit"
                component={() => <div>Core Part Component</div>}
                customData={{
                    name: 'Test Core Part',
                    isCore: true,
                    builtFrom: { components: ['TestCorePart'], containers: [], patterns: [] },
                    whereUsed: ['Students'],
                    states: [],
                }}
            />,
        );

        expect(screen.getByText('Core component')).toBeInTheDocument();
        expect(screen.queryByText('Flow-local')).toBeNull();
        expect(screen.getByText('TestCorePart')).toBeInTheDocument();
    });

    it('shows the one state by its story render, and takes a new state from the computed list with no other edits', () => {
        const stories = {
            Default: {
                name: 'Default',
                render: () => <div>Live Default Render</div>,
            },
            CustomState: {
                name: 'Custom state story',
                render: () => <div>Live Custom State Render</div>,
            },
        };

        const { rerender } = render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div>Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    states: ['Default'],
                }}
                stories={stories}
            />,
        );

        expect(screen.getByText('Live Default Render')).toBeInTheDocument();
        expect(screen.queryByRole('combobox', { name: 'State' })).toBeNull();

        // When a new state story is declared in the computed list, it appears with no other edits
        rerender(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div>Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    states: ['Default', 'CustomState'],
                }}
                stories={stories}
            />,
        );

        expect(screen.getByRole('combobox', { name: 'State' })).toBeInTheDocument();
        expect(screen.getByText('Live Default Render')).toBeInTheDocument();
        expect(screen.queryByText('Live Custom State Render')).toBeNull();
    });

    it('shows the states in one canvas with a picker for two or more states, the first one shown', async () => {
        const stories = {
            Default: {
                name: 'Default',
                render: () => <div>Live Default Render</div>,
            },
            CustomState: {
                name: 'Custom state story',
                render: () => <div>Live Custom State Render</div>,
            },
        };

        const { rerender } = render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div>Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    states: ['Default'],
                }}
                stories={stories}
            />,
        );

        expect(screen.queryByRole('combobox', { name: 'State' })).toBeNull();
        expect(screen.getByText('Live Default Render')).toBeInTheDocument();
        expect(screen.queryByText('Live Custom State Render')).toBeNull();

        // When custom state is the active state in the computed list
        rerender(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div>Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    states: ['CustomState', 'Default'],
                }}
                stories={stories}
            />,
        );

        const combobox = screen.getByRole('combobox', { name: 'State' });
        await userEvent.click(combobox);
        expect(await within(document.body).findByRole('option', { name: 'Custom state story' })).toBeInTheDocument();
        expect(screen.getAllByText('Custom state story').length).toBeGreaterThan(0);
        expect(screen.getByText('Live Custom State Render')).toBeInTheDocument();
    });

    it('renders gap rows when blocks have no declared items, with static gap rows without role="status"', () => {
        render(
            <PartPage
                part="EmptyPart"
                flow="Login"
                component={() => <div>Bare Part</div>}
                customData={{
                    name: 'Empty Part',
                    builtFrom: { components: [], containers: [], patterns: [] },
                    whereUsed: [],
                    states: [],
                }}
                shared
            />,
        );

        expect(screen.getByText('No anatomy declared')).toBeInTheDocument();
        expect(screen.getByText('No components or patterns declared')).toBeInTheDocument();
        expect(screen.getByText('No screens use this part')).toBeInTheDocument();
        expect(screen.getByText('Bare Part')).toBeInTheDocument();
        expect(screen.getByText('No properties declared')).toBeInTheDocument();
        expect(screen.getByText('No rules declared')).toBeInTheDocument();

        // GapRow must not have role="status"
        const gapRows = document.querySelectorAll('.plus-docs-gap-row');
        expect(gapRows.length).toBeGreaterThan(0);
        gapRows.forEach((row) => {
            expect(row.getAttribute('role')).not.toBe('status');
        });
    });

    it('renders the properties table from the computed props', () => {
        render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div>Mock</div>}
                customData={{
                    name: 'Test Part',
                    states: [],
                    props: [
                        { name: 'title', type: 'string', required: true, default: null, description: 'The title string' },
                        { name: 'rows', type: 'array', required: false, default: '[]', description: 'The rows' },
                        { name: 'onPick', type: 'func', required: false, default: null, description: '' },
                    ],
                }}
            />,
        );

        const rows = screen.getByTestId('part-properties').querySelectorAll('tbody tr');
        expect([...rows].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
            ['title (required)', 'string', '—', 'The title string'],
            ['rows', 'array', '[]', 'The rows'],
            ['onPick', 'func', '—', '—'],
        ]);
    });

    it('applies fill styling across The part and Anatomy when partWidth="fill"', () => {
        const stories = {
            Default: {
                name: 'Default',
                render: () => <div data-testid="state-element">State render</div>,
            },
        };

        const { rerender, container } = render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div data-testid="live-element">Mock Component</div>}
                partWidth="fill"
                anatomy={[{ label: 'Main container', selector: '[data-testid="live-element"]', component: 'Card' }]}
                customData={{
                    name: 'Test Part',
                    states: ['Default'],
                }}
                stories={stories}
            />,
        );

        const liveFrame = container.querySelector('[data-part-live]');
        expect(liveFrame).toHaveStyle({ display: 'block' });
        expect(liveFrame.firstElementChild).toHaveStyle({ width: '100%' });

        const anatomySection = container.querySelector('section[aria-labelledby="heading-anatomy"]');
        const anatomyFrame = anatomySection.querySelector('div[style*="background-color: var(--ds-surface-sunken)"]');
        expect(anatomyFrame).toHaveStyle({ display: 'block' });

        // When partWidth is omitted, frame defaults to shrink-to-fit center
        rerender(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div data-testid="live-element">Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    states: ['Default'],
                }}
                stories={stories}
            />,
        );

        const liveFrameDefault = container.querySelector('[data-part-live]');
        expect(liveFrameDefault).toHaveStyle({ display: 'flex', justifyContent: 'safe center' });
    });

    it('applies docs isolation classes (docs-story not-prose sb-unstyled) to the live part and anatomy frames', () => {
        const stories = {
            Default: {
                name: 'Default',
                render: () => <div data-testid="state-element">State render</div>,
            },
        };

        const { container } = render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div data-testid="live-element">Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    states: ['Default'],
                }}
                anatomy={[{ label: 'Part', selector: '[data-testid="live-element"]' }]}
                stories={stories}
            />,
        );

        const liveFrame = container.querySelector('[data-part-live]');
        expect(liveFrame).toHaveClass('docs-story', 'not-prose', 'sb-unstyled');

        const anatomySection = container.querySelector('section[aria-labelledby="heading-anatomy"]');
        const anatomyFrame = anatomySection.querySelector('.docs-story');
        expect(anatomyFrame).toHaveClass('docs-story', 'not-prose', 'sb-unstyled');
    });

    it('passes over a heading the description opens on as a question', () => {
        render(<PartPage part="TestPart" flow="Login" customData={{ name: 'Test modal', states: [], description: 'Can’t make it? One Modal for a session the tutor cannot make. More.' }} />);
        expect(screen.getByText('One Modal for a session the tutor cannot make.')).toBeTruthy();
    });

    it('says what the Part is in one sentence under its name', () => {
        render(<PartPage part="TestPart" flow="Login" customData={{ name: 'Test card', states: [], description: 'Test card: the card a tutor reads. It has more to say.' }} />);
        expect(screen.getByText('The card a tutor reads.')).toBeInTheDocument();
        expect(screen.queryByText(/It has more to say/)).toBeNull();
    });
});
