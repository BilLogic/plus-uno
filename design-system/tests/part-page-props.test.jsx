import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PartProperties } from '../src/storybook-docs/flow-parts/PartPage.jsx';

describe('PartProperties', () => {
    it('displays prop type, default, required, and description from computed.props in FLOW_PARTS_DATA', () => {
        const computedProps = [
            {
                name: 'status',
                type: 'enum',
                required: true,
                default: "'ready'",
                description: 'Status of the card',
            },
            {
                name: 'asOf',
                type: 'string',
                required: false,
                default: null,
                description: 'As of note',
            },
        ];

        render(<PartProperties props={computedProps} />);

        expect(screen.getByText('status')).toBeInTheDocument();
        expect(screen.getByText('enum (required)')).toBeInTheDocument();
        expect(screen.getByText("'ready'")).toBeInTheDocument();
        expect(screen.getByText('Status of the card')).toBeInTheDocument();

        expect(screen.getByText('asOf')).toBeInTheDocument();
        expect(screen.getByText('string')).toBeInTheDocument();
        expect(screen.getByText('As of note')).toBeInTheDocument();
    });

    it('shows GapRow when props array is empty', () => {
        render(<PartProperties props={[]} />);
        expect(screen.getByText('No properties declared')).toBeInTheDocument();
    });
});
