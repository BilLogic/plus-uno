import React, { useState } from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { Fieldset } from '@/components';
import OneTimeCode from './OneTimeCode';

const getBoxes = (container) =>
    Array.from(container.querySelectorAll('.plus-one-time-code__box')).map((el) => el.textContent);

describe('OneTimeCode', () => {
    it('renders a single textbox named by its label', () => {
        render(<OneTimeCode label="Code" />);

        expect(screen.getAllByRole('textbox')).toHaveLength(1);
        expect(screen.getByRole('textbox', { name: 'Code' })).toBeInTheDocument();
    });

    it('fills boxes in order, ignores letters, and calls onValueChange and onValueCommit', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const onValueCommit = vi.fn();
        const { container } = render(
            <OneTimeCode
                label="Code"
                onValueChange={onValueChange}
                onValueCommit={onValueCommit}
            />,
        );

        const input = screen.getByRole('textbox', { name: 'Code' });
        await user.type(input, '4a8b2913');

        expect(getBoxes(container)).toEqual(['4', '8', '2', '9', '1', '3']);
        expect(onValueChange.mock.calls.map(([val]) => val)).toEqual([
            '4',
            '48',
            '482',
            '4829',
            '48291',
            '482913',
        ]);
        expect(onValueCommit).toHaveBeenCalledTimes(1);
        expect(onValueCommit.mock.calls[0][0]).toBe('482913');
    });

    it('handles Backspace on the last digit and accepts the next digit there', async () => {
        const user = userEvent.setup();
        const { container } = render(<OneTimeCode label="Code" defaultValue="482" />);
        const input = screen.getByRole('textbox', { name: 'Code' });

        await user.click(input);
        await user.keyboard('{Backspace}');
        expect(getBoxes(container)).toEqual(['4', '8', '', '', '', '']);

        await user.keyboard('7');
        expect(getBoxes(container)).toEqual(['4', '8', '7', '', '', '']);
    });

    it('strips dashes when pasting a code', async () => {
        const user = userEvent.setup();
        const onValueCommit = vi.fn();
        const { container } = render(<OneTimeCode label="Code" onValueCommit={onValueCommit} />);
        const input = screen.getByRole('textbox', { name: 'Code' });

        await user.click(input);
        await user.paste('482-913');

        expect(getBoxes(container)).toEqual(['4', '8', '2', '9', '1', '3']);
        expect(onValueCommit).toHaveBeenCalledWith('482913', expect.anything());
    });

    it('replaces a digit after moving back with ArrowLeft', async () => {
        const user = userEvent.setup();
        const { container } = render(<OneTimeCode label="Code" />);
        const input = screen.getByRole('textbox', { name: 'Code' });

        await user.type(input, '482');
        await user.keyboard('{ArrowLeft}5');

        expect(getBoxes(container)).toEqual(['4', '8', '5', '', '', '']);
    });

    it('sets autocomplete, inputmode, and maxlength attributes', () => {
        render(<OneTimeCode label="Code" />);
        const input = screen.getByRole('textbox', { name: 'Code' });

        expect(input).toHaveAttribute('autocomplete', 'one-time-code');
        expect(input).toHaveAttribute('inputmode', 'numeric');
        expect(input).toHaveAttribute('maxlength', '6');
    });

    it('renders two groups with one dash for 6 digits, and one group with no dash for 4 digits', () => {
        const { container, rerender } = render(<OneTimeCode label="Code" maxLength={6} />);

        expect(container.querySelectorAll('.plus-one-time-code__group')).toHaveLength(2);
        expect(container.querySelectorAll('.plus-one-time-code__dash')).toHaveLength(1);
        expect(container.querySelectorAll('.plus-one-time-code__box')).toHaveLength(6);

        rerender(<OneTimeCode label="Code" maxLength={4} />);

        expect(container.querySelectorAll('.plus-one-time-code__group')).toHaveLength(1);
        expect(container.querySelectorAll('.plus-one-time-code__dash')).toHaveLength(0);
        expect(container.querySelectorAll('.plus-one-time-code__box')).toHaveLength(4);
    });

    it('names the input via visible label, hidden label, or aria-label', () => {
        const { rerender } = render(<OneTimeCode label="Code" />);
        expect(screen.getByRole('textbox', { name: 'Code' })).toBeInTheDocument();

        rerender(<OneTimeCode label="Code" isLabelHidden />);
        expect(screen.getByRole('textbox', { name: 'Code' })).toBeInTheDocument();

        rerender(<OneTimeCode aria-label="Code" />);
        expect(screen.getByRole('textbox', { name: 'Code' })).toBeInTheDocument();
    });

    it('submits under name in FormData and restores defaultValue on form reset', async () => {
        const user = userEvent.setup();
        let submittedValue = null;
        const { container } = render(
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    submittedValue = new FormData(event.currentTarget).get('otp');
                }}
            >
                <OneTimeCode label="Code" name="otp" defaultValue="123456" />
                <button type="submit">Submit</button>
                <button type="reset">Reset</button>
            </form>,
        );

        const input = screen.getByRole('textbox', { name: 'Code' });
        await user.click(input);
        await user.keyboard('{Backspace}9');
        expect(getBoxes(container)).toEqual(['1', '2', '3', '4', '5', '9']);

        await user.click(screen.getByRole('button', { name: 'Submit' }));
        expect(submittedValue).toBe('123459');

        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(getBoxes(container)).toEqual(['1', '2', '3', '4', '5', '6']);
    });

    it('blocks submit when required and empty, shows alert, and clears on typing', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn((event) => event.preventDefault());
        render(
            <form onSubmit={onSubmit}>
                <OneTimeCode label="Code" required />
                <button type="submit">Continue</button>
            </form>,
        );

        await user.click(screen.getByRole('button', { name: 'Continue' }));

        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByRole('alert')).toHaveTextContent('Enter all 6 digits.');

        const input = screen.getByRole('textbox', { name: 'Code' });
        await user.type(input, '4');

        await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    });

    it('sets aria-invalid and appends error alert id to caller aria-describedby', () => {
        render(
            <>
                <span id="extra-hint">Sent to your email.</span>
                <OneTimeCode
                    label="Code"
                    invalid
                    errorMessage="That code did not work."
                    aria-describedby="extra-hint"
                />
            </>,
        );

        const input = screen.getByRole('textbox', { name: 'Code' });
        const alert = screen.getByRole('alert');

        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(alert).toHaveTextContent('That code did not work.');
        expect(input.getAttribute('aria-describedby')).toContain('extra-hint');
        expect(input.getAttribute('aria-describedby')).toContain(alert.id);
    });

    it('ignores typing and omits FormData entry when disabled', async () => {
        const user = userEvent.setup();
        let submitted = 'unset';
        const { container } = render(
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    submitted = new FormData(event.currentTarget).get('otp');
                }}
            >
                <OneTimeCode label="Code" name="otp" defaultValue="123456" disabled />
                <button type="submit">Submit</button>
            </form>,
        );

        const input = screen.getByRole('textbox', { name: 'Code' });
        expect(input).toBeDisabled();

        await user.type(input, '{Backspace}9');
        expect(getBoxes(container)).toEqual(['1', '2', '3', '4', '5', '6']);

        await user.click(screen.getByRole('button', { name: 'Submit' }));
        expect(submitted).toBeNull();
    });

    it('is disabled by an enclosing Fieldset', () => {
        const { container } = render(
            <Fieldset legend="Verification" disabled>
                <OneTimeCode label="Code" />
            </Fieldset>,
        );

        const input = screen.getByRole('textbox', { name: 'Code' });
        expect(input).toBeDisabled();
        expect(container.querySelector('.plus-one-time-code__boxes')).toHaveAttribute('data-disabled');
    });

    it('keeps digits and focus, ignores typing, sets aria-busy, and shows Checking when isLoading', async () => {
        const user = userEvent.setup();
        const { container, rerender } = render(<OneTimeCode label="Code" defaultValue="482913" />);
        const input = screen.getByRole('textbox', { name: 'Code' });

        await user.click(input);
        expect(input).toHaveFocus();

        rerender(<OneTimeCode label="Code" defaultValue="482913" isLoading />);

        expect(input).toHaveFocus();
        expect(input).toHaveAttribute('aria-busy', 'true');
        expect(screen.getByRole('status')).toHaveTextContent('Checking');

        await user.type(input, '{Backspace}9');
        expect(getBoxes(container)).toEqual(['4', '8', '2', '9', '1', '3']);
    });

    it('refuses edits when controlled and parent does not update value', async () => {
        const user = userEvent.setup();
        const { container } = render(<OneTimeCode label="Code" value="48" />);
        const input = screen.getByRole('textbox', { name: 'Code' });

        await user.type(input, '9');
        expect(getBoxes(container)).toEqual(['4', '8', '', '', '', '']);
    });

    it('tells agents how many digits show, not how many characters were passed', () => {
        const agent = createAgent();
        render(<OneTimeCode label="Code" defaultValue="482-9" />);
        expect(agent.snapshot().find((entry) => entry.component === 'one-time-code').entered).toBe(4);
    });

    it('lists its agent layer by the visible label, which is on the page once', () => {
        const agent = createAgent();
        render(<OneTimeCode label="Verification code" labelMarker="required" required />);
        expect(agent.snapshot().find((entry) => entry.component === 'one-time-code')?.label).toBe('Verification code');
        expect(screen.getAllByText('Verification code')).toHaveLength(1);
        expect(screen.getByRole('textbox', { name: 'Verification code' })).toBeInTheDocument();
    });

    it.each([['no visible label', undefined], ['a visible label too', 'Code']])('lists its agent layer by its aria-label, which names the input, with %s', (_, label) => {
        const agent = createAgent();
        render(<OneTimeCode label={label} aria-label="Verification code" />);
        expect(screen.getByRole('textbox', { name: 'Verification code' })).toBeInTheDocument();
        expect(agent.snapshot().find((entry) => entry.component === 'one-time-code')?.label).toBe('Verification code');
    });

    it('exposes agent state without leaking digits and blocks actions while loading', async () => {
        const agent = createAgent();

        const ControlledWrapper = ({ loading = false }) => {
            const [code, setCode] = useState('');
            return (
                <OneTimeCode
                    label="Code"
                    value={code}
                    onValueChange={setCode}
                    required
                    isLoading={loading}
                />
            );
        };

        const { container, rerender } = render(<ControlledWrapper />);

        const initialSnapshot = agent.snapshot();
        const otcEntry = initialSnapshot.find((entry) => entry.component === 'one-time-code');
        const sdkEntry = initialSnapshot.find((entry) => entry.component === 'otp-input');

        expect(otcEntry).toBeDefined();
        expect(otcEntry).toMatchObject({
            field: 'Code',
            length: 6,
            entered: 0,
            required: true,
            invalid: false,
            isLoading: false,
        });
        expect(sdkEntry).toBeDefined();
        expect(sdkEntry.label).toBe('Code');

        await act(async () => {
            await agent.act({
                steps: [{ ref: 'Code', action: 'setValue', args: ['482913'] }],
            });
        });

        expect(getBoxes(container)).toEqual(['4', '8', '2', '9', '1', '3']);

        const filledSnapshot = agent.snapshot();
        expect(JSON.stringify(filledSnapshot)).not.toContain('482913');
        expect(filledSnapshot.find((entry) => entry.component === 'one-time-code').entered).toBe(6);

        rerender(<ControlledWrapper loading />);

        const loadingSnapshot = agent.snapshot();
        const loadingSdkEntry = loadingSnapshot.find((entry) => entry.component === 'otp-input');
        expect(loadingSdkEntry.actions).toEqual([]);
        expect(loadingSnapshot.find((entry) => entry.component === 'one-time-code').isLoading).toBe(true);
    });
});
