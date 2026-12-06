import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { GapRow, PartPage } from './PartPage.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('PartPage template', () => {
    it('renders all six block headings in order', () => {
        render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div data-testid="mock-container">Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    builtFrom: { components: ['Button'], templates: ['Card'], patterns: ['Forms'] },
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
            />,
        );

        const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
        expect(headings).toEqual([
            'The part',
            'Anatomy',
            'Built from',
            'Where used',
            'States',
            'Rules',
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

    it('renders States block from computed list in order by story name, and adds new states without other edits', () => {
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

        expect(screen.getByText('Default')).toBeInTheDocument();
        expect(screen.getByText('Live Default Render')).toBeInTheDocument();
        expect(screen.queryByText('Custom state story')).toBeNull();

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

        expect(screen.getByText('Custom state story')).toBeInTheDocument();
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
                    builtFrom: { components: [], templates: [], patterns: [] },
                    whereUsed: [],
                    states: [],
                }}
            />,
        );

        expect(screen.getByText('No anatomy declared')).toBeInTheDocument();
        expect(screen.getByText('No components or patterns declared')).toBeInTheDocument();
        expect(screen.getByText('No screens use this part')).toBeInTheDocument();
        expect(screen.getByText('No states declared')).toBeInTheDocument();
        expect(screen.getByText('No properties declared')).toBeInTheDocument();
        expect(screen.getByText('No rules declared')).toBeInTheDocument();

        // GapRow must not have role="status"
        const gapRows = document.querySelectorAll('.plus-docs-gap-row');
        expect(gapRows.length).toBeGreaterThan(0);
        gapRows.forEach((row) => {
            expect(row.getAttribute('role')).not.toBe('status');
        });
    });

    it('renders properties table when component declares props', () => {
        const MockWithProps = () => <div>Mock</div>;
        MockWithProps.propTypes = {
            title: () => {},
            count: () => {},
        };
        MockWithProps.__docgenInfo = {
            props: {
                title: { type: { name: 'string' }, description: 'The title string', defaultValue: { value: "'hello'" } },
                count: { type: { name: 'number' }, description: 'Total count' },
            },
        };

        render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={MockWithProps}
                customData={{
                    name: 'Test Part',
                    states: [],
                }}
            />,
        );

        const propsBlock = screen.getByTestId('part-properties');
        expect(propsBlock).toBeInTheDocument();
        expect(screen.getByText('title')).toBeInTheDocument();
        expect(screen.getByText('The title string')).toBeInTheDocument();
        expect(screen.getByText('count')).toBeInTheDocument();
        expect(screen.getByText('Total count')).toBeInTheDocument();
    });
});
