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
    const { onValueChange, ...rest } = props;
    return (
        <PromptInput
            label="Message"
            value={value}
            onValueChange={(text, details) => { setValue(text); onValueChange?.(text, details); }}
            {...rest}
        />
    );
};

describe('PromptInput text', () => {
    it('reports the text, with the event in the details', async () => {
        const onValueChange = vi.fn();
        render(<PromptInput label="Message" onValueChange={onValueChange} />);
        field().focus();
        await typeText('a');
        expect(onValueChange).toHaveBeenLastCalledWith('a', expect.objectContaining({ reason: 'input-change' }));
        expect(onValueChange.mock.lastCall[1].event.target).toBe(field());
    });

    it('leaves the text as it was when the change is canceled', async () => {
        render(<PromptInput label="Message" onValueChange={(_text, details) => details.cancel()} />);
        field().focus();
        await typeText('a');
        expect(field()).toHaveValue('');
    });
});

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
        render(<Modal open title="Compose" onOpenChange={onClose} body={<PromptInput label="Message" skills={SKILLS} />} />);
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
        const onValueChange = vi.fn();
        render(<Controlled onValueChange={onValueChange} />);
        await agent.act({ steps: [{ ref: entryOf(agent).ref, action: 'setValue', args: ['From an agent'] }] });
        expect(onValueChange).toHaveBeenLastCalledWith('From an agent', expect.anything());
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
        expect(send.confirm).toBe('Sends the message\nAsks for an answer from the AI');
        const result = await agent.act({ steps: [{ ref: send.ref, action: 'press', args: [] }] });
        expect(result.ok).toBe(false);
        expect(JSON.stringify(result)).toContain('Needs a person');
        expect(onSubmit).not.toHaveBeenCalled();
    });
});

const pdf = (name) => new File(['x'], name, { type: 'application/pdf' });
const png = (name) => new File(['x'], name, { type: 'image/png' });
// What a drag or paste carries, as a browser hands it over.
const carry = (files, text) => ({
    types: [...(text ? ['text/plain', 'text/html'] : []), 'Files'],
    items: files.map((file) => ({ kind: 'file', type: file.type, getAsFile: () => file })),
    files,
    getData: (type) => ({ 'text/plain': text, 'text/html': text && `<table><tr><td>${text}</td></tr></table>` })[type] ?? '',
});
const paste = (files, text) => fireEvent.paste(field(), { clipboardData: carry(files, text) });
const dropOn = (files) => fireEvent.drop(field(), { dataTransfer: carry(files) });
const pick = (container, files) => fireEvent.change(container.querySelector('input[type="file"]'), { target: { files } });

describe('PromptInput focus after sending', () => {
    it('keeps focus in the text when Send is pressed', async () => {
        const onSubmit = vi.fn();
        render(<PromptInput label="Message" defaultValue="Hello" onSubmit={onSubmit} />);
        await act(() => click(screen.getByRole('button', { name: 'Send' })));
        expect(onSubmit).toHaveBeenCalledWith('Hello', { skill: null, attachments: [] });
        expect(field()).toHaveValue('');
        expect(field()).toHaveFocus();
    });

    it('keeps focus in the text when Enter is pressed on Send, so a second Enter does not stop the reply', async () => {
        const onStop = vi.fn();
        const Chat = () => {
            const [loading, setLoading] = useState(false);
            return <PromptInput label="Message" defaultValue="Hello" isLoading={loading} onSubmit={() => setLoading(true)} onStop={onStop} />;
        };
        render(<Chat />);
        screen.getByRole('button', { name: 'Send' }).focus();
        await press('Enter');
        expect(screen.getByRole('button', { name: 'Stop generating' })).toBeInTheDocument();
        expect(field()).toHaveFocus();
        await press('Enter');
        expect(onStop).not.toHaveBeenCalled();
    });

    it('returns focus to the text when Stop is pressed', async () => {
        const Chat = () => {
            const [loading, setLoading] = useState(true);
            return <PromptInput label="Message" isLoading={loading} onStop={() => setLoading(false)} />;
        };
        render(<Chat />);
        await act(() => click(screen.getByRole('button', { name: 'Stop generating' })));
        expect(field()).toHaveFocus();
    });

    it('leaves focus where the page puts it on send', async () => {
        render(
            <>
                <button type="button" id="next">Next</button>
                <PromptInput label="Message" defaultValue="Hello" onSubmit={() => document.getElementById('next').focus()} />
            </>,
        );
        await act(() => click(screen.getByRole('button', { name: 'Send' })));
        expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    });
});

describe('PromptInput attachments', () => {
    it('takes files from a drop, a paste and the picker, and says how they came in', () => {
        const onAddFiles = vi.fn();
        const { container } = render(<PromptInput label="Message" accept=".pdf" onAddFiles={onAddFiles} />);
        const [a, b, c] = [pdf('a.pdf'), pdf('b.pdf'), pdf('c.pdf')];
        dropOn([a]);
        expect(onAddFiles).toHaveBeenLastCalledWith([a], 'drop');
        paste([b]);
        expect(onAddFiles).toHaveBeenLastCalledWith([b], 'paste');
        pick(container, [c]);
        expect(onAddFiles).toHaveBeenLastCalledWith([c], 'pick');
        expect(onAddFiles).toHaveBeenCalledTimes(3);
    });

    it('takes the same file twice, since the page holds the files', () => {
        const onAddFiles = vi.fn();
        render(<PromptInput label="Message" onAddFiles={onAddFiles} />);
        const a = pdf('a.pdf');
        dropOn([a]);
        dropOn([a]);
        expect(onAddFiles).toHaveBeenCalledTimes(2);
    });

    it('names every file it turns away and takes the rest', () => {
        const onAddFiles = vi.fn();
        render(<PromptInput label="Message" accept=".pdf" onAddFiles={onAddFiles} />);
        const good = pdf('plan.pdf');
        dropOn([png('one.png'), good, png('two.png')]);
        expect(onAddFiles).toHaveBeenCalledWith([good], 'drop');
        expect(screen.getByText("one.png and two.png weren't added. Choose a .pdf file.")).toBeVisible();
    });

    it('names the files past the limit, counting the ones already there', () => {
        const onAddFiles = vi.fn();
        const { rerender } = render(
            <PromptInput label="Message" maxFiles={2} attachments={[{ id: '1', name: 'plan.pdf', status: 'done' }]} onAddFiles={onAddFiles} />,
        );
        const fits = pdf('fits.pdf');
        dropOn([fits, pdf('over.pdf')]);
        expect(onAddFiles).toHaveBeenCalledWith([fits], 'drop');
        const refusal = "over.pdf wasn't added. You can add up to 2 files.";
        expect(screen.getByText(refusal)).toBeVisible();
        // Taking a file away makes room, so the message goes.
        rerender(<PromptInput label="Message" maxFiles={2} attachments={[]} onAddFiles={onAddFiles} />);
        expect(screen.queryByText(refusal)).toBeNull();
    });

    it('adds nothing when it is full', () => {
        const onAddFiles = vi.fn();
        render(<PromptInput label="Message" maxFiles={1} attachments={[{ id: '1', name: 'plan.pdf', status: 'done' }]} onAddFiles={onAddFiles} />);
        paste([pdf('over.pdf')]);
        expect(onAddFiles).not.toHaveBeenCalled();
        expect(screen.getByText("over.pdf wasn't added. Choose one file.")).toBeVisible();
    });

    it('leaves a paste of text alone, even with a picture of it beside it', () => {
        const onAddFiles = vi.fn();
        render(<PromptInput label="Message" onAddFiles={onAddFiles} />);
        // False means the browser's own paste was stopped.
        expect(paste([png('image.png')], 'cells from a sheet')).toBe(true);
        expect(onAddFiles).not.toHaveBeenCalled();
    });

    const holdOver = (...files) => {
        fireEvent.dragEnter(field(), { dataTransfer: carry(files) });
        fireEvent.dragOver(field(), { dataTransfer: carry(files) });
    };
    const box = () => document.querySelector('.plus-field');
    const refusal = () => document.querySelector('.plus-prompt-input__refusal');

    it('draws the ring, with no words, while it holds a file it takes', () => {
        render(<PromptInput label="Message" accept=".pdf" onAddFiles={vi.fn()} />);
        const { textContent } = document.body;
        holdOver(pdf('a.pdf'));
        expect(box()).toHaveClass('plus-field--focus');
        expect(box()).not.toHaveClass('plus-field--disabled');
        expect(document.body).toHaveTextContent(textContent, { normalizeWhitespace: false });
        fireEvent.dragLeave(field(), { dataTransfer: carry([]) });
        expect(box()).not.toHaveClass('plus-field--focus');
    });

    it('only looks disabled, with no words, while it holds a wrong file', () => {
        render(<PromptInput label="Message" accept=".pdf" defaultValue="Read these notes" onAddFiles={vi.fn()} />);
        act(() => field().focus());
        const { textContent } = document.body;
        holdOver(png('a.png'));
        expect(box()).toHaveClass('plus-field--disabled');
        expect(document.body).toHaveTextContent(textContent, { normalizeWhitespace: false });
        expect(field()).toBeEnabled();
        expect(field()).toHaveFocus();
        expect(field()).toHaveValue('Read these notes');
        fireEvent.dragLeave(field(), { dataTransfer: carry([]) });
        expect(box()).not.toHaveClass('plus-field--disabled');
    });

    it('does nothing when that wrong file is dropped', async () => {
        const onAddFiles = vi.fn();
        render(<PromptInput label="Message" accept=".pdf" defaultValue="Read these notes" onAddFiles={onAddFiles} />);
        act(() => field().focus());
        holdOver(png('wrong.png'));
        // False means the drop was stopped, so the browser never opens the file.
        expect(dropOn([png('wrong.png')])).toBe(false);
        await act(() => new Promise((done) => { setTimeout(done, 200); }));
        expect(onAddFiles).not.toHaveBeenCalled();
        expect(refusal()).toBeNull();
        expect(heard()).not.toContain('wrong.png');
        expect(box()).not.toHaveClass('plus-field--disabled');
        expect(field()).toHaveFocus();
        expect(field()).toHaveValue('Read these notes');
    });

    it('says why a file is refused when the drag looked fine', () => {
        render(<PromptInput label="Message" accept=".pdf" onAddFiles={vi.fn()} />);
        // A browser gives no type for a file it doesn't know.
        const unknown = new File(['x'], 'notes.xyz');
        holdOver(unknown);
        expect(box()).toHaveClass('plus-field--focus');
        dropOn([unknown]);
        expect(refusal()).toHaveTextContent("notes.xyz wasn't added. Choose a .pdf file.");
    });

    it('takes the right files of a mixed drag and names the wrong ones', () => {
        const onAddFiles = vi.fn();
        render(<PromptInput label="Message" accept=".pdf" onAddFiles={onAddFiles} />);
        const mixed = [pdf('plan.pdf'), png('a.png')];
        holdOver(...mixed);
        dropOn(mixed);
        expect(onAddFiles).toHaveBeenCalledWith([mixed[0]], 'drop');
        expect(refusal()).toHaveTextContent("a.png wasn't added. Choose a .pdf file.");
    });

    it('says when a dropped file is one too many', () => {
        render(<PromptInput label="Message" accept=".pdf" maxFiles={1} attachments={[{ id: '1', name: 'plan.pdf', status: 'done' }]} onAddFiles={vi.fn()} />);
        holdOver(pdf('over.pdf'));
        dropOn([pdf('over.pdf')]);
        expect(refusal()).toHaveTextContent("over.pdf wasn't added. Choose one file.");
    });

    it('takes no files while disabled, or without a page to hold them', () => {
        const onAddFiles = vi.fn();
        const { rerender } = render(<PromptInput label="Message" disabled onAddFiles={onAddFiles} />);
        dropOn([pdf('a.pdf')]);
        expect(onAddFiles).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: 'Attach files' })).toBeDisabled();
        rerender(<PromptInput label="Message" />);
        expect(screen.queryByRole('button', { name: 'Attach files' })).toBeNull();
        dropOn([pdf('a.pdf')]);
        expect(onAddFiles).not.toHaveBeenCalled();
    });

    it('leaves attaching to the person', async () => {
        const agent = createAgent();
        const onAddFiles = vi.fn();
        render(<PromptInput label="Message" accept=".pdf" onAddFiles={onAddFiles} />);
        const files = agent.snapshot().find((item) => item.component === 'file-input');
        for (const action of ['addFiles', 'setValue']) {
            await agent.act({ steps: [{ ref: files.ref, action, args: [[png('a.png'), pdf('a.pdf')]] }] });
        }
        expect(onAddFiles).not.toHaveBeenCalled();
        expect(document.querySelector('.plus-prompt-input__refusal')).toBeNull();
    });
});

describe('PromptInput announcements', () => {
    const refused = "setup.exe wasn't added. Choose a .pdf file.";
    const drop = (name) => paste([new File(['x'], name, { type: 'application/x-msdownload' })]);

    it('says a refused file again when the same file is refused twice', async () => {
        render(<PromptInput label="Message" accept=".pdf" onAddFiles={vi.fn()} />);
        drop('setup.exe');
        await waitFor(() => expect(heard()).toBe(refused));
        drop('setup.exe');
        expect(heard()).toBe('');
        await waitFor(() => expect(heard()).toBe(refused));
    });

    it('says which file was added', async () => {
        render(<PromptInput label="Message" accept=".pdf" onAddFiles={vi.fn()} />);
        paste([pdf('plan.pdf')]);
        await waitFor(() => expect(heard()).toBe('plan.pdf added.'));
    });

    it('is heard from inside a Modal, whose page behind is out of reach', async () => {
        render(<Modal open title="Ask" onOpenChange={() => {}}><PromptInput label="Message" accept=".pdf" onAddFiles={vi.fn()} /></Modal>);
        await waitFor(() => expect(field()).toBeInTheDocument());
        drop('setup.exe');
        await waitFor(() => expect(heard()).toBe(refused));
        expect(document.querySelector('[data-ui-sdk-announcer][aria-live="polite"]').closest('[inert], [aria-hidden="true"]')).toBeNull();
    });
});

describe('PromptInput earlier messages', () => {
    const history = ['Summarize today', 'Draft a note to Maya'];

    it('brings them back with ArrowUp and returns the draft with ArrowDown', async () => {
        render(<PromptInput label="Message" history={history} />);
        field().focus();
        await typeText('half');
        field().setSelectionRange(0, 0);
        await press('ArrowUp');
        expect(field()).toHaveValue('Draft a note to Maya');
        field().setSelectionRange(0, 0);
        await press('ArrowUp');
        expect(field()).toHaveValue('Summarize today');
        await press('ArrowDown', 'ArrowDown');
        expect(field()).toHaveValue('half');
    });

    it('leaves the arrows to the caret below the first line, and to an open list', async () => {
        render(<PromptInput label="Message" history={history} mentions={MENTIONS} defaultValue={'one\ntwo'} />);
        field().focus();
        field().setSelectionRange(7, 7);
        await press('ArrowUp');
        expect(field()).toHaveValue('one\ntwo');
        fireEvent.change(field(), { target: { value: '' } });
        await typeText('@');
        await list('Mentions');
        await press('ArrowUp');
        expect(field()).toHaveValue('@');
    });
});

describe('PromptInput for an agent', () => {
    it('names who can be mentioned and writes one, without opening the list', async () => {
        render(<PromptInput label="Message" mentions={MENTIONS} />);
        const agent = createAgent();
        const entry = agent.snapshot().find((each) => each.component === 'prompt-input');
        expect(entry.mentions).toContain('Sam Ortiz');
        await act(() => agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args: ['Ask @sa'] }] }));
        await act(() => agent.act({ steps: [{ ref: entry.ref, action: 'mention', args: ['Sam Ortiz'] }] }));
        await waitFor(() => expect(field()).toHaveValue('Ask @Sam Ortiz '));
    });
});
