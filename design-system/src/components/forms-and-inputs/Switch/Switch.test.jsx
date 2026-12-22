import React, { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Switch from './Switch';
import Fieldset from '../Fieldset';

/**
 * Switch, driven the way a page uses it: through its label, the click, the
 * keyboard and the form it sits in. The Storybook plays cover the drawn result
 * (track colors, focus ring, motion); these cover what the switch reports.
 */

const control = (name = 'Session reminders') => screen.getByRole('switch', { name });
const submitted = (form) => [...new FormData(form).entries()];

const Controlled = ({ start = false, ...props }) => {
    const [on, setOn] = useState(start);
    return (
        <Switch
            label="Session reminders"
            checked={on}
            onCheckedChange={setOn}
            {...props}
        />
    );
};

describe('Switch, naming', () => {
    it('is named by its label, and by aria-label when the label sits elsewhere', () => {
        const { unmount } = render(<Switch label="Session reminders" />);
        expect(control()).toBeInTheDocument();
        unmount();
        render(<Switch aria-label="Session reminders" />);
        expect(control()).toBeInTheDocument();
    });

    it('is switched by clicking its label', async () => {
        const user = userEvent.setup();
        render(<Switch label="Session reminders" />);
        await user.click(screen.getByText('Session reminders'));
        expect(control()).toHaveAttribute('aria-checked', 'true');
    });

    it('keeps a described-by the page passes', () => {
        render(
            <>
                <Switch label="Session reminders" aria-describedby="why" />
                <p id="why">Sent the evening before</p>
            </>,
        );
        expect(control()).toHaveAccessibleDescription('Sent the evening before');
    });
});

describe('Switch, switching', () => {
    it('is uncontrolled: starts off, or from defaultChecked, and flips on click', async () => {
        const user = userEvent.setup();
        const { unmount } = render(<Switch label="Session reminders" />);
        expect(control()).toHaveAttribute('aria-checked', 'false');
        await user.click(control());
        expect(control()).toHaveAttribute('aria-checked', 'true');
        await user.click(control());
        expect(control()).toHaveAttribute('aria-checked', 'false');
        unmount();
        render(<Switch label="Session reminders" defaultChecked />);
        expect(control()).toHaveAttribute('aria-checked', 'true');
    });

    it('reports name, value and the new state in the shape of a change event', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Switch label="Session reminders" name="reminders" value="yes" onChange={onChange} />);
        await user.click(control());
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenLastCalledWith({ target: { name: 'reminders', value: 'yes', checked: true } });
        await user.click(control());
        expect(onChange).toHaveBeenLastCalledWith({ target: { name: 'reminders', value: 'yes', checked: false } });
    });

    it('is controlled: shows what the page holds', async () => {
        const user = userEvent.setup();
        render(<Controlled />);
        await user.click(control());
        expect(control()).toHaveAttribute('aria-checked', 'true');
        await user.click(control());
        expect(control()).toHaveAttribute('aria-checked', 'false');
    });

    it('stays as it was when a controlled page refuses the change, though it reports it', async () => {
        const user = userEvent.setup();
        const onCheckedChange = vi.fn();
        render(<Switch label="Session reminders" checked onCheckedChange={onCheckedChange} />);
        await user.click(control());
        expect(onCheckedChange).toHaveBeenCalledWith(false, expect.anything());
        expect(control()).toHaveAttribute('aria-checked', 'true');
    });

    it('follows checked when the page changes it from outside', () => {
        const { rerender } = render(<Switch label="Session reminders" checked={false} onCheckedChange={() => {}} />);
        expect(control()).toHaveAttribute('aria-checked', 'false');
        rerender(<Switch label="Session reminders" checked onCheckedChange={() => {}} />);
        expect(control()).toHaveAttribute('aria-checked', 'true');
    });
});

describe('Switch, keyboard', () => {
    it('takes focus with Tab, switches with Space, and leaves with Tab', async () => {
        const user = userEvent.setup();
        const onFocus = vi.fn();
        const onBlur = vi.fn();
        render(<Switch label="Session reminders" onFocus={onFocus} onBlur={onBlur} />);
        await user.tab();
        expect(control()).toHaveFocus();
        expect(onFocus).toHaveBeenCalledTimes(1);
        await user.keyboard(' ');
        expect(control()).toHaveAttribute('aria-checked', 'true');
        await user.tab();
        expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('leaves Enter to the form around it, as a Checkbox does', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn((event) => event.preventDefault());
        render(
            <form onSubmit={onSubmit}>
                <Switch label="Session reminders" name="reminders" />
            </form>,
        );
        await user.tab();
        await user.keyboard('{Enter}');
        expect(control()).toHaveAttribute('aria-checked', 'false');
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('is a stop in the tab order for each switch, in page order', async () => {
        const user = userEvent.setup();
        render(
            <>
                <Switch label="First" />
                <Switch label="Second" />
            </>,
        );
        await user.tab();
        expect(control('First')).toHaveFocus();
        await user.tab();
        expect(control('Second')).toHaveFocus();
    });

    it('gives two switches that share a name their own ids', () => {
        render(
            <>
                <Switch label="First" name="same" />
                <Switch label="Second" name="same" />
            </>,
        );
        expect(control('First').id).not.toBe(control('Second').id);
    });
});

describe('Switch, disabled, read-only and loading', () => {
    it('is disabled: not focusable, not switchable, silent', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Switch label="Session reminders" disabled onChange={onChange} />);
        await user.tab();
        expect(control()).not.toHaveFocus();
        await user.click(control());
        expect(control()).toHaveAttribute('aria-checked', 'false');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('is read-only: announced read-only, focusable, and will not switch by click or key', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Switch label="Session reminders" defaultChecked readOnly onChange={onChange} />);
        expect(control()).toHaveAttribute('aria-readonly', 'true');
        await user.tab();
        expect(control()).toHaveFocus();
        await user.keyboard(' ');
        await user.click(control());
        expect(control()).toHaveAttribute('aria-checked', 'true');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('is loading: says it is busy and saving, keeps its tab stop, and ignores changes', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Switch label="Session reminders" defaultChecked isLoading onChange={onChange} />);
        expect(control()).toHaveAttribute('aria-busy', 'true');
        expect(control()).not.toHaveAttribute('aria-readonly');
        expect(screen.getByText('Saving')).toBeInTheDocument();
        await user.tab();
        expect(control()).toHaveFocus();
        await user.keyboard(' ');
        await user.click(control());
        expect(control()).toHaveAttribute('aria-checked', 'true');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('takes changes again once loading stops', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<Switch label="Session reminders" isLoading />);
        rerender(<Switch label="Session reminders" />);
        expect(control()).not.toHaveAttribute('aria-busy');
        await user.click(control());
        expect(control()).toHaveAttribute('aria-checked', 'true');
    });
});

describe('Switch, in a form', () => {
    it('submits its value under its name when on, and nothing when off', async () => {
        const user = userEvent.setup();
        render(
            <form data-testid="form">
                <Switch label="Session reminders" name="reminders" />
            </form>,
        );
        expect(submitted(screen.getByTestId('form'))).toEqual([]);
        await user.click(control());
        expect(submitted(screen.getByTestId('form'))).toEqual([['reminders', 'on']]);
        await user.click(control());
        expect(submitted(screen.getByTestId('form'))).toEqual([]);
    });

    it('submits the value it was given', () => {
        render(
            <form data-testid="form">
                <Switch label="Session reminders" name="reminders" value="yes" defaultChecked />
            </form>,
        );
        expect(submitted(screen.getByTestId('form'))).toEqual([['reminders', 'yes']]);
    });

    it('leaves a disabled switch out of the form', () => {
        render(
            <form data-testid="form">
                <Switch label="Session reminders" name="reminders" defaultChecked disabled />
            </form>,
        );
        expect(submitted(screen.getByTestId('form'))).toEqual([]);
    });

    it('is disabled by a fieldset around it: not switchable, and left out of the form', async () => {
        const user = userEvent.setup();
        render(
            <form data-testid="form">
                <fieldset disabled>
                    <Switch label="Session reminders" name="reminders" defaultChecked />
                </fieldset>
            </form>,
        );
        await waitFor(() => expect(control()).toHaveAttribute('data-disabled'));
        await user.click(control());
        expect(control()).toHaveAttribute('aria-checked', 'true');
        expect(submitted(screen.getByTestId('form'))).toEqual([]);
    });

    it('is disabled by a disabled Fieldset around it', async () => {
        const user = userEvent.setup();
        render(
            <form data-testid="form">
                <Fieldset legend="Emails" disabled>
                    <Switch label="Session reminders" name="reminders" defaultChecked />
                </Fieldset>
            </form>,
        );
        await user.click(control());
        expect(control()).toHaveAttribute('aria-checked', 'true');
        expect(control()).toHaveAttribute('aria-disabled', 'true');
        expect(submitted(screen.getByTestId('form'))).toEqual([]);
    });

    it('does not submit the form by itself when switched', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn((event) => event.preventDefault());
        render(
            <form onSubmit={onSubmit}>
                <Switch label="Session reminders" name="reminders" />
            </form>,
        );
        await user.click(control());
        await user.keyboard(' ');
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('is reset with the form', async () => {
        const user = userEvent.setup();
        render(
            <form data-testid="form">
                <Switch label="Session reminders" name="reminders" />
                <button type="reset">Reset</button>
            </form>,
        );
        await user.click(control());
        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(submitted(screen.getByTestId('form'))).toEqual([]);
    });
});

describe('Switch, role', () => {
    it('is announced as the role it is given, instead of switch', async () => {
        const user = userEvent.setup();
        render(<Switch label="Session reminders" role="checkbox" />);
        const box = screen.getByRole('checkbox', { name: 'Session reminders' });
        await user.click(box);
        expect(box).toHaveAttribute('aria-checked', 'true');
    });
});

describe('Switch, agent layer', () => {
    it('shares its name and state, switches on request, and refuses when disabled, read-only or loading', async () => {
        const agent = createAgent();
        const onCheckedChange = vi.fn();
        render(
            <>
                <Switch label="Session reminders" onCheckedChange={onCheckedChange} />
                <Switch label="Off limits" disabled />
                <Switch label="Fixed" defaultChecked readOnly />
                <Switch label="Being saved" isLoading />
            </>,
        );
        const shared = (label) => agent.snapshot().find((item) => item.label === label);
        const set = (label, next) => agent.act({ steps: [{ ref: label, action: 'setChecked', args: [next] }] });

        expect(shared('Session reminders')).toMatchObject({ component: 'switch', checked: false });
        expect(shared('Off limits')).toMatchObject({ checked: false, disabled: true });
        expect(shared('Fixed')).toMatchObject({ checked: true });

        await set('Session reminders', true);
        expect(onCheckedChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: 'agent' }));
        expect(shared('Session reminders')).toMatchObject({ checked: true });

        await set('Off limits', true);
        await set('Fixed', false);
        await set('Being saved', true);
        expect(control('Off limits')).toHaveAttribute('aria-checked', 'false');
        expect(control('Fixed')).toHaveAttribute('aria-checked', 'true');
        expect(control('Being saved')).toHaveAttribute('aria-checked', 'false');
    });
});
