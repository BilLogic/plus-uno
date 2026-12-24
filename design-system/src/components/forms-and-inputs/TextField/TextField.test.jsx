import React, { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import TextField from './TextField';

/**
 * TextField, driven the way a page uses it: through its label, typed text, the
 * keyboard and the form it sits in. The Storybook plays cover the drawn result
 * (colors, sizes, slots); these cover what the field reports and accepts.
 */

const field = (name = 'Email') => screen.getByRole('textbox', { name });
const submitted = (form) => [...new FormData(form).entries()];

const Controlled = ({ start = '', onChange, ...props }) => {
    const [value, setValue] = useState(start);
    return (
        <TextField
            label="Email"
            value={value}
            onChange={(event) => {
                setValue(event.target.value);
                onChange?.(event);
            }}
            {...props}
        />
    );
};

describe('TextField, naming', () => {
    it('is named by its label, and a hidden label still names it', () => {
        const { unmount } = render(<TextField label="Email" />);
        expect(field()).toBeInTheDocument();
        unmount();
        render(<TextField label="Search tutors" isLabelHidden />);
        expect(field('Search tutors')).toBeInTheDocument();
    });

    it('shows the placeholder without letting it stand in for the label', () => {
        render(<TextField label="Email" placeholder="name@school.edu" />);
        expect(field()).toHaveAttribute('placeholder', 'name@school.edu');
        expect(screen.getByLabelText('Email')).toBe(field());
    });

    it('describes the field with its caption', () => {
        render(<TextField label="Email" caption="We only use it for reminders." />);
        expect(field()).toHaveAccessibleDescription('We only use it for reminders.');
    });

    it('marks the field required for assistive technology', () => {
        render(<TextField label="Email" required />);
        expect(field()).toHaveAttribute('aria-required', 'true');
    });
});

describe('TextField, typing', () => {
    it('is uncontrolled: starts from defaultValue, shows what is typed and reports each edit', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<TextField label="Email" defaultValue="ada" onChange={onChange} />);
        expect(field()).toHaveValue('ada');
        await user.type(field(), '@x.edu');
        expect(field()).toHaveValue('ada@x.edu');
        expect(onChange).toHaveBeenCalledTimes(6);
        expect(onChange.mock.lastCall[0].target.value).toBe('ada@x.edu');
    });

    it('is controlled: shows the value it is given, and takes what the page keeps', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Controlled start="ada" onChange={onChange} />);
        await user.type(field(), 'm');
        expect(field()).toHaveValue('adam');
        await user.clear(field());
        expect(field()).toHaveValue('');
    });

    it('stays as it was when a controlled page refuses the edit', async () => {
        const user = userEvent.setup();
        render(<TextField label="Email" value="fixed" onChange={() => {}} />);
        await user.type(field(), 'x');
        expect(field()).toHaveValue('fixed');
    });

    it('reports focus and blur, and focus leaves on Tab', async () => {
        const user = userEvent.setup();
        const onFocus = vi.fn();
        const onBlur = vi.fn();
        render(<TextField label="Email" onFocus={onFocus} onBlur={onBlur} />);
        await user.tab();
        expect(field()).toHaveFocus();
        expect(onFocus).toHaveBeenCalledTimes(1);
        await user.tab();
        expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('lets the page see a key before the field does', async () => {
        const user = userEvent.setup();
        const onKeyDown = vi.fn();
        render(<TextField label="Email" onKeyDown={onKeyDown} />);
        await user.type(field(), 'a');
        expect(onKeyDown).toHaveBeenCalledWith(expect.objectContaining({ key: 'a' }));
    });

    it('stops at maxLength and counts what is in the field', async () => {
        const user = userEvent.setup();
        render(<TextField label="Headline" maxLength={5} />);
        await user.type(field('Headline'), 'abcdefg');
        expect(field('Headline')).toHaveValue('abcde');
        expect(screen.getByText('5 / 5')).toBeInTheDocument();
        await user.clear(field('Headline'));
        expect(screen.getByText('0 / 5')).toBeInTheDocument();
    });

    it('hands the input to the page through inputRef', () => {
        const inputRef = React.createRef();
        render(<TextField label="Email" inputRef={inputRef} />);
        expect(inputRef.current).toBe(field());
    });
});

describe('TextField, validation', () => {
    it('shows invalid as aria-invalid with the error message tied by aria-describedby', () => {
        render(<TextField label="Email" invalid errorMessage="Enter an email like name@school.edu." />);
        expect(field()).toHaveAttribute('aria-invalid', 'true');
        expect(field()).toHaveAccessibleDescription('Enter an email like name@school.edu.');
        expect(screen.getByRole('alert')).toHaveTextContent('Enter an email like name@school.edu.');
    });

    it('falls back to the caption when invalid with no error message', () => {
        render(<TextField label="Email" invalid caption="Required." />);
        expect(field()).toHaveAccessibleDescription('Required.');
    });

    it('keeps a described-by the page passed, beside its own message', () => {
        render(
            <>
                <TextField label="Email" invalid errorMessage="Wrong." aria-describedby="page-note" />
                <p id="page-note">Used for reminders</p>
            </>,
        );
        expect(field()).toHaveAccessibleDescription(expect.stringContaining('Used for reminders'));
        expect(field()).toHaveAccessibleDescription(expect.stringContaining('Wrong.'));
    });

    it('validates on blur when the page does: the error shows after leaving and goes once fixed', async () => {
        const user = userEvent.setup();
        const Page = () => {
            const [value, setValue] = useState('');
            const [touched, setTouched] = useState(false);
            const bad = touched && !value.includes('@');
            return (
                <TextField
                    label="Email"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    onBlur={() => setTouched(true)}
                    invalid={bad}
                    errorMessage="Enter an email."
                />
            );
        };
        render(<Page />);
        await user.type(field(), 'ada');
        expect(field()).not.toHaveAttribute('aria-invalid');
        await user.tab();
        expect(field()).toHaveAttribute('aria-invalid', 'true');
        await user.click(field());
        await user.type(field(), '@x.edu');
        expect(field()).not.toHaveAttribute('aria-invalid');
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('draws a warning as a description, not as an error', () => {
        render(<TextField label="Link" warningMessage="This link is not secure." />);
        expect(field('Link')).not.toHaveAttribute('aria-invalid');
        expect(field('Link')).toHaveAccessibleDescription('This link is not secure.');
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('describes a success message too', () => {
        render(<TextField label="Link" successMessage="Link works." />);
        expect(field('Link')).toHaveAccessibleDescription('Link works.');
    });

    it('lets an error win over a warning and a success', () => {
        render(<TextField label="Link" invalid errorMessage="Bad." warningMessage="Hmm." successMessage="Good." />);
        expect(field('Link')).toHaveAccessibleDescription('Bad.');
    });

    it('fails form validity when empty and required, and shows its own invalid state on submit', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn((event) => event.preventDefault());
        const { container } = render(
            <form onSubmit={onSubmit}>
                <TextField label="Email" name="email" required />
                <button type="submit">Send</button>
            </form>,
        );
        expect(field()).toBeRequired();
        expect(container.querySelector('form')).toBeInvalid();
        expect(field()).not.toHaveAttribute('aria-invalid');
        await user.click(screen.getByRole('button', { name: 'Send' }));
        expect(onSubmit).not.toHaveBeenCalled();
        expect(field()).toHaveAttribute('aria-invalid', 'true');
        await user.type(field(), 'x');
        expect(field()).not.toHaveAttribute('aria-invalid');
        await user.click(screen.getByRole('button', { name: 'Send' }));
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('does not hold a form back for a disabled or read-only required field', () => {
        const { container } = render(
            <form>
                <TextField label="Email" name="email" required readOnly />
            </form>,
        );
        expect(container.querySelector('form')).toBeValid();
    });
});

describe('TextField, disabled and read-only', () => {
    it('is disabled: not focusable, not typeable, and left out of the form', async () => {
        const user = userEvent.setup();
        render(
            <form data-testid="form">
                <TextField label="Email" name="email" defaultValue="ada@x.edu" disabled />
            </form>,
        );
        expect(field()).toBeDisabled();
        await user.tab();
        expect(field()).not.toHaveFocus();
        await user.type(field(), 'zzz');
        expect(field()).toHaveValue('ada@x.edu');
        expect(submitted(screen.getByTestId('form'))).toEqual([]);
    });

    it('is read-only: focusable, readable, not editable, and still submitted', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(
            <form data-testid="form">
                <TextField label="Email" name="email" defaultValue="ada@x.edu" readOnly onChange={onChange} />
            </form>,
        );
        await user.tab();
        expect(field()).toHaveFocus();
        await user.type(field(), 'zzz');
        expect(field()).toHaveValue('ada@x.edu');
        expect(onChange).not.toHaveBeenCalled();
        expect(submitted(screen.getByTestId('form'))).toEqual([['email', 'ada@x.edu']]);
    });
});

describe('TextField, in a form', () => {
    it('submits its value under its name, and the Enter key submits the form', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn((event) => {
            event.preventDefault();
            return submitted(event.currentTarget);
        });
        render(
            <form onSubmit={onSubmit}>
                <TextField label="Email" name="email" />
                <button type="submit">Send</button>
            </form>,
        );
        await user.type(field(), 'ada@x.edu{Enter}');
        expect(onSubmit).toHaveBeenCalledTimes(1);
        expect(onSubmit.mock.results[0].value).toEqual([['email', 'ada@x.edu']]);
    });

    it('submits what a controlled page holds', async () => {
        const user = userEvent.setup();
        render(
            <form data-testid="form">
                <Controlled name="email" start="ada" />
            </form>,
        );
        await user.type(field(), '@x.edu');
        expect(submitted(screen.getByTestId('form'))).toEqual([['email', 'ada@x.edu']]);
    });
});

describe('TextField, number', () => {
    const number = (props) => render(<TextField label="Grade" type="number" {...props} />);
    const input = () => screen.getByRole('textbox', { name: 'Grade' });
    const press = (name) => userEvent.click(screen.getByRole('button', { name: `${name} Grade` }));

    it('steps up and down on the step grid from 0 or min, and reports each as a change', async () => {
        const onChange = vi.fn();
        number({ defaultValue: 4, step: 2, onChange });
        await press('Increase');
        expect(input()).toHaveValue('6');
        await press('Decrease');
        await press('Decrease');
        expect(input()).toHaveValue('2');
        expect(onChange).toHaveBeenLastCalledWith({ target: { name: undefined, value: '2', type: 'number' } });
    });

    it('moves a value off the step grid to the next one on it', async () => {
        number({ defaultValue: 5, step: 2 });
        await press('Increase');
        expect(input()).toHaveValue('6');
    });

    it('rounds a typed value to step on blur, and keeps decimals that step allows', async () => {
        const user = userEvent.setup();
        const { unmount } = number({});
        await user.type(input(), '2.4');
        expect(input()).toHaveValue('2.4');
        await user.tab();
        expect(input()).toHaveValue('2');
        unmount();
        number({ step: 0.1 });
        await user.type(input(), '2.4');
        await user.tab();
        expect(input()).toHaveValue('2.4');
    });

    it('starts from 0 when empty: empty is not 0', async () => {
        number({});
        expect(input()).toHaveValue('');
        await press('Increase');
        expect(input()).toHaveValue('1');
    });

    it('stops the steppers at min and max', async () => {
        number({ defaultValue: 9, min: 8, max: 10 });
        await press('Increase');
        expect(screen.getByRole('button', { name: 'Increase Grade' })).toBeDisabled();
        await press('Decrease');
        await press('Decrease');
        expect(input()).toHaveValue('8');
        expect(screen.getByRole('button', { name: 'Decrease Grade' })).toBeDisabled();
    });

    it('keeps a typed value until focus leaves, then clamps it to the bounds', async () => {
        const user = userEvent.setup();
        number({ min: 1, max: 12 });
        await user.type(input(), '40');
        expect(input()).toHaveValue('40');
        await user.tab();
        expect(input()).toHaveValue('12');
    });

    it('adds decimals without float noise', async () => {
        number({ defaultValue: 0.2, step: 0.1 });
        await press('Increase');
        expect(input()).toHaveValue('0.3');
    });

    it('uses no thousands separators and preserves decimals', () => {
        const { unmount } = number({ defaultValue: 1000 });
        expect(input()).toHaveValue('1000');
        unmount();
        number({ defaultValue: 0.12345 });
        expect(input()).toHaveValue('0.12345');
    });

    it('reports number or null through onValueChange', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        number({ defaultValue: 3, onValueChange });
        await press('Increase');
        expect(onValueChange).toHaveBeenLastCalledWith(4, expect.objectContaining({ reason: 'increment-press' }));
        await user.clear(input());
        expect(onValueChange).toHaveBeenLastCalledWith(null, expect.objectContaining({ reason: 'input-change' }));
    });

    it('submits the number as text under its name, after typing and after a stepper press', async () => {
        const user = userEvent.setup();
        render(
            <form data-testid="form">
                <TextField label="Grade" type="number" name="grade" defaultValue={5} />
            </form>,
        );
        expect(submitted(screen.getByTestId('form'))).toEqual([['grade', '5']]);
        await user.click(screen.getByRole('button', { name: 'Increase Grade' }));
        expect(submitted(screen.getByTestId('form'))).toEqual([['grade', '6']]);
        await user.clear(input());
        await user.type(input(), '11');
        expect(submitted(screen.getByTestId('form'))).toEqual([['grade', '11']]);
    });

    it('submits an empty number as an empty string, never 0', () => {
        render(
            <form data-testid="form">
                <TextField label="Grade" type="number" name="grade" />
            </form>,
        );
        expect(submitted(screen.getByTestId('form'))).toEqual([['grade', '']]);
    });

    it('does not submit the form when a stepper is pressed', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn((event) => event.preventDefault());
        render(
            <form onSubmit={onSubmit}>
                <TextField label="Grade" type="number" name="grade" />
            </form>,
        );
        await user.click(screen.getByRole('button', { name: 'Increase Grade' }));
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('hides the steppers when read-only and disables them when disabled', () => {
        const { unmount } = number({ defaultValue: 4, readOnly: true });
        expect(screen.queryByRole('button')).toBeNull();
        unmount();
        number({ defaultValue: 4, disabled: true });
        expect(screen.getByRole('button', { name: 'Increase Grade' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Decrease Grade' })).toBeDisabled();
    });
});

describe('TextField, subtle (edit in place)', () => {
    it('saves on Enter, and shows the saved value', async () => {
        const user = userEvent.setup();
        const onSave = vi.fn(() => Promise.resolve());
        render(<TextField label="Grade level" appearance="subtle" defaultValue="8th grade" onSave={onSave} />);
        await user.click(field('Grade level'));
        await user.clear(field('Grade level'));
        await user.type(field('Grade level'), '9th grade{Enter}');
        await waitFor(() => expect(onSave).toHaveBeenCalledWith('9th grade'));
        await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
        expect(field('Grade level')).toHaveValue('9th grade');
    });

    it('saves on blur', async () => {
        const user = userEvent.setup();
        const onSave = vi.fn();
        render(<TextField label="Grade level" appearance="subtle" defaultValue="8th" onSave={onSave} />);
        await user.click(field('Grade level'));
        await user.type(field('Grade level'), '!');
        await user.tab();
        await waitFor(() => expect(onSave).toHaveBeenCalledWith('8th!'));
    });

    it('cancels on Escape: the old text returns and nothing is saved', async () => {
        const user = userEvent.setup();
        const onSave = vi.fn();
        render(<TextField label="Grade level" appearance="subtle" defaultValue="8th" onSave={onSave} />);
        await user.click(field('Grade level'));
        await user.type(field('Grade level'), 'xyz{Escape}');
        expect(field('Grade level')).toHaveValue('8th');
        expect(onSave).not.toHaveBeenCalled();
    });

    it('does not save an unchanged value', async () => {
        const user = userEvent.setup();
        const onSave = vi.fn();
        render(<TextField label="Grade level" appearance="subtle" defaultValue="8th" onSave={onSave} />);
        await user.click(field('Grade level'));
        await user.tab();
        expect(onSave).not.toHaveBeenCalled();
    });

    it('keeps what was typed and shows the error when the save fails', async () => {
        const user = userEvent.setup();
        const onSave = vi.fn(() => Promise.reject(new Error('Could not save.')));
        render(<TextField label="Grade level" appearance="subtle" defaultValue="8th" onSave={onSave} />);
        await user.click(field('Grade level'));
        await user.type(field('Grade level'), '!{Enter}');
        expect(await screen.findByRole('alert')).toHaveTextContent('Could not save.');
        expect(field('Grade level')).toHaveValue('8th!');
        expect(field('Grade level')).toHaveAttribute('aria-invalid', 'true');
    });

    it('does not edit in place when read-only', async () => {
        const user = userEvent.setup();
        const onSave = vi.fn();
        render(<TextField label="Grade level" appearance="subtle" defaultValue="8th" readOnly onSave={onSave} />);
        await user.click(field('Grade level'));
        await user.keyboard('x{Enter}');
        expect(field('Grade level')).toHaveValue('8th');
        expect(onSave).not.toHaveBeenCalled();
    });

    it('sends a waiting value on a second record even when it matches a waiting value from the first', async () => {
        const user = userEvent.setup();
        const savesA = [];
        const savesB = [];
        const onSaveA = vi.fn(() => new Promise((resolve) => { savesA.push(resolve); }));
        const onSaveB = vi.fn(() => new Promise((resolve) => { savesB.push(resolve); }));
        const Host = () => {
            const [records, setRecords] = useState({ A: 'Open', B: 'Published' });
            const [id, setId] = useState('A');
            const save = async (next) => {
                if (id === 'A') await onSaveA(next);
                else await onSaveB(next);
                setRecords((held) => ({ ...held, [id]: next }));
            };
            return (
                <>
                    <TextField label="Status" appearance="subtle" value={records[id]} onSave={save} />
                    <button type="button" onClick={() => setId('B')}>Switch</button>
                </>
            );
        };
        render(<Host />);
        await user.click(field('Status'));
        await user.clear(field('Status'));
        await user.type(field('Status'), 'Draft{Enter}');
        await waitFor(() => expect(onSaveA).toHaveBeenCalledWith('Draft'));

        await user.click(field('Status'));
        await user.clear(field('Status'));
        await user.type(field('Status'), 'Absent{Enter}');

        await user.click(screen.getByRole('button', { name: 'Switch' }));
        await user.click(field('Status'));
        await user.clear(field('Status'));
        await user.type(field('Status'), 'Absent{Enter}');

        savesA.shift()();
        await waitFor(() => expect(onSaveA).toHaveBeenCalledTimes(2));
        savesA.shift()();
        await waitFor(() => expect(onSaveB).toHaveBeenCalledTimes(1));
        savesB.shift()();

        await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
        expect(onSaveA.mock.calls).toEqual([['Draft'], ['Absent']]);
        expect(onSaveB.mock.calls).toEqual([['Absent']]);
        expect(field('Status')).toHaveValue('Absent');
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('sends every confirm across records right away when the host uses one stable onSave handler', async () => {
        const user = userEvent.setup();
        const saves = [];
        const onSave = vi.fn(() => new Promise((resolve) => { saves.push(resolve); }));
        const { rerender } = render(
            <TextField id="record-1" label="Status" appearance="subtle" value="Open" onSave={onSave} />,
        );
        await user.click(field('Status'));
        await user.clear(field('Status'));
        await user.type(field('Status'), 'Draft{Enter}');
        await waitFor(() => expect(onSave).toHaveBeenCalledWith('Draft'));

        await user.click(field('Status'));
        await user.clear(field('Status'));
        await user.type(field('Status'), 'Absent{Enter}');
        expect(onSave).toHaveBeenCalledTimes(2);

        rerender(<TextField id="record-2" label="Status" appearance="subtle" value="Published" onSave={onSave} />);
        await user.click(field('Status'));
        await user.clear(field('Status'));
        await user.type(field('Status'), 'Closed{Enter}');
        expect(onSave).toHaveBeenCalledTimes(3);

        saves.shift()();
        saves.shift()();
        saves.shift()();

        await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
        expect(onSave.mock.calls).toEqual([['Draft'], ['Absent'], ['Closed']]);
    });

    it('saves A in flight, then Absent on A, then Closed on B under one id and stable handler', async () => {
        const user = userEvent.setup();
        const saves = [];
        const calls = [];
        const Host = () => {
            const [records, setRecords] = useState({ A: 'Open', B: 'Published' });
            const [record, setRecord] = useState('A');
            const recordRef = React.useRef(record);
            recordRef.current = record;
            const save = React.useCallback((next) => new Promise((resolve, reject) => {
                const target = recordRef.current;
                calls.push([target, next]);
                saves.push({
                    resolve: () => {
                        setRecords((held) => ({ ...held, [target]: next }));
                        resolve();
                    },
                    reject,
                });
            }), []);
            return (
                <>
                    <TextField id="status" label="Status" appearance="subtle" value={records[record]} onSave={save} />
                    <button type="button" onClick={() => setRecord('B')}>Switch</button>
                </>
            );
        };
        render(<Host />);

        await user.click(field('Status'));
        await user.clear(field('Status'));
        await user.type(field('Status'), 'Draft{Enter}');
        expect(calls).toEqual([['A', 'Draft']]);

        await user.click(field('Status'));
        await user.clear(field('Status'));
        await user.type(field('Status'), 'Absent{Enter}');
        expect(calls).toEqual([['A', 'Draft'], ['A', 'Absent']]);

        await user.click(screen.getByRole('button', { name: 'Switch' }));
        expect(field('Status')).toHaveValue('Published');

        await user.click(field('Status'));
        await user.clear(field('Status'));
        await user.type(field('Status'), 'Closed{Enter}');
        expect(calls).toEqual([['A', 'Draft'], ['A', 'Absent'], ['B', 'Closed']]);

        saves.shift().reject(new Error('Stale error'));
        saves.shift().resolve();
        await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('saving…'));
        expect(screen.queryByRole('alert')).toBeNull();

        saves.shift().resolve();
        await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
        expect(field('Status')).toHaveValue('Closed');
    });

    it('sends B confirming the same text A has in flight under one id and stable handler', async () => {
        const user = userEvent.setup();
        const saves = [];
        const calls = [];
        const Host = () => {
            const [records, setRecords] = useState({ A: 'Open', B: 'Published' });
            const [record, setRecord] = useState('A');
            const recordRef = React.useRef(record);
            recordRef.current = record;
            const save = React.useCallback((next) => new Promise((resolve, reject) => {
                const target = recordRef.current;
                calls.push([target, next]);
                saves.push({
                    resolve: () => {
                        setRecords((held) => ({ ...held, [target]: next }));
                        resolve();
                    },
                    reject,
                });
            }), []);
            return (
                <>
                    <TextField id="status" label="Status" appearance="subtle" value={records[record]} onSave={save} />
                    <button type="button" onClick={() => setRecord('B')}>Switch</button>
                </>
            );
        };
        render(<Host />);

        await user.click(field('Status'));
        await user.clear(field('Status'));
        await user.type(field('Status'), 'Absent{Enter}');
        expect(calls).toEqual([['A', 'Absent']]);

        await user.click(screen.getByRole('button', { name: 'Switch' }));
        expect(field('Status')).toHaveValue('Published');

        await user.click(field('Status'));
        await user.clear(field('Status'));
        await user.type(field('Status'), 'Absent{Enter}');
        expect(calls).toEqual([['A', 'Absent'], ['B', 'Absent']]);

        saves.shift().reject(new Error('A failed'));
        saves.shift().resolve();
        await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
        expect(screen.queryByRole('alert')).toBeNull();
        expect(field('Status')).toHaveValue('Absent');
    });
});

describe('TextField, invalid icon', () => {
    it('draws one decorative danger icon in the box when invalid, and none when valid', () => {
        const { container, rerender } = render(<TextField label="Email" />);
        expect(container.querySelector('.plus-field__invalid-icon')).toBeNull();
        rerender(<TextField label="Email" invalid errorMessage="Enter an email." />);
        const icons = container.querySelectorAll('.plus-field__invalid-icon');
        expect(icons).toHaveLength(1);
        expect(icons[0]).toHaveClass('fa-circle-exclamation');
        expect(icons[0]).toHaveAttribute('aria-hidden', 'true');
        expect(icons[0].closest('.plus-field__trailing')).not.toBeNull();
    });
});

describe('TextField, password', () => {
    it('toggles visibility with Show password button, keeping fixed name and aria-pressed', async () => {
        const user = userEvent.setup();
        render(<TextField label="Password" type="password" autoComplete="current-password" defaultValue="hunter22" />);
        const input = screen.getByLabelText('Password');
        const toggle = screen.getByRole('button', { name: 'Show password' });
        expect(input).toHaveAttribute('type', 'password');
        expect(input).toHaveAttribute('autocomplete', 'current-password');
        expect(toggle).toHaveAttribute('aria-pressed', 'false');
        expect(toggle.querySelector('i')).toHaveClass('fa-eye');
        await user.click(toggle);
        expect(input).toHaveAttribute('type', 'text');
        expect(toggle).toHaveAttribute('aria-pressed', 'true');
        expect(toggle).toHaveAccessibleName('Show password');
        expect(toggle.querySelector('i')).toHaveClass('fa-eye-slash');
    });
});

describe('TextField, bare prop names and onValueChange', () => {
    it('supports disabled, readOnly, required, invalid and onValueChange', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const { rerender } = render(
            <TextField label="Name" required invalid errorMessage="Required." onValueChange={onValueChange} />,
        );
        expect(field('Name')).toBeRequired();
        expect(field('Name')).toHaveAttribute('aria-invalid', 'true');
        await user.type(field('Name'), 'Ada');
        expect(onValueChange).toHaveBeenLastCalledWith('Ada', expect.objectContaining({ reason: 'input-change' }));
        rerender(<TextField label="Name" readOnly />);
        expect(field('Name')).toHaveAttribute('readonly');
        rerender(<TextField label="Name" disabled />);
        expect(field('Name')).toBeDisabled();
    });
});
