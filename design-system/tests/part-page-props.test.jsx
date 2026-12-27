import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PartPage } from '../src/storybook-docs/flow-parts/PartPage.jsx';

afterEach(cleanup);

/** The props table of a Screens Part page, read from flow-parts.json as the docs read it. */
const rowFor = (area, part, prop) => {
    render(<PartPage flow={area} part={part} component={() => <div />} stories={{}} />);
    const table = within(screen.getByTestId('part-properties'));
    return within(table.getByRole('rowheader', { name: new RegExp(`^${prop}\\b`) }).closest('tr'))
        .getAllByRole('cell').map((cell) => cell.textContent);
};

describe('a Part page’s props table', () => {
    it('shows an enum’s values, the written default and the description', () => {
        expect(rowFor('Admin', 'Schedule', 'defaultView')).toEqual([
            "'week' | 'day' | 'table'", "'week'", 'The view it opens in: week, day or table.',
        ]);
    });

    it('marks a required prop, and gives it no default', () => {
        const [type, value] = rowFor('Admin', 'Schedule', 'now');
        expect(type).toBe('string');
        expect(value).toBe('—');
        expect(screen.getByRole('rowheader', { name: /^now\s*\(required\)$/ })).toBeInTheDocument();
    });
});
