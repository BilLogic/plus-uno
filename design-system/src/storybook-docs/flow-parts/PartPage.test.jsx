import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { GapRow, PartAnatomy, PartPage } from './PartPage.jsx';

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
                component={() => <div>Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    builtFrom: { components: ['Button'], templates: ['Card'], patterns: ['Forms'] },
                    whereUsed: ['Log in'],
                    states: ['Default'],
                    props: [{ name: 'testProp', type: 'string', required: true, defaultValue: 'val', description: 'A test prop' }],
                }}
                anatomy={[{ label: 'Main container', selector: 'div', component: 'Card', description: 'Holds content' }]}
                rules={['A rule for testing.']}
                stateRenders={{ Default: <div>Default state render</div> }}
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

        // Anatomy marker and legend
        expect(screen.getByRole('img', { name: 'Marker 1: Main container' })).toBeInTheDocument();
        expect(screen.getByRole('list', { name: 'Anatomy legend' })).toBeInTheDocument();

        // Built from tags
        expect(screen.getByText('Button')).toBeInTheDocument();
        expect(screen.getByText('Card')).toBeInTheDocument();
        expect(screen.getByText('Forms')).toBeInTheDocument();

        // Where used tags
        expect(screen.getByText('Log in')).toBeInTheDocument();

        // States and props
        expect(screen.getByText('Default state render')).toBeInTheDocument();
        expect(screen.getByText('testProp')).toBeInTheDocument();

        // Rules
        expect(screen.getByText('A rule for testing.')).toBeInTheDocument();
    });

    it('renders gap rows when blocks have no declared items', () => {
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
                    props: [],
                }}
            />,
        );

        expect(screen.getByText('No anatomy declared')).toBeInTheDocument();
        expect(screen.getByText('No components or patterns declared')).toBeInTheDocument();
        expect(screen.getByText('No screens use this part')).toBeInTheDocument();
        expect(screen.getByText('No states declared')).toBeInTheDocument();
        expect(screen.getByText('No rules declared')).toBeInTheDocument();
    });
});
