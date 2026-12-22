// @vitest-environment jsdom
import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    Button, Cascader, DatePicker, Dialog, FileItem, Flag, FooterActions, Modal, SectionMessage, Sidebar, SortableList, Tag, TagInput,
} from '@/components';
import TableBulkActions from '@/components/text-and-data-display/Table/TableBulkActions';

/**
 * `data-agent-confirm` marks an action only a person may run. An agent with
 * nobody there to answer is refused, whichever component draws the action.
 */
const MARK = 'Messages the tutor';
const REFUSED = `Needs a person: "${MARK}"`;

const run = (agent, ...step) => {
    const [ref, action, ...args] = step;
    return agent.act({ steps: [{ ref, action, args }] });
};

const expectRefused = async (agent, step, onRun) => {
    const result = await run(agent, ...step);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).toContain(JSON.stringify(REFUSED).slice(1, -1));
    expect(onRun).not.toHaveBeenCalled();
};

const refOf = (agent, component) => agent.snapshot().find((entry) => entry.component === component).ref;
const refNamed = (agent, label) => agent.snapshot().find((entry) => entry.label === label).ref;

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('data-agent-confirm survives', () => {
    it.each([
        ['Dialog', (buttons) => <Dialog title="Send it?" {...buttons} />],
        ['Modal drawn in place', (buttons) => <Modal open inline title="Send it?" {...buttons} />],
        ['Modal over the page', (buttons) => <Modal open title="Send it?" {...buttons} />],
        ['Confirm drawn in place', (buttons) => <Modal type="confirm" open inline title="Send it?" {...buttons} />],
        ['Confirm over the page', (buttons) => <Modal type="confirm" open title="Send it?" {...buttons} />],
    ])('%s: on both footer buttons, each on its own', async (_, draw) => {
        const agent = createAgent();
        const onSend = vi.fn();
        const onDiscard = vi.fn();
        const { rerender } = render(draw({
            primaryButton: { text: 'Send', onClick: onSend, 'data-agent-confirm': MARK },
            secondaryButton: { text: 'Discard', onClick: onDiscard },
        }));
        await expectRefused(agent, ['Send', 'press'], onSend);
        expect((await run(agent, 'Discard', 'press')).ok).toBe(true);
        expect(onDiscard).toHaveBeenCalledTimes(1);

        onDiscard.mockClear();
        rerender(draw({
            primaryButton: { text: 'Send', onClick: onSend },
            secondaryButton: { text: 'Discard', onClick: onDiscard, 'data-agent-confirm': MARK },
        }));
        await expectRefused(agent, ['Discard', 'press'], onDiscard);
    });

    describe.each([['a person', true], ['an agent', false]])('Confirm opened by %s', (_, byPerson) => {
        const Notes = ({ onDelete, inFooter }) => {
            const [isOpen, setOpen] = useState(false);
            const close = () => setOpen(false);
            const answers = {
                secondaryButton: { text: 'Keep note', onClick: close },
                primaryButton: { text: 'Delete it', appearance: 'danger', onClick: onDelete, 'data-agent-confirm': MARK },
            };
            const footer = (
                <FooterActions>
                    <Button text="Keep note" onClick={close} />
                    <Button text="Delete it" appearance="danger" onClick={onDelete} data-agent-confirm={MARK} />
                </FooterActions>
            );
            return (
                <>
                    <Button text="Delete note" onClick={() => setOpen(true)} />
                    <Modal type="confirm" open={isOpen} title="Delete note?" body="This cannot be undone." onOpenChange={(open) => !open && close()} {...(inFooter ? { footer } : answers)} />
                </>
            );
        };
        const open = async (agent) => {
            if (byPerson) fireEvent.click(screen.getByRole('button', { name: 'Delete note' }));
            else expect((await run(agent, 'Delete note', 'press')).ok).toBe(true);
            await screen.findByRole('alertdialog', { name: 'Delete note?' });
        };

        it.each([['its own buttons', false], ['a custom footer', true]])('with %s: an agent reads it and cannot answer yes', async (__, inFooter) => {
            const agent = createAgent();
            const onDelete = vi.fn();
            render(<Notes onDelete={onDelete} inFooter={inFooter} />);
            await open(agent);
            expect(agent.snapshot().find((entry) => entry.component === 'dialog')).toMatchObject({ label: 'Delete note?', open: true });
            await expectRefused(agent, [refNamed(agent, 'Delete it'), 'press'], onDelete);
            expect(screen.getByRole('alertdialog')).toBeInTheDocument();
            fireEvent.click(screen.getByRole('button', { name: 'Delete it' }));
            expect(onDelete).toHaveBeenCalledTimes(1);
        });

        it.each([
            ['the safe choice', (agent) => run(agent, refNamed(agent, 'Keep note'), 'press')],
            ['setOpen', (agent) => run(agent, refOf(agent, 'dialog'), 'setOpen', false)],
        ])('an agent cancels it with %s', async (__, cancel) => {
            const agent = createAgent();
            const onDelete = vi.fn();
            render(<Notes onDelete={onDelete} />);
            await open(agent);
            expect((await cancel(agent)).ok).toBe(true);
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            expect(onDelete).not.toHaveBeenCalled();
        });
    });

    it('Modal: a person still presses a marked button', () => {
        const onSend = vi.fn();
        render(<Modal open title="Send it?" primaryButton={{ text: 'Send', onClick: onSend, 'data-agent-confirm': MARK }} />);
        fireEvent.click(screen.getByRole('button', { name: 'Send' }));
        expect(onSend).toHaveBeenCalledTimes(1);
    });

    it('Section message: on one action, leaving the others free', async () => {
        const agent = createAgent();
        const onSend = vi.fn();
        const onRead = vi.fn();
        render(
            <SectionMessage
                title="Fill-in open"
                actions={[{ text: 'Take it', onClick: onSend, 'data-agent-confirm': MARK }, { text: 'Read more', onClick: onRead }]}
            >
                One session needs a tutor.
            </SectionMessage>,
        );
        const ref = refOf(agent, 'section-message');
        await expectRefused(agent, [ref, 'choose', 'Take it'], onSend);
        expect((await run(agent, ref, 'choose', 'Read more')).ok).toBe(true);
        expect(onRead).toHaveBeenCalledTimes(1);
        fireEvent.click(screen.getByRole('button', { name: 'Take it' }));
        expect(onSend).toHaveBeenCalledTimes(1);
    });

    it.each(['normal', 'success'])('Flag (%s): on one action, leaving the others free', async (appearance) => {
        const agent = createAgent();
        const onUndo = vi.fn();
        const onOpen = vi.fn();
        render(
            <Flag
                title="Excused"
                appearance={appearance}
                defaultExpanded
                actions={[{ text: 'Undo', onClick: onUndo, 'data-agent-confirm': MARK }, { text: 'Open', onClick: onOpen }]}
            />,
        );
        // A default flag's actions are links an agent presses through the toast; a bold one's are Buttons of their own.
        const step = (text) => (appearance === 'normal' ? [refOf(agent, 'toast'), 'press', text] : [refNamed(agent, text), 'press']);
        await expectRefused(agent, step('Undo'), onUndo);
        expect((await run(agent, ...step('Open'))).ok).toBe(true);
        expect(onOpen).toHaveBeenCalledTimes(1);
    });

    it('Flag: on the flag itself, so an agent cannot dismiss it', async () => {
        const agent = createAgent();
        const onDismiss = vi.fn();
        render(<Flag title="Excused" onOpenChange={onDismiss} data-agent-confirm={MARK} />);
        await expectRefused(agent, [refOf(agent, 'flag'), 'dismiss'], onDismiss);
        await expectRefused(agent, [refNamed(agent, 'Dismiss flag'), 'press'], onDismiss);
        fireEvent.click(screen.getByRole('button', { name: 'Dismiss flag' }));
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('Sortable list: on the whole list', async () => {
        const agent = createAgent();
        const onRemove = vi.fn();
        render(<SortableList label="Tutors" items={[{ id: 'a', label: 'Ana' }, { id: 'b', label: 'Ben' }]} onRemove={onRemove} data-agent-confirm={MARK} />);
        await expectRefused(agent, [refOf(agent, 'sortable-list'), 'remove', 'Ana'], onRemove);
        await expectRefused(agent, ['Remove Ana', 'press'], onRemove);
    });

    it('Sortable list: on one item, leaving the others free', async () => {
        const agent = createAgent();
        const onRemove = vi.fn();
        render(
            <SortableList
                label="Tutors"
                items={[{ id: 'a', label: 'Ana', 'data-agent-confirm': MARK }, { id: 'b', label: 'Ben' }]}
                onRemove={onRemove}
            />,
        );
        const ref = refOf(agent, 'sortable-list');
        await expectRefused(agent, [ref, 'remove', 'Ana'], onRemove);
        await expectRefused(agent, [ref, 'remove', 'a'], onRemove);
        await expectRefused(agent, ['Remove Ana', 'press'], onRemove);
        expect((await run(agent, ref, 'remove', 'Ben')).ok).toBe(true);
        expect(onRemove).toHaveBeenCalledWith('b');
    });

    it('File item: on the row and on its Delete popup', async () => {
        const agent = createAgent();
        const onRemove = vi.fn();
        render(<FileItem name="plan.pdf" status="done" removal="delete" onRemove={onRemove} data-agent-confirm={MARK} />);
        await expectRefused(agent, [refOf(agent, 'file-item'), 'remove'], onRemove);
        fireEvent.click(screen.getByRole('button', { name: 'Delete plan.pdf' }));
        await screen.findByText('This will permanently delete plan.pdf.');
        await expectRefused(agent, [refNamed(agent, 'Delete'), 'press'], onRemove);
    });

    it('File item: a permanent delete is marked without being asked, a plain remove is not', async () => {
        const agent = createAgent();
        const onRemove = vi.fn();
        const { rerender } = render(<FileItem name="plan.pdf" status="done" removal="delete" onRemove={onRemove} />);
        fireEvent.click(screen.getByRole('button', { name: 'Delete plan.pdf' }));
        await screen.findByText('This will permanently delete plan.pdf.');
        const result = await run(agent, refNamed(agent, 'Delete'), 'press');
        expect(JSON.stringify(result)).toContain('Permanently deletes plan.pdf');
        expect(onRemove).not.toHaveBeenCalled();

        rerender(<FileItem name="plan.pdf" status="done" removal="remove" onRemove={onRemove} />);
        expect((await run(agent, refOf(agent, 'file-item'), 'remove')).ok).toBe(true);
        expect(onRemove).toHaveBeenCalledTimes(1);
    });

    it.each([false, ''])('File item: %j is never the sentence', async (mark) => {
        const agent = createAgent();
        const onRemove = vi.fn();
        render(<FileItem name="plan.pdf" status="done" removal="delete" onRemove={onRemove} data-agent-confirm={mark} />);
        expect(agent.snapshot().find((entry) => entry.component === 'file-item').confirm).toBe(mark === false ? undefined : 'This needs a person.');
        fireEvent.click(screen.getByRole('button', { name: 'Delete plan.pdf' }));
        await screen.findByText('This will permanently delete plan.pdf.');
        const result = await run(agent, refNamed(agent, 'Delete'), 'press');
        expect(JSON.stringify(result)).toContain('Permanently deletes plan.pdf');
        expect(onRemove).not.toHaveBeenCalled();
    });

    describe('Tag input', () => {
        const draw = (props) => {
            const calls = { onValueChange: vi.fn(), onDelete: vi.fn(), onColorChange: vi.fn() };
            render(<TagInput label="Tutors" options={['Ana', 'Ben']} defaultValue={['Ana']} {...calls} {...props} />);
            return { agent: createAgent(), ...calls };
        };
        const openMenu = async () => {
            fireEvent.focus(screen.getByRole('combobox'));
            await screen.findByRole('listbox');
            fireEvent.click(await screen.findByRole('button', { name: /^Options for/ }));
            await screen.findByRole('option', { name: 'Delete' });
        };

        it('marked: its actions and a tag\'s remove button', async () => {
            const { agent, onValueChange } = draw({ 'data-agent-confirm': MARK });
            const ref = refOf(agent, 'tag-input');
            await expectRefused(agent, [ref, 'removeTag', 'Ana'], onValueChange);
            await expectRefused(agent, [ref, 'addTag', 'Ben'], onValueChange);
            await expectRefused(agent, [refOf(agent, 'tag'), 'remove'], onValueChange);
        });

        it('marked: its list', async () => {
            const { agent, onValueChange } = draw({ 'data-agent-confirm': MARK });
            fireEvent.focus(screen.getByRole('combobox'));
            await screen.findByRole('listbox');
            await expectRefused(agent, [refOf(agent, 'combobox'), 'setValue', ['Ana', 'Ben']], onValueChange);
        });

        it('marked: its option menu', async () => {
            const { agent, onDelete, onColorChange } = draw({ 'data-agent-confirm': MARK });
            await openMenu();
            const menu = refOf(agent, 'listbox');
            await expectRefused(agent, [menu, 'setValue', 'Delete'], onDelete);
            await expectRefused(agent, [menu, 'setValue', 'Teal'], onColorChange);
        });

        it('unmarked: only deleting a shared option needs a person', async () => {
            const { agent, onDelete, onColorChange } = draw();
            const direct = await run(agent, refOf(agent, 'tag-input'), 'deleteOption', 'Ben');
            expect(direct.ok).toBe(false);
            await openMenu();
            const menu = refOf(agent, 'listbox');
            const result = await run(agent, menu, 'setValue', 'Delete');
            expect(JSON.stringify(result)).toContain('Permanently deletes the option Ana');
            expect(onDelete).not.toHaveBeenCalled();
            expect((await run(agent, menu, 'setValue', 'Teal')).ok).toBe(true);
            expect(onColorChange).toHaveBeenCalledTimes(1);
        });

        it('a person still deletes an option', async () => {
            const { onDelete } = draw();
            await openMenu();
            fireEvent.click(screen.getByRole('option', { name: 'Delete' }));
            expect(onDelete).toHaveBeenCalledWith('Ana');
        });
    });

    it.each([['', {}], [' with a link', { href: '/tutors/ana' }]])('Tag%s: on the tag, so an agent cannot remove it', async (_, link) => {
        const agent = createAgent();
        const onRemove = vi.fn();
        render(<Tag {...link} isRemovable onAfterRemoveAction={onRemove} data-agent-confirm={MARK}>Ana</Tag>);
        await expectRefused(agent, ['Ana', 'remove'], onRemove);
        fireEvent.click(screen.getByRole('button', { name: 'Remove Ana' }));
        expect(onRemove).toHaveBeenCalledTimes(1);
    });

    it('Cascader: on the field, which its open list does not get around', async () => {
        const agent = createAgent();
        const onValueChange = vi.fn();
        render(<Cascader label="Region" options={['Wales', 'England']} onValueChange={onValueChange} data-agent-confirm={MARK} />);
        fireEvent.click(screen.getByRole('combobox', { name: 'Region' }));
        await screen.findByRole('listbox');
        const lists = agent.snapshot().filter((entry) => entry.component === 'listbox');
        for (const { ref } of lists) await run(agent, ref, 'setValue', 'Wales');
        expect(onValueChange).not.toHaveBeenCalled();
        await expectRefused(agent, ['Region', 'setValue', ['Wales']], onValueChange);
    });

    it('Sidebar: around it, on a row and on an open tab', async () => {
        const agent = createAgent();
        const onOpen = vi.fn();
        const groups = [{
            id: 'main',
            items: [{ id: 'sessions', text: 'Sessions' }, { id: 'students', text: 'Students', href: '/students' }],
        }];
        const draw = (tabs) => (
            <div data-agent-confirm={MARK}>
                <Sidebar storageKey={null} groups={groups} tabs={tabs} onSelect={onOpen} onSelectTab={onOpen} onCloseTab={onOpen} />
            </div>
        );
        const { rerender } = render(draw({ sessions: [{ id: 't1', label: 'Rosa Chen' }] }));
        for (const ref of ['Sessions', 'Students', 'Rosa Chen', 'Close Rosa Chen']) await expectRefused(agent, [ref, 'press'], onOpen);
        rerender(draw({}));
        await expectRefused(agent, ['Sessions', 'press'], onOpen);
        fireEvent.click(screen.getByRole('button', { name: 'Sessions' }));
        expect(onOpen).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['a tag that selects', <Tag key="t" isSelected={false}>Ana</Tag>],
        ['a link', <Tag key="l" href="/ana">Ana</Tag>],
        ['a link with a remove button', <Tag key="r" href="/ana" isRemovable>Ana</Tag>],
    ])('Tag: around %s, on a press', async (_, tag) => {
        const agent = createAgent();
        const onOpen = vi.fn((event) => event.preventDefault());
        render(<div data-agent-confirm={MARK}>{React.cloneElement(tag, { onClick: onOpen })}</div>);
        await expectRefused(agent, ['Ana', 'press'], onOpen);
    });

    it('Tag and Cascader: around them', async () => {
        const agent = createAgent();
        const onRun = vi.fn();
        render(
            <div data-agent-confirm={MARK}>
                <Tag isRemovable onAfterRemoveAction={onRun}>Ana</Tag>
                <Cascader label="Region" options={['Wales', 'England']} onValueChange={onRun} />
            </div>,
        );
        await expectRefused(agent, ['Ana', 'remove'], onRun);
        await expectRefused(agent, ['Region', 'setValue', ['Wales']], onRun);
    });

    it('Table bulk actions: on a button and in the overflow menu', async () => {
        const agent = createAgent();
        const onSend = vi.fn();
        const onExport = vi.fn();
        const onRemove = vi.fn();
        render(
            <TableBulkActions
                count={2}
                actions={[
                    { label: 'Remind', onClick: onSend, 'data-agent-confirm': MARK },
                    { label: 'Export', onClick: onExport },
                    { label: 'Copy', onClick: () => {} },
                    { label: 'Remove', onClick: onRemove, 'data-agent-confirm': MARK },
                ]}
            />,
        );
        await expectRefused(agent, ['Remind', 'press'], onSend);
        await expectRefused(agent, ['More actions', 'press', 'Remove'], onRemove);
        expect((await run(agent, 'Export', 'press')).ok).toBe(true);
        expect(onExport).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['on the field', (props) => <DatePicker aria-label="Due" defaultValue="2026-10-21" today="2026-10-21" {...props} />],
        ['on a field with presets', (props) => <DatePicker aria-label="Due" presets defaultValue={['2026-10-20', '2026-10-21']} today="2026-10-21" {...props} />],
        ['on a filter', (props) => <DatePicker label="Due" defaultValue={['2026-10-20', '2026-10-21']} today="2026-10-21" {...props} />],
    ])('DatePicker: %s, closed and with its calendar open', async (_, draw) => {
        const agent = createAgent();
        const onChange = vi.fn();
        render(draw({ onValueChange: onChange, 'data-agent-confirm': MARK }));
        const next = Array.isArray(agent.snapshot().find((entry) => entry.component === 'date-picker').value)
            ? ['2026-10-01', '2026-10-02'] : '2026-10-01';
        for (const open of [false, true]) {
            if (open) fireEvent.click(screen.queryByRole('combobox') ?? screen.getByRole('button', { name: /Due/ }));
            expect(Boolean(screen.queryByRole('dialog'))).toBe(open);
            await expectRefused(agent, [refOf(agent, 'date-picker'), 'setValue', next], onChange);
            await expectRefused(agent, [refOf(agent, 'date-picker'), 'clear'], onChange);
            // Nothing else on the page changes the dates.
            expect(agent.snapshot().filter((entry) => !entry.offPage).map((entry) => entry.label).filter((name) => /^(Clear|Apply)|October/.test(name))).toEqual([]);
        }
    });
});
