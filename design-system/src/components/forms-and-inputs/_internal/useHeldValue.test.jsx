import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import Cascader from '../Cascader';
import DatePicker from '../DatePicker';

afterEach(cleanup);

const UNITS = [{ label: 'Math', value: 'math', children: [{ label: 'Algebra', value: 'algebra' }] }];
const field = () => screen.getByRole('combobox').value;

describe('a page that stops passing a value', () => {
    it('clears a Cascader', () => {
        const { rerender } = render(<Cascader label="Unit" options={UNITS} value={['math', 'algebra']} />);
        expect(field()).toBe('Math / Algebra');
        rerender(<Cascader label="Unit" options={UNITS} />);
        expect(field()).toBe('');
        rerender(<Cascader label="Unit" options={UNITS} value={null} />);
        expect(field()).toBe('');
    });

    it('leaves a DatePicker on the last one', () => {
        const { rerender } = render(<DatePicker aria-label="Date" value="2026-10-21" />);
        rerender(<DatePicker aria-label="Date" />);
        expect(field()).toBe('10/21/2026');
    });
});
