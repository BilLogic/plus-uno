// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    Dialog, FileItem, Flag, Modal, SectionMessage, SortableList, TagInput,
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

    it.each(['normal', 'success'])('Flag (%s): on one action', (appearance) => {
        render(
            <Flag
                title="Excused"
                appearance={appearance}
                defaultExpanded
                actions={[{ text: 'Undo', onClick: () => {}, 'data-agent-confirm': MARK }, { text: 'Open' }]}
            />,
        );
        expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute('data-agent-confirm', MARK);
        expect(screen.getByRole('button', { name: 'Open' })).not.toHaveAttribute('data-agent-confirm');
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

    it('Tag input: on its tags, its actions, its list and its option menu', async () => {
        const agent = createAgent();
        const onChange = vi.fn();
        const onDelete = vi.fn();
        render(<TagInput label="Tutors" options={['Ana', 'Ben']} defaultTags={['Ana']} onChange={onChange} onDelete={onDelete} data-agent-confirm={MARK} />);
        const ref = refOf(agent, 'tag-input');
        await expectRefused(agent, [ref, 'removeTag', 'Ana'], onChange);
        await expectRefused(agent, [ref, 'addTag', 'Ben'], onChange);
        await expectRefused(agent, [ref, 'deleteOption', 'Ben'], onDelete);
        expect(screen.getByRole('button', { name: 'Remove Ana' }).closest('[data-agent-confirm]')).not.toBeNull();

        fireEvent.focus(screen.getByRole('combobox'));
        const list = await screen.findByRole('listbox');
        expect(list.closest('[data-agent-confirm]')).not.toBeNull();
        fireEvent.click(await screen.findByRole('button', { name: /^Options for/ }));
        const remove = await screen.findByRole('option', { name: 'Delete' });
        expect(remove.closest('[data-agent-confirm]')).not.toBeNull();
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
});
