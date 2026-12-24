// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import {
    Breadcrumb,
    ButtonItem,
    Cascader,
    DateTag,
    Fieldset,
    FileItem,
    FileUpload,
    FilterMenu,
    InlineEdit,
    InlineMessage,
    Link,
    NotificationItem,
    Pagination,
    ProgressIndicator,
    RichTextEditor,
    SectionMessage,
    Sidebar,
    StatusTag,
    Tag,
    Tooltip,
} from '@/components';
import OptionRow from '@/lib/menu/OptionRow';
import ClippedTooltip from '@/lib/ClippedTooltip';
import Card from '@/components/containers/Card/Card';

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('agent layer across PLUS components', () => {
    it('Link exposes href and opensInNewTab and supports press', async () => {
        const agent = createAgent();
        const onClick = vi.fn((e) => e.preventDefault());
        render(
            <Link href="/reports/1" isOpenInNewWindow onClick={onClick}>
                Session report
            </Link>
        );

        const entry = agent.snapshot().find((item) => item.component === 'link');
        expect(entry).toMatchObject({
            component: 'link',
            href: '/reports/1',
            opensInNewTab: true,
        });
        expect(entry.label).toContain('Session report');
        expect(entry.actions).toContain('press');

        const result = await agent.act({ steps: [{ ref: entry.ref, action: 'press', args: [] }] });
        expect(result.ok).toBe(true);
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('Breadcrumb exposes levels and current and opens a level', async () => {
        const agent = createAgent();
        const onCohorts = vi.fn();
        render(
            <Breadcrumb
                label="Course trail"
                items={[
                    { text: 'Cohorts', href: '/cohorts', onClick: onCohorts },
                    { text: 'Autumn 2026', href: '/cohorts/a26' },
                ]}
            />
        );

        const entry = agent.snapshot().find((item) => item.component === 'breadcrumb');
        expect(entry).toMatchObject({
            component: 'breadcrumb',
            label: 'Course trail',
            levels: [
                { text: 'Cohorts', href: '/cohorts' },
                { text: 'Autumn 2026', href: '/cohorts/a26' },
            ],
            current: 'Autumn 2026',
            actions: ['open'],
        });

        const result = await agent.act({
            steps: [{ ref: entry.ref, action: 'open', args: ['Cohorts'] }],
        });
        expect(result.ok).toBe(true);
        expect(onCohorts).toHaveBeenCalledTimes(1);
    });

    it('Pagination exposes its page and moves an agent to another', async () => {
        const agent = createAgent();
        const onPageChange = vi.fn();
        // ui-sdk reports `setPage` as done only when the page really changes.
        const Pages = () => {
            const [page, setPage] = React.useState(2);
            return (
                <Pagination
                    label="Sessions pages"
                    page={page}
                    pageCount={5}
                    onPageChange={(next, details) => { onPageChange(next, details); setPage(next); }}
                />
            );
        };
        render(<Pages />);

        const entry = agent.snapshot().find((item) => item.component === 'pagination');
        expect(entry).toMatchObject({
            component: 'pagination',
            label: 'Sessions pages',
            page: 2,
            actions: ['setPage', 'next', 'previous', 'first', 'last'],
        });

        const r1 = await agent.act({ steps: [{ ref: entry.ref, action: 'setPage', args: [4] }] });
        const r2 = await agent.act({ steps: [{ ref: entry.ref, action: 'next', args: [] }] });
        const r3 = await agent.act({ steps: [{ ref: entry.ref, action: 'previous', args: [] }] });
        expect(r1.ok && r2.ok && r3.ok).toBe(true);
        expect(onPageChange).toHaveBeenNthCalledWith(1, 4, expect.anything());
        expect(onPageChange).toHaveBeenNthCalledWith(2, 5, expect.anything());
        expect(onPageChange).toHaveBeenNthCalledWith(3, 4, expect.anything());
    });

    it('NotificationItem exposes unread and href and marks read when actionable', async () => {
        const agent = createAgent();
        const onMarkRead = vi.fn();
        const onOpen = vi.fn((e) => e.preventDefault());
        render(
            <NotificationItem
                title="Ana Ruiz moved Thursday's session"
                meta="Sessions · 2m"
                unread
                href="/sessions/12"
                onClick={onOpen}
                onMarkRead={onMarkRead}
            />
        );

        const entry = agent.snapshot().find((item) => item.component === 'notification-item');
        expect(entry).toMatchObject({
            component: 'notification-item',
            unread: true,
            href: '/sessions/12',
        });
        expect(entry.label).toContain("Ana Ruiz moved Thursday's session");
        expect(entry.actions).toEqual(['open', 'markRead']);
        await agent.act({ steps: [{ ref: entry.ref, action: 'open', args: [] }] });
        expect(onOpen).toHaveBeenCalledTimes(1);

        const result = await agent.act({ steps: [{ ref: entry.ref, action: 'markRead', args: [] }] });
        expect(result.ok).toBe(true);
        expect(onMarkRead).toHaveBeenCalledTimes(1);
    });

    it('SectionMessage exposes state and supports choose and dismiss', async () => {
        const agent = createAgent();
        const onRetry = vi.fn();
        const onDismiss = vi.fn();
        render(
            <SectionMessage
                title="Sync paused"
                appearance="warning"
                dismissible
                onDismiss={onDismiss}
                actions={[{ text: 'Retry', onClick: onRetry }, { text: 'Ignore' }]}
            >
                Try reconnecting.
            </SectionMessage>
        );

        const entry = agent.snapshot().find((item) => item.component === 'section-message');
        expect(entry).toMatchObject({
            component: 'section-message',
            label: 'Sync paused',
            appearance: 'warning',
            choices: ['Retry', 'Ignore'],
            dismissible: true,
            actions: ['choose', 'dismiss'],
        });

        const chooseResult = await agent.act({
            steps: [{ ref: entry.ref, action: 'choose', args: ['Retry'] }],
        });
        expect(chooseResult.ok).toBe(true);
        expect(onRetry).toHaveBeenCalledTimes(1);

        const dismissResult = await agent.act({
            steps: [{ ref: entry.ref, action: 'dismiss', args: [] }],
        });
        expect(dismissResult.ok).toBe(true);
        await waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1));
    });

    it('Tag exposes layers for selectable, link, and removable, and none for read-only', async () => {
        const agent = createAgent();
        const onSelect = vi.fn();
        const onRemove = vi.fn();
        render(
            <div>
                <Tag isSelected onClick={onSelect}>Science</Tag>
                <Tag href="/subjects/math">Math</Tag>
                <Tag isRemovable onAfterRemoveAction={onRemove}>History</Tag>
                <Tag>Read only</Tag>
            </div>
        );

        const tags = agent.snapshot().filter((item) => item.component === 'tag');
        expect(tags).toHaveLength(3);

        const selectable = tags.find((item) => item.text === 'Science');
        expect(selectable).toMatchObject({
            component: 'tag',
            label: 'Science',
            text: 'Science',
            selected: true,
            href: null,
            loading: false,
            disabled: false,
        });
        expect(selectable.actions).toContain('press');
        await agent.act({ steps: [{ ref: selectable.ref, action: 'press', args: [] }] });
        expect(onSelect).toHaveBeenCalledTimes(1);

        const linkTag = tags.find((item) => item.text === 'Math');
        expect(linkTag).toMatchObject({
            component: 'tag',
            label: 'Math',
            text: 'Math',
            selected: null,
            href: '/subjects/math',
            loading: false,
            disabled: false,
        });
        expect(linkTag.actions).not.toContain('remove');

        const removable = tags.find((item) => item.text === 'History');
        expect(removable).toMatchObject({
            component: 'tag',
            label: 'History',
            text: 'History',
            selected: null,
            href: null,
            loading: false,
            disabled: false,
            actions: ['remove'],
        });
        await agent.act({ steps: [{ ref: removable.ref, action: 'remove', args: [] }] });
        expect(onRemove).toHaveBeenCalledWith('History', undefined);

        cleanup();
        const onOpen = vi.fn((e) => e.preventDefault());
        render(
            <div>
                <Tag href="/subjects/art" isRemovable onClick={onOpen}>Art</Tag>
                <Tag isRemovable disabled>Music</Tag>
                <Tag href="/subjects/drama" disabled>Drama</Tag>
            </div>
        );
        const both = agent.snapshot();
        const link = both.find((item) => item.label === 'Art');
        expect(link).toMatchObject({ component: 'tag', href: '/subjects/art', actions: ['press', 'remove'] });
        await agent.act({ steps: [{ ref: link.ref, action: 'press', args: [] }] });
        expect(onOpen).toHaveBeenCalledTimes(1);
        expect(both.find((item) => item.label === 'Music')).toMatchObject({ disabled: true, actions: [] });
        expect(both.find((item) => item.label === 'Drama')).toMatchObject({ href: '/subjects/drama', disabled: true, actions: [] });
    });

    it('FileItem exposes state, remove/retry actions, delete confirmation, and disabled behavior', async () => {
        const agent = createAgent();
        const onRemove = vi.fn();
        const onRetry = vi.fn();
        const onDelete = vi.fn();

        const { rerender } = render(
            <div>
                <FileItem
                    name="report.pdf"
                    status="error"
                    error="Too large"
                    onRemove={onRemove}
                    onRetry={onRetry}
                />
                <FileItem
                    name="saved.pdf"
                    status="done"
                    removal="delete"
                    onRemove={onDelete}
                />
                <FileItem
                    name="locked.pdf"
                    status="done"
                    disabled
                    onRemove={onRemove}
                />
            </div>
        );

        const items = agent.snapshot().filter((item) => item.component === 'file-item');
        expect(items).toHaveLength(3);

        const errorItem = items.find((item) => item.label === 'report.pdf');
        expect(errorItem).toMatchObject({
            component: 'file-item',
            label: 'report.pdf',
            status: 'error',
            progress: null,
            error: 'Too large',
            href: null,
            confirming: false,
            disabled: false,
            readOnly: false,
            actions: ['remove', 'retry'],
        });

        await agent.act({ steps: [{ ref: errorItem.ref, action: 'retry', args: [] }] });
        expect(onRetry).toHaveBeenCalledTimes(1);
        await agent.act({ steps: [{ ref: errorItem.ref, action: 'remove', args: [] }] });
        expect(onRemove).toHaveBeenCalledTimes(1);

        const deleteItem = items.find((item) => item.label === 'saved.pdf');
        await agent.act({ steps: [{ ref: deleteItem.ref, action: 'remove', args: [] }] });
        expect(onDelete).not.toHaveBeenCalled();
        const deleteAfter = agent.snapshot().find((item) => item.ref === deleteItem.ref);
        expect(deleteAfter.confirming).toBe(true);

        const disabledItem = items.find((item) => item.label === 'locked.pdf');
        expect(disabledItem.disabled).toBe(true);
        expect(disabledItem.actions).toEqual([]);

        rerender(<FileItem name="still-locked.pdf" status="done" disabled />);
        const bareDisabled = agent.snapshot().find((item) => item.component === 'file-item');
        expect(bareDisabled.disabled).toBe(true);
        expect(bareDisabled.actions).toEqual([]);
    });

    it('FileUpload exposes its rules, takes files, and says why one was turned away', async () => {
        const agent = createAgent();
        const onValueChange = vi.fn();
        const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
        const find = (component) => agent.snapshot().find((item) => item.component === component);

        const { rerender } = render(
            <FileUpload label="Attachments" accept={['.pdf']} multiple required onValueChange={onValueChange} />
        );

        expect(find('file-upload')).toMatchObject({
            label: 'Attachments',
            accept: '.pdf',
            required: true,
            invalid: false,
            message: null,
            disabled: false,
            readOnly: false,
        });
        const { ref } = find('file-input');

        await agent.act({ steps: [{ ref: find('button').ref, action: 'press' }] });
        expect(clickSpy).toHaveBeenCalledTimes(1);

        const file = new File(['hello'], 'hello.pdf', { type: 'application/pdf' });
        await agent.act({ steps: [{ ref, action: 'addFiles', args: [[file]] }] });
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.calls[0][0]).toEqual([file]);

        await agent.act({ steps: [{ ref, action: 'addFiles', args: [[new File(['x'], 'virus.exe')]] }] });
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(find('file-upload')).toMatchObject({
            invalid: true,
            message: "virus.exe wasn't added. Choose a .pdf file.",
        });

        rerender(<FileUpload label="Attachments" disabled />);
        expect(find('file-upload').disabled).toBe(true);
        expect(find('file-input').actions).toEqual([]);
    });

    it('FileUpload and RichTextEditor say they are disabled inside a disabled Fieldset', () => {
        const agent = createAgent();
        const { rerender } = render(<Fieldset legend="Session" disabled><FileUpload label="Recording" /><RichTextEditor label="Notes" /></Fieldset>);
        // By name: the agent remembers a File upload an earlier test removed.
        const find = (component, label) => agent.snapshot().find((item) => item.component === component && item.label === label).disabled;
        const states = () => [find('file-upload', 'Recording'), find('rich-text-editor', 'Notes')];
        expect(states()).toEqual([true, true]);

        rerender(<Fieldset legend="Session"><FileUpload label="Recording" /><RichTextEditor label="Notes" /></Fieldset>);
        expect(states()).toEqual([false, false]);
    });

    it('InlineEdit exposes state and drives edit, change, confirm, and cancel', async () => {
        const agent = createAgent();
        const onEdit = vi.fn();
        const onConfirm = vi.fn();
        const onCancel = vi.fn();

        render(
            <InlineEdit
                label="Title"
                defaultValue="Initial"
                onEdit={onEdit}
                onConfirm={onConfirm}
                onCancel={onCancel}
                readView={() => 'Initial'}
                editView={({ id, value, onChange }) => (
                    <input id={id} value={value ?? ''} onChange={onChange} />
                )}
            />
        );

        const entry = agent.snapshot().find((item) => item.component === 'inline-edit');
        expect(entry).toMatchObject({
            component: 'inline-edit',
            label: 'Title',
            value: 'Initial',
            draft: null,
            editing: false,
            saving: false,
            error: null,
            actions: ['edit', 'change', 'confirm', 'cancel'],
        });

        const result = await agent.act({
            steps: [
                { ref: entry.ref, action: 'edit', args: [] },
                { ref: entry.ref, action: 'change', args: ['Updated'] },
                { ref: entry.ref, action: 'confirm', args: [] },
            ],
        });
        expect(result.ok).toBe(true);
        expect(onEdit).toHaveBeenCalledTimes(1);
        expect(onConfirm).toHaveBeenCalledWith('Updated');

        await agent.act({
            steps: [
                { ref: entry.ref, action: 'edit', args: [] },
                { ref: entry.ref, action: 'cancel', args: [] },
            ],
        });
        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('ProgressIndicator exposes layer only when interactive and selects valid index', async () => {
        const agent = createAgent();
        const onSelect = vi.fn();

        const { rerender } = render(
            <ProgressIndicator
                label="Slides"
                values={['One', 'Two', 'Three']}
                selectedIndex={0}
                progress={0.5}
                onSelect={onSelect}
            />
        );

        const entry = agent.snapshot().find((item) => item.component === 'progress-indicator');
        expect(entry).toMatchObject({
            component: 'progress-indicator',
            label: 'Slides',
            steps: ['One', 'Two', 'Three'],
            selectedIndex: 0,
            progress: 0.5,
            actions: ['select'],
        });

        await agent.act({ steps: [{ ref: entry.ref, action: 'select', args: [2] }] });
        expect(onSelect).toHaveBeenCalledWith({ index: 2 });

        rerender(
            <ProgressIndicator
                label="Slides"
                values={['One', 'Two', 'Three']}
                selectedIndex={0}
            />
        );
        expect(agent.snapshot().find((item) => item.component === 'progress-indicator')).toBeUndefined();
    });

    it('Card exposes layer only when clickable and triggers onClick via open', async () => {
        const agent = createAgent();
        const onClick = vi.fn();

        const { rerender } = render(
            <Card title="Session summary" onClick={onClick}>
                Details
            </Card>
        );

        const entry = agent.snapshot().find((item) => item.component === 'card');
        expect(entry).toMatchObject({
            component: 'card',
            label: 'Session summary',
            actions: ['open'],
        });

        await agent.act({ steps: [{ ref: entry.ref, action: 'open', args: [] }] });
        expect(onClick).toHaveBeenCalledTimes(1);

        rerender(<Card role="button" aria-label="Clip A, 3 minutes" onClick={onClick}>Clip A</Card>);
        expect(agent.snapshot().find((item) => item.component === 'card')).toMatchObject({ label: 'Clip A, 3 minutes' });
        rerender(<Card role="button" onClick={onClick}><span>Subscribe in Google</span></Card>);
        expect(agent.snapshot().find((item) => item.component === 'card')).toMatchObject({ label: 'Subscribe in Google' });

        rerender(<Card title="Static card">Details</Card>);
        expect(agent.snapshot().find((item) => item.component === 'card')).toBeUndefined();
    });

    it('StatusTag, DateTag, InlineMessage, and FilterMenu expose open and setOpen', async () => {
        const agent = createAgent();

        render(
            <div>
                <StatusTag menu={<ButtonItem>Complete</ButtonItem>}>Active</StatusTag>
                <DateTag menu={<div>Calendar body</div>}>Tomorrow</DateTag>
                <InlineMessage label="More info">Helpful details</InlineMessage>
                <FilterMenu label="Status filter">
                    <ButtonItem>Open</ButtonItem>
                </FilterMenu>
            </div>
        );

        const entries = agent.snapshot().filter((item) => typeof item.open === 'boolean');
        expect(entries.length).toBeGreaterThanOrEqual(4);

        for (const label of ['Active', 'Tomorrow', 'More info', 'Status filter']) {
            const match = entries.find((item) => item.label?.includes(label));
            expect(match).toBeDefined();
            expect(match.open).toBe(false);
            expect(match.actions).toContain('setOpen');

            await agent.act({ steps: [{ ref: match.ref, action: 'setOpen', args: [true] }] });
            const updated = agent.snapshot().find((item) => item.ref === match.ref);
            expect(updated.open).toBe(true);
        }
    });

    it('RichTextEditor exposes state, escapes setText, wires toolbar a11y, and honors disabled', async () => {
        let picked;
        document.execCommand = vi.fn(() => {
            picked = document.getSelection().toString();
            return true;
        });
        document.queryCommandState = vi.fn(() => false);
        document.queryCommandValue = vi.fn(() => 'p');

        const agent = createAgent();
        const onChange = vi.fn();

        const { rerender } = render(
            <RichTextEditor label="Notes" defaultValue="<p>Hello</p>" onValueChange={onChange} />
        );

        const toolbar = screen.getByRole('toolbar', { name: 'Rich text formatting' });
        const blockTrigger = document.querySelector('.plus-rich-text-editor-block-toggle');
        expect(blockTrigger).not.toBeNull();
        expect(blockTrigger.hasAttribute('aria-pressed')).toBe(false);
        const stops = () => [...toolbar.querySelectorAll('button')].filter((button) => button.tabIndex === 0);
        expect(stops()).toEqual([blockTrigger]);
        blockTrigger.focus();
        fireEvent.keyDown(blockTrigger, { key: 'ArrowRight' });
        const bold = screen.getByRole('button', { name: 'Bold' });
        expect(document.activeElement).toBe(bold);
        expect(stops()).toEqual([bold]);
        expect(bold.getAttribute('aria-pressed')).toBe('false');

        const entry = agent.snapshot().find((item) => item.component === 'rich-text-editor');
        expect(entry).toMatchObject({
            component: 'rich-text-editor',
            label: 'Notes',
            value: '<p>Hello</p>',
            block: 'p',
            formats: [],
            disabled: false,
            readOnly: false,
            actions: ['setText', 'format'],
        });

        await agent.act({
            steps: [{ ref: entry.ref, action: 'setText', args: ['<img src=x>'] }],
        });
        expect(onChange).toHaveBeenCalledWith('&lt;img src=x&gt;');

        await agent.act({
            steps: [{ ref: entry.ref, action: 'format', args: ['bold'] }],
        });
        expect(document.execCommand).toHaveBeenCalledWith('bold', false, undefined);
        expect(picked).toBe('<img src=x>');

        rerender(<RichTextEditor label="Notes" disabled />);
        const disabledEntry = agent.snapshot().find((item) => item.component === 'rich-text-editor');
        expect(disabledEntry.disabled).toBe(true);
        expect(disabledEntry.actions).toEqual([]);
        expect([...document.querySelectorAll('[role="toolbar"] button')].every((button) => button.disabled)).toBe(true);
    });
});

describe('an agent finds each control once, by its own name', () => {
    const run = (agent, ref, action, ...args) => agent.act({ steps: [{ ref, action, args }] });
    const named = (agent, label) => agent.snapshot().filter((entry) => entry.label === label && !entry.offPage);
    /** jsdom lays nothing out, so every element reads as wider than its box, or as fitting. */
    const layOut = (clipped) => {
        vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(clipped ? 200 : 100);
        vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(100);
    };

    describe('Sidebar', () => {
        const groups = [
            { id: 'home', items: [{ id: 'home', text: 'Home', icon: 'house' }] },
            {
                id: 'toolkit',
                title: 'Toolkit',
                lockedDuringOnboarding: true,
                items: [
                    { id: 'sessions', text: 'Sessions', icon: 'calendar' },
                    { id: 'students', text: 'Students', icon: 'user', href: '/students', count: 3, countLabel: '3 new' },
                ],
            },
        ];
        const draw = (props) => {
            const onSelect = vi.fn();
            const onSelectTab = vi.fn();
            render(
                <Sidebar
                    storageKey={null}
                    groups={groups}
                    activeId="home"
                    tabs={{ sessions: [{ id: 't1', label: 'Rosa Chen' }, { id: 't2', label: 'Ben Carter' }] }}
                    onSelect={onSelect}
                    onSelectTab={onSelectTab}
                    onCloseTab={() => {}}
                    {...props}
                />,
            );
            return { onSelect, onSelectTab };
        };

        // No styles load here, so a row's Hide and Close all, and a tab's Close, count as shown, as they do under a pointer.
        it.each([['button', undefined], ['link', '/sessions']])('a parent row drawn as a %s, and each of its tabs, answers to its own name', async (component, href) => {
            const agent = createAgent();
            const { onSelect, onSelectTab } = draw({
                groups: [groups[0], { ...groups[1], items: [{ ...groups[1].items[0], href }, groups[1].items[1]] }],
            });
            const isRow = [expect.objectContaining({ component, href: href ?? null })];
            expect(named(agent, 'Sessions')).toEqual(isRow);
            expect((await run(agent, 'Sessions', 'press')).ok).toBe(true);
            expect(onSelect).toHaveBeenLastCalledWith('sessions', expect.anything());
            expect((await run(agent, 'Rosa Chen', 'press')).ok).toBe(true);
            expect(onSelectTab).toHaveBeenCalledTimes(1);
            expect(onSelectTab.mock.calls[0]).toContainEqual(expect.objectContaining({ id: 't1' }));

            expect((await run(agent, 'Hide Sessions tabs', 'press')).ok).toBe(true);
            expect(screen.queryByRole('button', { name: 'Rosa Chen' })).toBeNull();
            expect(named(agent, 'Sessions')).toEqual(isRow);
            expect((await run(agent, 'Sessions', 'press')).ok).toBe(true);
            expect(onSelect).toHaveBeenCalledTimes(2);

            expect((await run(agent, 'Show Sessions tabs', 'press')).ok).toBe(true);
            expect((await run(agent, 'Ben Carter', 'press')).ok).toBe(true);
            expect(onSelectTab).toHaveBeenCalledTimes(2);
        });

        it('lists every row and open tab with where it is and where it goes', async () => {
            const agent = createAgent();
            const { onSelect, onSelectTab } = draw();
            expect(named(agent, 'Home')).toEqual([expect.objectContaining({ component: 'button', current: true, href: null, actions: ['press'] })]);
            expect(named(agent, 'Students')).toEqual([expect.objectContaining({ component: 'link', current: false, href: '/students', actions: ['press'] })]);
            expect((await run(agent, 'Students', 'press')).ok).toBe(true);
            expect(onSelect).toHaveBeenLastCalledWith('students', expect.anything());

            expect(named(agent, 'Rosa Chen')).toHaveLength(1);
            expect((await run(agent, 'Rosa Chen', 'press')).ok).toBe(true);
            expect(onSelectTab).toHaveBeenCalledTimes(1);
        });

        it('a locked row takes no press from an agent', async () => {
            const agent = createAgent();
            const { onSelect } = draw({ modulesLeft: 2 });
            expect(named(agent, 'Sessions')).toEqual([expect.objectContaining({ disabled: true, actions: [] })]);
            expect((await run(agent, 'Sessions', 'press')).ok).toBe(false);
            expect(onSelect).not.toHaveBeenCalled();
        });
    });

    describe('Tooltip', () => {
        const tooltips = (agent) => agent.snapshot().filter((entry) => entry.component === 'tooltip');
        const cases = [
            ['ClippedTooltip', <ClippedTooltip key="c" text="Long name">{({ measureRef }) => <span ref={measureRef}>Long name</span>}</ClippedTooltip>],
            ['Tag', <Tag key="t">Long name</Tag>],
            ['OptionRow', <OptionRow key="o" label="Long name" />],
        ];

        it.each(cases)('%s: listed only while the text is clipped', (_, element) => {
            const agent = createAgent();
            layOut(false);
            const { unmount } = render(element);
            expect(tooltips(agent)).toEqual([]);
            unmount();

            layOut(true);
            render(element);
            expect(tooltips(agent)).toEqual([expect.objectContaining({ label: 'Long name' })]);
        });

        it('comes and goes with the clipping, on the same element', async () => {
            const agent = createAgent();
            const draw = (on) => <Tooltip text="Help" trigger={on ? ['hover', 'focus'] : []}><button type="button">Name</button></Tooltip>;
            const { rerender } = render(draw(false));
            const button = screen.getByRole('button', { name: 'Name' });
            button.focus();
            expect(tooltips(agent)).toEqual([]);
            rerender(draw(true));
            expect(tooltips(agent)).toHaveLength(1);
            rerender(draw(false));
            await waitFor(() => expect(tooltips(agent)).toEqual([]));
            expect(screen.getByRole('button', { name: 'Name' })).toBe(button);
            expect(button).toHaveFocus();
        });
    });

    describe('Tag', () => {
        it.each([false, true])('is removed by its own name (clipped: %s)', async (clipped) => {
            layOut(clipped);
            const agent = createAgent();
            const onRemove = vi.fn();
            render(<Tag isRemovable onAfterRemoveAction={onRemove}>History</Tag>);
            expect(named(agent, 'History')).toHaveLength(1);
            expect((await run(agent, 'History', 'remove')).ok).toBe(true);
            expect(onRemove).toHaveBeenCalledTimes(1);
        });

        it.each([false, true])('a link with a remove button is one entry that opens and removes (clipped: %s)', async (clipped) => {
            layOut(clipped);
            const agent = createAgent();
            const onRemove = vi.fn();
            const onOpen = vi.fn((event) => event.preventDefault());
            render(<Tag href="/art" isRemovable onClick={onOpen} onAfterRemoveAction={onRemove}>Art</Tag>);
            expect(named(agent, 'Art')).toEqual([expect.objectContaining({ component: 'tag', href: '/art' })]);
            expect((await run(agent, 'Art', 'press')).ok).toBe(true);
            expect(onOpen).toHaveBeenCalledTimes(1);
            expect(onRemove).not.toHaveBeenCalled();
            expect((await run(agent, 'Art', 'remove')).ok).toBe(true);
            expect(onRemove).toHaveBeenCalledTimes(1);
        });
    });

    it('Cascader: the open list is not listed again beside the field', async () => {
        const agent = createAgent();
        const onValueChange = vi.fn();
        const options = [{ label: 'Scotland', value: 's', children: [{ label: 'Glasgow', value: 'g' }] }, { label: 'Wales', value: 'w' }];
        render(<Cascader label="Region" options={options} onValueChange={onValueChange} />);
        expect((await run(agent, 'Region', 'setOpen', true)).ok).toBe(true);
        const list = await screen.findByRole('listbox', { name: 'Region' });
        expect(screen.getByRole('combobox', { name: 'Region' }).getAttribute('aria-controls')).toBe(list.id);
        expect(agent.snapshot().filter((entry) => !entry.offPage).map((entry) => entry.component)).toEqual(['cascader']);
        await run(agent, 'Region', 'setValue', ['s', 'g']);
        expect(onValueChange).toHaveBeenCalledWith(['s', 'g'], expect.anything());
    });
});
