import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from '@/components';
import InlineEdit, { INLINE_EDIT_SPACINGS } from '.';
import InlineEditableTextfield from '@/components/forms-and-inputs/InlineEditableTextfield';

describe('InlineEdit spacing', () => {
    it('uses default and compact spacing values', () => {
        expect(INLINE_EDIT_SPACINGS).toEqual(['default', 'compact']);

        const { container, rerender } = render(
            <InlineEdit
                label="Display name"
                defaultValue="Ada"
                readView={() => 'Ada'}
                editView={({ id, value, onChange }) => (
                    <input id={id} value={value} onChange={onChange} />
                )}
            />,
        );
        expect(container.querySelector('.plus-inline-edit')).not.toHaveClass('plus-inline-edit--compact');

        rerender(
            <InlineEdit
                label="Display name"
                defaultValue="Ada"
                spacing="compact"
                readView={() => 'Ada'}
                editView={({ id, value, onChange }) => (
                    <input id={id} value={value} onChange={onChange} />
                )}
            />,
        );
        expect(container.querySelector('.plus-inline-edit')).toHaveClass('plus-inline-edit--compact');
    });

    it('forwards spacing="compact" from InlineEditableTextfield to InlineEdit and TextField', () => {
        const { container } = render(
            <InlineEditableTextfield label="Display name" defaultValue="Ada" spacing="compact" />,
        );
        expect(container.querySelector('.plus-inline-edit')).toHaveClass('plus-inline-edit--compact');
        fireEvent.click(screen.getByRole('button', { name: 'Display name Ada' }));
        expect(container.querySelector('.plus-field')).toHaveClass('plus-field--compact');
    });
});

describe('InlineEdit keyboard', () => {
    const setup = (props = {}) => {
        const onConfirm = vi.fn();
        const onCancel = vi.fn();
        render(
            <InlineEdit
                label="Display name"
                defaultValue="Ada"
                readView={() => 'Ada'}
                editView={({ id, value, onChange }) => (
                    <input id={id} value={value} onChange={onChange} />
                )}
                onConfirm={onConfirm}
                onCancel={onCancel}
                {...props}
            />,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Display name Ada' }));
        return { onConfirm, onCancel, input: screen.getByRole('textbox') };
    };

    it('opens with the caret in the editor', () => {
        const { input } = setup();
        expect(input).toHaveFocus();
    });

    it('confirms on Enter and returns focus to the read view', async () => {
        const { onConfirm, input } = setup();
        fireEvent.change(input, { target: { value: 'Grace' } });
        fireEvent.keyDown(input, { key: 'Enter' });
        await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('Grace'));
        await waitFor(() => expect(screen.getByRole('button', { name: /Display name/ })).toHaveFocus());
    });

    it('cancels on Escape and returns focus to the read view', async () => {
        const { onConfirm, onCancel, input } = setup();
        fireEvent.change(input, { target: { value: 'Grace' } });
        fireEvent.keyDown(input, { key: 'Escape' });
        expect(onCancel).toHaveBeenCalled();
        expect(onConfirm).not.toHaveBeenCalled();
        await waitFor(() => expect(screen.getByRole('button', { name: /Display name/ })).toHaveFocus());
    });

    it('confirms when focus leaves the editor, unless keepEditViewOpenOnBlur', async () => {
        const { onConfirm, input } = setup();
        fireEvent.change(input, { target: { value: 'Grace' } });
        fireEvent.blur(input, { relatedTarget: document.body });
        await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('Grace'));
    });

    it('keeps focus in the field when a button is pressed, so the press is not a blur', () => {
        setup();
        const confirm = screen.getByRole('button', { name: 'Confirm' });
        expect(fireEvent.mouseDown(confirm)).toBe(false);
    });

    it('stays open on blur with keepEditViewOpenOnBlur', async () => {
        const { onConfirm, input } = setup({ keepEditViewOpenOnBlur: true });
        fireEvent.blur(input, { relatedTarget: document.body });
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(onConfirm).not.toHaveBeenCalled();
        expect(screen.getByRole('textbox')).toBeInTheDocument();
    });
});

describe('InlineEdit while an input method is composing', () => {
    it.each([['composing', { isComposing: true }], ['the last key in Safari', { keyCode: 229 }]])('Enter finishes the word and does not confirm: %s', async (_, init) => {
        const onConfirm = vi.fn();
        render(
            <InlineEdit
                label="Display name"
                defaultValue="Ada"
                startWithEditViewOpen
                readView={() => 'Ada'}
                editView={({ id, value, onChange }) => <input id={id} value={value} onChange={onChange} />}
                onConfirm={onConfirm}
            />,
        );
        // Not prevented: the key belongs to the input method.
        expect(fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', ...init })).toBe(true);
        await Promise.resolve();
        expect(onConfirm).not.toHaveBeenCalled();
    });
});

describe('InlineEdit on ui-sdk', () => {
    const name = (text) => screen.getByRole('button', { name: `Display name ${text}` });
    const Field = ({ onConfirm, ...props }) => {
        const [value, setValue] = React.useState('Ada');
        return (
            <InlineEdit
                label="Display name"
                defaultValue={value}
                readView={() => value}
                editView={({ id, value: draft, onChange, validationMessage }) => (
                    <>
                        <input id={id} value={draft ?? ''} onChange={onChange} />
                        {validationMessage && <p role="alert">{validationMessage}</p>}
                    </>
                )}
                onConfirm={async (next) => { await onConfirm?.(next); setValue(next); }}
                {...props}
            />
        );
    };

    it.each(['{Enter}', '{F2}', ' '])('opens from the keyboard with %s, the text selected', async (key) => {
        const user = userEvent.setup();
        const onEdit = vi.fn();
        render(<Field onEdit={onEdit} />);
        await user.tab();
        expect(name('Ada')).toHaveFocus();
        await user.keyboard(key);
        const input = screen.getByRole('textbox');
        expect(input).toHaveFocus();
        expect(input).toHaveValue('Ada');
        expect([input.selectionStart, input.selectionEnd]).toEqual([0, 3]);
        expect(onEdit).toHaveBeenCalledTimes(1);
    });

    it('a letter typed on the read view does not open it or replace the text', async () => {
        const user = userEvent.setup();
        render(<Field />);
        await user.tab();
        await user.keyboard('g');
        expect(name('Ada')).toHaveFocus();
    });

    it.each([['Enter', '{Enter}'], ['leaving', '{Tab}{Tab}{Tab}']])('ends an unchanged edit on %s without saving it again', async (_, keys) => {
        const user = userEvent.setup();
        const onConfirm = vi.fn();
        const validate = vi.fn(() => 'No.');
        render(<Field onConfirm={onConfirm} validate={validate} />);
        await user.click(name('Ada'));
        await user.keyboard(keys);
        await waitFor(() => expect(name('Ada')).toBeInTheDocument());
        expect(onConfirm).not.toHaveBeenCalled();
        expect(validate).not.toHaveBeenCalled();
    });

    it('Tab reaches Confirm and Cancel, then leaves and saves', async () => {
        const user = userEvent.setup();
        const onConfirm = vi.fn();
        render(<><Field onConfirm={onConfirm} /><button type="button">Next</button></>);
        await user.click(name('Ada'));
        await user.keyboard('Grace{Tab}');
        expect(screen.getByRole('button', { name: 'Confirm' })).toHaveFocus();
        await user.tab();
        expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
        expect(onConfirm).not.toHaveBeenCalled();
        await user.tab();
        await waitFor(() => expect(name('Grace')).toBeInTheDocument());
        expect(onConfirm.mock.calls).toEqual([['Grace']]);
        expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    });

    it('keeps a refused value, says why, and puts focus back in the field', async () => {
        const user = userEvent.setup();
        const onConfirm = vi.fn();
        render(<Field onConfirm={onConfirm} validate={(next) => (next.trim() ? undefined : 'Enter a name.')} />);
        await user.click(name('Ada'));
        await user.clear(screen.getByRole('textbox'));
        await user.click(screen.getByRole('button', { name: 'Confirm' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Enter a name.');
        expect(screen.getByRole('textbox')).toHaveFocus();
        await user.keyboard('Grace');
        expect(screen.queryByRole('alert')).toBeNull();
        await user.keyboard('{Enter}');
        await waitFor(() => expect(name('Grace')).toHaveFocus());
        expect(onConfirm.mock.calls).toEqual([['Grace']]);
    });

    it('saves once while a save is on its way, and Escape waits for it', async () => {
        const user = userEvent.setup();
        let finish;
        const onConfirm = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
        const onCancel = vi.fn();
        render(<Field onConfirm={onConfirm} onCancel={onCancel} />);
        await user.click(name('Ada'));
        await user.keyboard('Grace{Enter}{Enter}{Escape}');
        expect(onConfirm).toHaveBeenCalledTimes(1);
        expect(onCancel).not.toHaveBeenCalled();
        expect(screen.getByRole('textbox')).toBeInTheDocument();
        finish();
        await waitFor(() => expect(name('Grace')).toHaveFocus());
    });

    it('leaves focus where the person moved it while a save was on its way', async () => {
        const user = userEvent.setup();
        let finish;
        render(<><Field onConfirm={() => new Promise((resolve) => { finish = resolve; })} /><button type="button">Next</button></>);
        await user.click(name('Ada'));
        await user.keyboard('Grace{Enter}');
        await user.click(screen.getByRole('button', { name: 'Next' }));
        finish();
        await waitFor(() => expect(name('Grace')).toBeInTheDocument());
        expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    });

    it('stays open with the reason when saving fails', async () => {
        const user = userEvent.setup();
        render(<Field onConfirm={() => Promise.reject(new Error('That name is taken.'))} />);
        await user.click(name('Ada'));
        await user.keyboard('Grace{Enter}');
        expect(await screen.findByRole('alert')).toHaveTextContent('That name is taken.');
        expect(screen.getByRole('textbox')).toHaveValue('Grace');
    });

    it('Escape cancels the edit and leaves the Modal around it open', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();
        render(<Modal open onOpenChange={onOpenChange} title="Profile"><Field /></Modal>);
        await user.click(await screen.findByRole('button', { name: 'Display name Ada' }));
        await user.keyboard('Grace{Escape}');
        await waitFor(() => expect(name('Ada')).toHaveFocus());
        expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('starts open in the field, and Enter there saves', async () => {
        const user = userEvent.setup();
        const onConfirm = vi.fn();
        render(<Field startWithEditViewOpen onConfirm={onConfirm} />);
        expect(screen.getByRole('textbox')).toHaveFocus();
        await user.keyboard('Grace{Enter}');
        await waitFor(() => expect(name('Grace')).toHaveFocus());
        expect(onConfirm.mock.calls).toEqual([['Grace']]);
    });

    it('never replaces a confirmed value for one record with another record’s during a slow save with no key', async () => {
        const user = userEvent.setup();
        const finishA = [];
        const finishB = [];
        const onConfirmA = vi.fn(() => new Promise((resolve) => { finishA.push(resolve); }));
        const onConfirmB = vi.fn(() => new Promise((resolve) => { finishB.push(resolve); }));
        const MultiRecord = ({ currentRecord }) => (
            <Field
                defaultValue={currentRecord.name}
                onConfirm={currentRecord.id === 'A' ? onConfirmA : onConfirmB}
            />
        );
        const { rerender } = render(<MultiRecord currentRecord={{ id: 'A', name: 'Ada' }} />);
        await user.click(name('Ada'));
        await user.keyboard('1{Enter}');
        expect(onConfirmA).toHaveBeenCalledWith('1');

        await user.keyboard('2{Enter}');
        rerender(<MultiRecord currentRecord={{ id: 'B', name: 'Bob' }} />);
        await user.keyboard('3{Enter}');

        finishA.shift()();
        await waitFor(() => expect(onConfirmA).toHaveBeenCalledTimes(2));
        finishA.shift()();
        await waitFor(() => expect(onConfirmB).toHaveBeenCalledTimes(1));
        finishB.shift()();
        expect(onConfirmA.mock.calls).toEqual([['1'], ['12']]);
        expect(onConfirmB.mock.calls).toEqual([['123']]);
    });

    it('sends equal values across records right away with one stable onConfirm handler', async () => {
        const user = userEvent.setup();
        const saves = [];
        const onConfirm = vi.fn(() => new Promise((resolve) => { saves.push(resolve); }));
        const { rerender } = render(
            <InlineEdit
                id="record-1"
                label="Status"
                defaultValue="Open"
                readView={() => 'Open'}
                editView={({ id, value, onChange }) => <input id={id} value={value ?? ''} onChange={onChange} />}
                onConfirm={onConfirm}
            />,
        );
        await user.click(screen.getByRole('button', { name: 'Status Open' }));
        await user.keyboard('Draft{Enter}');
        expect(onConfirm).toHaveBeenCalledWith('Draft');

        await user.clear(screen.getByRole('textbox'));
        await user.type(screen.getByRole('textbox'), 'Absent{Enter}');
        expect(onConfirm).toHaveBeenCalledTimes(2);

        rerender(
            <InlineEdit
                id="record-2"
                label="Status"
                defaultValue="Published"
                readView={() => 'Published'}
                editView={({ id, value, onChange }) => <input id={id} value={value ?? ''} onChange={onChange} />}
                onConfirm={onConfirm}
            />,
        );
        await user.clear(screen.getByRole('textbox'));
        await user.type(screen.getByRole('textbox'), 'Absent{Enter}');
        expect(onConfirm).toHaveBeenCalledTimes(3);

        saves.shift()();
        saves.shift()();
        saves.shift()();
        await waitFor(() => expect(screen.getByRole('button', { name: 'Status Published' })).toBeInTheDocument());

        expect(onConfirm.mock.calls).toEqual([['Draft'], ['Absent'], ['Absent']]);
    });

    it('calls onConfirm at confirm time for A in flight, Absent on A, then Closed on B under one id and stable handler', async () => {
        const user = userEvent.setup();
        const saves = [];
        const calls = [];
        const Host = () => {
            const [records, setRecords] = React.useState({ A: 'Open', B: 'Published' });
            const [record, setRecord] = React.useState('A');
            const recordRef = React.useRef(record);
            recordRef.current = record;
            const onConfirm = React.useCallback((next) => new Promise((resolve, reject) => {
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
                    <InlineEdit
                        id="status"
                        label="Status"
                        defaultValue={records[record]}
                        readView={() => records[record]}
                        editView={({ id, value, onChange, validationMessage }) => (
                            <>
                                <input id={id} value={value ?? ''} onChange={onChange} />
                                {validationMessage && <p role="alert">{validationMessage}</p>}
                            </>
                        )}
                        onConfirm={onConfirm}
                    />
                    <button type="button" onClick={() => setRecord('B')}>Switch</button>
                </>
            );
        };
        render(<Host />);

        await user.click(screen.getByRole('button', { name: 'Status Open' }));
        await user.keyboard('Draft{Enter}');
        expect(calls).toEqual([['A', 'Draft']]);

        await user.clear(screen.getByRole('textbox'));
        await user.type(screen.getByRole('textbox'), 'Absent{Enter}');
        expect(calls).toEqual([['A', 'Draft'], ['A', 'Absent']]);

        await user.click(screen.getByRole('button', { name: 'Switch' }));
        await user.clear(screen.getByRole('textbox'));
        await user.type(screen.getByRole('textbox'), 'Closed{Enter}');
        expect(calls).toEqual([['A', 'Draft'], ['A', 'Absent'], ['B', 'Closed']]);

        saves.shift().reject(new Error('Stale A1'));
        saves.shift().resolve();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.getByRole('textbox')).toBeInTheDocument();

        saves.shift().resolve();
        await waitFor(() => expect(screen.getByRole('button', { name: 'Status Closed' })).toBeInTheDocument());
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('sends B confirming the same text A has in flight under one id and stable handler', async () => {
        const user = userEvent.setup();
        const saves = [];
        const calls = [];
        const Host = () => {
            const [records, setRecords] = React.useState({ A: 'Open', B: 'Published' });
            const [record, setRecord] = React.useState('A');
            const recordRef = React.useRef(record);
            recordRef.current = record;
            const onConfirm = React.useCallback((next) => new Promise((resolve, reject) => {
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
                    <InlineEdit
                        id="status"
                        label="Status"
                        defaultValue={records[record]}
                        readView={() => records[record]}
                        editView={({ id, value, onChange, validationMessage }) => (
                            <>
                                <input id={id} value={value ?? ''} onChange={onChange} />
                                {validationMessage && <p role="alert">{validationMessage}</p>}
                            </>
                        )}
                        onConfirm={onConfirm}
                    />
                    <button type="button" onClick={() => setRecord('B')}>Switch</button>
                </>
            );
        };
        render(<Host />);

        await user.click(screen.getByRole('button', { name: 'Status Open' }));
        await user.keyboard('Absent{Enter}');
        expect(calls).toEqual([['A', 'Absent']]);

        await user.click(screen.getByRole('button', { name: 'Switch' }));
        await user.clear(screen.getByRole('textbox'));
        await user.type(screen.getByRole('textbox'), 'Absent{Enter}');
        expect(calls).toEqual([['A', 'Absent'], ['B', 'Absent']]);

        saves.shift().reject(new Error('A failed'));
        saves.shift().resolve();
        await waitFor(() => expect(screen.getByRole('button', { name: 'Status Absent' })).toBeInTheDocument());
        expect(screen.queryByRole('alert')).toBeNull();
    });
});

describe('InlineEdit for an agent', () => {
    it('is found by its label, whatever its value says', async () => {
        const agent = createAgent();
        const names = vi.fn();
        render(
            <>
                <InlineEditableTextfield label="Nickname" defaultValue="Name" onConfirm={(next) => names('nickname', next)} />
                <InlineEditableTextfield label="Name" defaultValue="Nickname" onConfirm={(next) => names('name', next)} />
            </>,
        );
        const steps = [['change', ['Grace']], ['confirm', []]].map(([action, args]) => ({ ref: 'Name', action, args }));
        const result = await agent.act({ steps });
        expect(result.ok, JSON.stringify(result.error)).toBe(true);
        await waitFor(() => expect(names.mock.calls).toEqual([['name', 'Grace']]));
    });
});
