import React, { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { heard } from '@/lib/heard';
import { click, keys, type } from '@/lib/trustedInput';
import { PromptInput } from '@/components';
import Modal from '../../containers/Modal';

afterEach(cleanup);

const SKILLS = [
    { value: 'summarize', label: 'Summarize', description: 'Shorten what is on the page', icon: 'list' },
    { value: 'translate', label: 'Translate', description: 'Into another language' },
    { value: 'tone', label: 'Change tone' },
];
const MENTIONS = [
    { value: 'maya', label: 'Maya K.', description: 'Program lead' },
    { value: 'sam', label: 'Sam Ortiz' },
    { value: 'lee', label: 'Lee Park', icon: 'user' },
];

const field = () => screen.getByRole('textbox', { name: 'Message' });
const typeText = (text) => act(() => type(text));
const press = (...names) => act(() => keys(...names));
const list = (name) => screen.findByRole('listbox', { name });
const gone = (name) => waitFor(() => expect(screen.queryByRole('listbox', { name })).toBeNull());

const Controlled = (props) => {
    const [value, setValue] = useState('');
    const { onChange, ...rest } = props;
    return (
        <PromptInput
            label="Message"
            value={value}
            onChange={(event) => { setValue(event.target.value); onChange?.(event); }}
            {...rest}
        />
    );
};

describe('PromptInput lists', () => {
    it('lists skills after a slash, filters, and Enter picks one and removes the typed text', async () => {
        const onSkillChange = vi.fn();
        render(<PromptInput label="Message" skills={SKILLS} onSkillChange={onSkillChange} />);
        field().focus();
        await typeText('/');
        const skills = await list('Skills');
        expect(within(skills).getAllByRole('option')).toHaveLength(3);
        // Focus stays in the text, which keeps its role.
        expect(field()).toHaveFocus();
        expect(field()).toHaveAttribute('aria-controls');

        await typeText('tr');
        await waitFor(() => expect(within(skills).getAllByRole('option')).toHaveLength(1));
        expect(within(skills).getByRole('option')).toHaveAttribute('aria-selected', 'true');
        await press('Enter');

        await gone('Skills');
        expect(field()).toHaveValue('');
        expect(onSkillChange).toHaveBeenCalledTimes(1);
        expect(onSkillChange).toHaveBeenCalledWith('translate');
        expect(screen.getByRole('button', { name: 'Remove skill Translate' })).toBeInTheDocument();
        expect(field()).toHaveFocus();
    });

    it('does the same in a controlled field', async () => {
        const onSkillChange = vi.fn();
        render(<Controlled skills={SKILLS} onSkillChange={onSkillChange} />);
        field().focus();
        await typeText('/sum');
        await list('Skills');
        await press('Enter');
        await gone('Skills');
        expect(field()).toHaveValue('');
        expect(onSkillChange).toHaveBeenCalledWith('summarize');
    });

    it('lists mentions after an at sign, and a pick writes the name in the text', async () => {
        render(<PromptInput label="Message" mentions={MENTIONS} />);
        field().focus();
        await typeText('@');
        const mentions = await list('Mentions');
        expect(within(mentions).getAllByRole('option')).toHaveLength(3);
        await typeText('ma');
        await waitFor(() => expect(within(mentions).getAllByRole('option')).toHaveLength(1));
        await press('Enter');
        await gone('Mentions');
        expect(field()).toHaveValue('@Maya K. ');
        expect(screen.queryByRole('button', { name: 'Skills' })).toBeNull();
    });

    it('closes only the list on Escape and keeps the text', async () => {
        const onSubmit = vi.fn();
        render(<PromptInput label="Message" skills={SKILLS} onSubmit={onSubmit} />);
        field().focus();
        await typeText('note /');
        await list('Skills');
        await press('Escape');
        await gone('Skills');
        expect(field()).toHaveValue('note /');
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('closes only the list on Escape inside a Modal', async () => {
        const onClose = vi.fn();
        render(<Modal open title="Compose" onClose={onClose} body={<PromptInput label="Message" skills={SKILLS} />} />);
        await screen.findByRole('dialog', { name: 'Compose' });
        field().focus();
        await typeText('/');
        await list('Skills');
        await press('Escape');
        await gone('Skills');
        expect(field()).toHaveValue('/');
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog', { name: 'Compose' })).toBeInTheDocument();
    });

    it('closes when nothing matches, and Enter then sends', async () => {
        const onSubmit = vi.fn();
        render(<PromptInput label="Message" skills={SKILLS} onSubmit={onSubmit} />);
        field().focus();
        await typeText('/zzz');
        await gone('Skills');
        await press('Enter');
        expect(onSubmit).toHaveBeenCalledTimes(1);
        expect(onSubmit.mock.calls[0][0]).toBe('/zzz');
    });

    it('opens and closes from the Skills button', async () => {
        render(<PromptInput label="Message" skills={SKILLS} />);
        const button = screen.getByRole('button', { name: 'Skills' });
        expect(button).toHaveAttribute('aria-expanded', 'false');
        await act(() => click(button));
        await list('Skills');
        expect(field()).toHaveValue('/');
        expect(button).toHaveAttribute('aria-expanded', 'true');
        await act(() => click(button));
        await gone('Skills');
        expect(button).toHaveAttribute('aria-expanded', 'false');
    });
});

describe('PromptInput disabled', () => {
    it('is disabled by `disabled`', () => {
        const { rerender } = render(<PromptInput label="Message" disabled />);
        expect(field()).toBeDisabled();
        rerender(<PromptInput label="Message" disabled={false} />);
        expect(field()).toBeEnabled();
    });

    it('does not bring an open list back after being disabled', async () => {
        const { rerender } = render(<PromptInput label="Message" skills={SKILLS} />);
        field().focus();
        await typeText('/');
        await list('Skills');
        rerender(<PromptInput label="Message" skills={SKILLS} disabled />);
        await gone('Skills');
        rerender(<PromptInput label="Message" skills={SKILLS} />);
        expect(screen.getByRole('button', { name: 'Skills' })).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('listbox')).toBeNull();
    });

    it('offers no list while disabled', () => {
        render(<PromptInput label="Message" skills={SKILLS} disabled />);
        expect(screen.getByRole('button', { name: 'Skills' })).toBeDisabled();
    });
});

describe('PromptInput for an agent', () => {
    const entryOf = (agent) => agent.snapshot().find((item) => item.component === 'prompt-input');

    it('reads its state', () => {
        const agent = createAgent();
        render(
            <PromptInput
                label="Message"
                defaultValue="Hello"
                skills={SKILLS}
                defaultSkill="tone"
                attachments={[{ id: '1', name: 'plan.pdf', status: 'done' }]}
                onAddFiles={() => {}}
            />,
        );
        expect(entryOf(agent)).toMatchObject({
            value: 'Hello',
            skill: 'tone',
            skills: ['summarize', 'translate', 'tone'],
            attachments: [{ name: 'plan.pdf', status: 'done' }],
            loading: false,
            canSend: true,
            disabled: false,
        });
        expect(entryOf(agent).actions).toEqual(expect.arrayContaining(['setValue', 'setSkill']));
        expect(entryOf(agent).actions).not.toContain('send');
    });

    it('drafts text in an uncontrolled field', async () => {
        const agent = createAgent();
        render(<PromptInput label="Message" />);
        const result = await agent.act({ steps: [{ ref: entryOf(agent).ref, action: 'setValue', args: ['A draft'] }] });
        expect(result.ok).toBe(true);
        expect(field()).toHaveValue('A draft');
        await agent.act({ steps: [{ ref: entryOf(agent).ref, action: 'setValue', args: [42] }] });
        expect(field()).toHaveValue('A draft');
    });

    it('drafts text in a controlled field, so its owner hears it', async () => {
        const agent = createAgent();
        const onChange = vi.fn();
        render(<Controlled onChange={onChange} />);
        await agent.act({ steps: [{ ref: entryOf(agent).ref, action: 'setValue', args: ['From an agent'] }] });
        expect(onChange).toHaveBeenCalled();
        expect(field()).toHaveValue('From an agent');
        expect(entryOf(agent).value).toBe('From an agent');
    });

    it('sets and removes a skill, and ignores an unknown one', async () => {
        const agent = createAgent();
        const onSkillChange = vi.fn();
        render(<PromptInput label="Message" skills={SKILLS} onSkillChange={onSkillChange} />);
        const run = (value) => agent.act({ steps: [{ ref: entryOf(agent).ref, action: 'setSkill', args: [value] }] });
        await run('translate');
        expect(onSkillChange).toHaveBeenLastCalledWith('translate');
        expect(entryOf(agent).skill).toBe('translate');
        await run('nope');
        expect(entryOf(agent).skill).toBe('translate');
        await run(null);
        expect(onSkillChange).toHaveBeenLastCalledWith(null);
        expect(entryOf(agent).skill).toBeNull();
    });

    it('cannot send without a person', async () => {
        const agent = createAgent();
        const onSubmit = vi.fn();
        render(<PromptInput label="Message" defaultValue="Hello" onSubmit={onSubmit} />);
        const send = agent.snapshot().find((item) => item.label === 'Send');
        expect(send.confirm).toBe('Sends the message');
        const result = await agent.act({ steps: [{ ref: send.ref, action: 'press', args: [] }] });
        expect(result.ok).toBe(false);
        expect(JSON.stringify(result)).toContain('Needs a person');
        expect(onSubmit).not.toHaveBeenCalled();
    });
});

describe('PromptInput announcements', () => {
    const drop = (name) => fireEvent.paste(field(), {
        clipboardData: { files: [new File(['x'], name, { type: 'application/x-msdownload' })] },
    });
    const refused = 'setup.exe is not a file type you can attach.';

    it('says a refused file again when the same file is refused twice', async () => {
        render(<PromptInput label="Message" accept=".pdf" onAddFiles={vi.fn()} />);
        drop('setup.exe');
        await waitFor(() => expect(heard()).toBe(refused));
        drop('setup.exe');
        expect(heard()).toBe('');
        await waitFor(() => expect(heard()).toBe(refused));
    });

    it('is heard from inside a Modal, whose page behind is out of reach', async () => {
        render(<Modal open title="Ask" onOpenChange={() => {}}><PromptInput label="Message" accept=".pdf" onAddFiles={vi.fn()} /></Modal>);
        await waitFor(() => expect(field()).toBeInTheDocument());
        drop('setup.exe');
        await waitFor(() => expect(heard()).toBe(refused));
        expect(document.querySelector('[data-ui-sdk-announcer][aria-live="polite"]').closest('[inert], [aria-hidden="true"]')).toBeNull();
    });
});
