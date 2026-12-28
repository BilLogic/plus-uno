import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Field from './Field';

afterEach(cleanup);

/** Stands in for a control PLUS has no field for. */
const Box = (props) => <div role="listbox" tabIndex={0} {...props} />;

describe('Field', () => {
    it('names and describes its control', () => {
        render(<Field label="Students" caption="Pick one or more"><Box /></Field>);
        const box = screen.getByRole('listbox', { name: 'Students' });
        expect(box).toHaveAccessibleDescription('Pick one or more');
    });

    it('marks the control invalid and required, and announces the error', () => {
        render(<Field label="Students" errorMessage="Pick a student" invalid required><Box /></Field>);
        const box = screen.getByRole('listbox');
        expect(box).toHaveAttribute('aria-invalid', 'true');
        expect(box).toHaveAttribute('aria-required', 'true');
        expect(screen.getByRole('alert')).toHaveTextContent('Pick a student');
    });

    it('focuses the control when its label is pressed', async () => {
        const user = userEvent.setup();
        render(<Field label="Students"><Box /></Field>);
        await user.click(screen.getByText('Students'));
        expect(screen.getByRole('listbox')).toHaveFocus();
    });

    it('keeps the control’s own description and passes the wiring to a function child', () => {
        render(
            <>
                <span id="more">Sorted by name</span>
                <Field label="Students" caption="Pick one"><Box aria-describedby="more" /></Field>
                <Field label="Rooms">{(wiring) => <div><Box {...wiring} /></div>}</Field>
            </>,
        );
        expect(screen.getByRole('listbox', { name: 'Students' })).toHaveAccessibleDescription('Sorted by name Pick one');
        expect(screen.getByRole('listbox', { name: 'Rooms' })).toBeInTheDocument();
    });

    it('keeps what the child set for itself when the field sets nothing', () => {
        render(<Field label="Rooms"><button type="button" disabled aria-required="true">Pick</button></Field>);
        const control = screen.getByRole('button');
        expect(control).toBeDisabled();
        expect(control).toHaveAttribute('aria-required', 'true');
    });
});
