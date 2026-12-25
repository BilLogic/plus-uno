import React from 'react';
import { render, screen, cleanup, fireEvent, createEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { ButtonItem, DropdownMenu, DynamicTable, IconButton, ListRow, RowAction, RowLink, StatusTag, Tooltip } from '@/components';
import { isOnRowControl } from './rowPress';

// One bridge per file: it remembers components earlier tests removed.
const agent = createAgent();

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    window.getSelection()?.removeAllRanges();
});

const HEAD = {
    cells: [
        { key: 'date', content: 'Date' },
        { key: 'school', content: 'School' },
        { key: 'status', content: 'Status' },
        { key: 'action', content: 'Action', isLabelHidden: true },
    ],
};

const setup = (props = {}) => {
    const onOpen = vi.fn();
    const onReport = vi.fn();
    const onEdit = vi.fn();
    render(
        <DynamicTable
            label="Reflections"
            head={HEAD}
            isSelectable
            rows={[
                {
                    key: 'nov-9',
                    href: '#reflection-nov-9',
                    onOpen,
                    cells: [
                        { content: 'Mon, Nov 9' },
                        { content: 'Westview K-8' },
                        { content: <Tooltip text="Due yesterday" toggleable><StatusTag appearance="danger">Overdue</StatusTag></Tooltip> },
                        {
                            content: (
                                <RowAction
                                    word="Report"
                                    label="Report what happened for Mon, Nov 9"
                                    onClick={onReport}
                                    menu={(
                                        <DropdownMenu trigger={<IconButton icon="ellipsis" label="Actions for Mon, Nov 9" spacing="compact" appearance="subtle" />}>
                                            <ButtonItem onClick={onEdit}>Edit</ButtonItem>
                                        </DropdownMenu>
                                    )}
                                />
                            ),
                        },
                    ],
                },
                { key: 'plain', cells: [{ content: 'Tue, Nov 10' }, { content: 'Lincoln Middle' }, { content: 'Closed' }, { content: null }] },
            ]}
            {...props}
        />,
    );
    return { onOpen, onReport, onEdit, user: userEvent.setup() };
};

const link = () => screen.getByRole('link', { name: 'Mon, Nov 9' });
const rowOf = (text) => screen.getByText(text).closest('tr');

describe('A row that opens', () => {
    it('is a real link by its name, once, and never a second stop on the row', () => {
        setup();
        const row = link().closest('tr');
        expect(link()).toHaveAttribute('href', '#reflection-nov-9');
        expect(within(row).getAllByRole('link')).toHaveLength(1);
        expect(row).not.toHaveAttribute('tabindex');
        expect(row).not.toHaveAttribute('role');
    });

    it('opens from the name and from anywhere on the row, once each', async () => {
        const { onOpen, user } = setup();
        await user.click(link());
        expect(onOpen).toHaveBeenCalledTimes(1);
        await user.click(screen.getByText('Westview K-8'));
        expect(onOpen).toHaveBeenCalledTimes(2);
    });

    it('opens from the keyboard with Enter on the name', async () => {
        const { onOpen, user } = setup();
        link().focus();
        await user.keyboard('{Enter}');
        expect(onOpen).toHaveBeenCalledTimes(1);
    });

    it('leaves a press for a new tab to the browser, on the name and on the row', () => {
        const { onOpen } = setup();
        for (const key of ['metaKey', 'ctrlKey', 'shiftKey']) {
            const press = createEvent.click(link(), { [key]: true, detail: 1 });
            // jsdom cannot open a tab: the press is stopped once the row has had its say.
            let handled;
            document.addEventListener('click', (event) => { handled = event.defaultPrevented; event.preventDefault(); }, { once: true });
            fireEvent(link(), press);
            expect(handled, key).toBe(false);
        }
        const passedOn = vi.fn((event) => event.preventDefault());
        link().addEventListener('click', passedOn);
        fireEvent.click(screen.getByText('Westview K-8'), { metaKey: true, detail: 1 });
        expect(passedOn).toHaveBeenCalledTimes(1);
        expect(passedOn.mock.calls[0][0].metaKey).toBe(true);
        expect(onOpen).not.toHaveBeenCalled();
    });

    it('stays shut while its text is being selected', () => {
        const { onOpen } = setup();
        const range = document.createRange();
        range.selectNodeContents(screen.getByText('Westview K-8'));
        window.getSelection().addRange(range);
        fireEvent.click(screen.getByText('Westview K-8'), { detail: 1 });
        expect(onOpen).not.toHaveBeenCalled();
        range.selectNodeContents(link());
        fireEvent.click(link(), { detail: 1 });
        expect(onOpen).not.toHaveBeenCalled();
    });

    it('never opens from a checkbox, a word, a tag with a tip or a menu', async () => {
        const { onOpen, onReport, onEdit, user } = setup();
        await user.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
        await user.click(screen.getByRole('button', { name: 'Report what happened for Mon, Nov 9' }));
        expect(onReport).toHaveBeenCalledTimes(1);
        await user.click(screen.getByRole('button', { name: 'Overdue' }));
        await user.click(screen.getByRole('button', { name: 'Actions for Mon, Nov 9' }));
        await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
        expect(onEdit).toHaveBeenCalledTimes(1);
        expect(onOpen).not.toHaveBeenCalled();
    });

    it('counts a control by its role, whatever element draws it', () => {
        const row = document.createElement('div');
        row.innerHTML = '<span role="radio"><i></i></span><span role="combobox"><i></i></span><span class="fact"><i></i></span>';
        const [radio, combobox, fact] = row.querySelectorAll('i');
        expect([radio, combobox, fact].map(isOnRowControl)).toEqual([true, true, false]);
    });

    it('holds a row with its own onClick to the same presses', async () => {
        const onClick = vi.fn();
        const onReport = vi.fn();
        const user = userEvent.setup();
        render(<DynamicTable label="Call-offs" head={{ cells: [{ content: 'Tutor' }, { content: 'Action' }] }} rows={[{ key: 'a', onClick, cells: [{ content: 'Ava' }, { content: <RowAction word="Fix" label="Fix Ava" onClick={onReport} /> }] }]} />);
        await user.click(screen.getByRole('button', { name: 'Fix Ava' }));
        expect(onClick).not.toHaveBeenCalled();
        await user.click(screen.getByText('Ava'));
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('marks only the row that opens as one to press', () => {
        setup();
        expect(link().closest('tr')).toHaveClass('plus-table-row--clickable');
        expect(rowOf('Tue, Nov 10')).not.toHaveClass('plus-table-row--clickable');
        expect(within(rowOf('Tue, Nov 10')).queryByRole('link')).toBeNull();
    });
});

describe('RowAction', () => {
    it('draws one word and is named by the full sentence', () => {
        setup();
        const word = screen.getByRole('button', { name: 'Report what happened for Mon, Nov 9' });
        expect(word).toHaveTextContent(/^Report$/);
    });

    it('draws nothing with no word and no menu', () => {
        const { container } = render(<RowAction />);
        expect(container).toBeEmptyDOMElement();
    });

    it('warns when the sentence leaves out the word people see', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        render(<RowAction word="Fix" label="Correct the university" onClick={() => {}} />);
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('[RowAction]'));
        warn.mockClear();
        render(<RowAction word="Sign up" label="Sign up, Westview K-8" onClick={() => {}} />);
        expect(warn).not.toHaveBeenCalled();
    });
});

describe('ListRow', () => {
    it('opens a list row the way a table row does', async () => {
        const onOpen = vi.fn();
        const onWrite = vi.fn();
        const user = userEvent.setup();
        render(
            <ul>
                <ListRow as="li">
                    <RowLink href="#reflection" onOpen={onOpen}>Tuesday’s reflection</RowLink>
                    <span>Lincoln Middle</span>
                    <RowAction word="Write" label="Write Tuesday’s reflection" onClick={onWrite} />
                </ListRow>
            </ul>,
        );
        await user.click(within(screen.getByRole('listitem')).getByText('Lincoln Middle'));
        expect(onOpen).toHaveBeenCalledTimes(1);
        await user.click(screen.getByRole('button', { name: 'Write Tuesday’s reflection' }));
        expect(onWrite).toHaveBeenCalledTimes(1);
        expect(onOpen).toHaveBeenCalledTimes(1);
    });
});

describe('Rows — agent', () => {
    it('finds the row and the word by name, opens one and presses the other', async () => {
        const { onOpen, onReport } = setup();
        const labels = agent.snapshot().map((entry) => entry.label);
        expect(labels).toEqual(expect.arrayContaining(['Mon, Nov 9', 'Report what happened for Mon, Nov 9']));
        const opened = await agent.act({ steps: [{ ref: 'Mon, Nov 9', action: 'press', args: [] }] });
        expect(opened.ok, opened.error?.message).toBe(true);
        expect(onOpen).toHaveBeenCalledTimes(1);
        const pressed = await agent.act({ steps: [{ ref: 'Report what happened for Mon, Nov 9', action: 'press', args: [] }] });
        expect(pressed.ok, pressed.error?.message).toBe(true);
        expect(onReport).toHaveBeenCalledTimes(1);
        expect(onOpen).toHaveBeenCalledTimes(1);
    });
});
