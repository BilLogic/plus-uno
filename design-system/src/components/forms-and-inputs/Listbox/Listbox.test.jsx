import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Listbox from './Listbox';

const subjects = ['Algebra', 'Biology', { value: 'chem', label: 'Chemistry', disabled: true }, 'Drama'];
const option = (name) => screen.getByRole('option', { name });
const picked = () => screen.queryAllByRole('option', { selected: true }).map((row) => row.textContent);
const sent = () => new FormData(document.querySelector('form')).getAll('subject');

describe('Listbox', () => {
    it('is named by its label and is one tab stop, the arrows moving past a disabled row', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<><Listbox label="Subject" options={subjects} onValueChange={onValueChange} /><button type="button">After</button></>);
        expect(screen.getByRole('listbox', { name: 'Subject' })).toBeInTheDocument();
        await user.tab();
        expect(option('Algebra')).toHaveFocus();
        await user.keyboard('{ArrowDown}{ArrowDown}');
        expect(option('Drama')).toHaveFocus();
        expect(onValueChange).toHaveBeenLastCalledWith('Drama', expect.anything());
        await user.tab();
        expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    });

    it('picks several with multiple, by Space and Shift', async () => {
        const user = userEvent.setup();
        render(<Listbox label="Subject" multiple options={subjects} />);
        await user.tab();
        await user.keyboard(' ');
        await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
        expect(picked()).toEqual(['Algebra', 'Biology']);
    });

    it('goes out with its form, and back on reset', async () => {
        const user = userEvent.setup();
        render(<form><Listbox label="Subject" name="subject" multiple options={subjects} defaultValue={['Biology']} /><button type="reset">Reset</button></form>);
        await user.click(option('Drama'));
        expect(sent()).toEqual(['Biology', 'Drama']);
        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(sent()).toEqual(['Biology']);
    });

    it('blocks a form while required and empty, and says so', async () => {
        const submit = vi.fn((event) => event.preventDefault());
        render(<form onSubmit={submit}><Listbox label="Subject" name="subject" required errorMessage="Pick a subject" options={subjects} /></form>);
        document.querySelector('form').requestSubmit();
        expect(submit).not.toHaveBeenCalled();
        expect(await screen.findByText('Pick a subject')).toBeInTheDocument();
    });

    it('keeps its choice when read-only, and takes nothing disabled', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Listbox label="Subject" readOnly value="Biology" options={subjects} onValueChange={onValueChange} />);
        await user.click(option('Drama'));
        expect(picked()).toEqual(['Biology']);
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('lets an agent read and set it', async () => {
        const agent = createAgent();
        render(<Listbox label="Subject" options={subjects} />);
        expect(agent.snapshot().map((item) => item.label)).toContain('Subject');
        await agent.act({ steps: [{ ref: 'Subject', action: 'setValue', args: ['Drama'] }] });
        expect(picked()).toEqual(['Drama']);
    });

    it('tells the page which row is highlighted', async () => {
        const user = userEvent.setup();
        const onHighlight = vi.fn();
        render(<Listbox label="Subject" options={subjects} onHighlight={onHighlight} />);
        await user.tab();
        await user.keyboard('{ArrowDown}');
        expect(onHighlight).toHaveBeenLastCalledWith('Biology', expect.anything());
    });

    it('holds a required form back while it has no options', () => {
        render(<form><Listbox label="Subject" name="subject" required options={[]} /></form>);
        expect(document.querySelector('form').checkValidity()).toBe(false);
    });

    it('is drawn disabled inside a disabled fieldset', () => {
        render(<fieldset disabled><Listbox label="Subject" options={subjects} /></fieldset>);
        expect(document.querySelector('.plus-list-box')).toHaveClass('plus-list-box--disabled');
    });
});
