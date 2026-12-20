// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import {
    Breadcrumb,
    ButtonItem,
    DateTag,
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
    StatusTag,
    Tag,
} from '@/components';
import Card from '@/templates/Card/Card';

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

    it('Pagination exposes page and pageCount and navigates through goTo', async () => {
        const agent = createAgent();
        const onPageChange = vi.fn();
        // ui-sdk reports `setPage` as done only when the page really changes.
        const Pages = () => {
            const [page, setPage] = React.useState(2);
            return (
                <Pagination
                    label="Sessions pages"
                    currentPage={page}
                    totalPages={5}
                    onPageChange={(next) => { onPageChange(next); setPage(next); }}
                />
            );
        };
        render(<Pages />);

        const entry = agent.snapshot().find((item) => item.component === 'pagination');
        expect(entry).toMatchObject({
            component: 'pagination',
            label: 'Sessions pages',
            page: 2,
            pageCount: 5,
            actions: ['setPage', 'next', 'previous'],
        });

        const r1 = await agent.act({ steps: [{ ref: entry.ref, action: 'setPage', args: [4] }] });
        const r2 = await agent.act({ steps: [{ ref: entry.ref, action: 'next', args: [] }] });
        const r3 = await agent.act({ steps: [{ ref: entry.ref, action: 'previous', args: [] }] });
        expect(r1.ok && r2.ok && r3.ok).toBe(true);
        expect(onPageChange).toHaveBeenNthCalledWith(1, 4);
        expect(onPageChange).toHaveBeenNthCalledWith(2, 5);
        expect(onPageChange).toHaveBeenNthCalledWith(3, 4);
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
            </div>
        );
        const both = agent.snapshot();
        const link = both.find((item) => item.component === 'link');
        expect(link).toMatchObject({ label: 'Art', href: '/subjects/art' });
        await agent.act({ steps: [{ ref: link.ref, action: 'press', args: [] }] });
        expect(onOpen).toHaveBeenCalledTimes(1);
        expect(both.find((item) => item.text === 'Music')).toMatchObject({ disabled: true, actions: [] });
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
                    isDisabled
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

    it('FileUpload exposes file state, open/addFiles actions, and legacy isDisabled', async () => {
        const agent = createAgent();
        const onChange = vi.fn();
        const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});

        const { rerender } = render(
            <FileUpload
                label="Attachments"
                acceptedFormats={['.pdf']}
                multiple
                required
                validation="invalid"
                validationMessage="Upload failed"
                onChange={onChange}
            >
                <FileItem name="notes.pdf" status="done" />
            </FileUpload>
        );

        const entry = agent.snapshot().find((item) => item.component === 'file-upload');
        expect(entry).toMatchObject({
            component: 'file-upload',
            label: 'Attachments',
            files: [{ name: 'notes.pdf', status: 'done' }],
            accept: '.pdf',
            multiple: true,
            required: true,
            invalid: true,
            message: 'Upload failed',
            disabled: false,
            readOnly: false,
            actions: ['open', 'addFiles'],
        });

        await agent.act({ steps: [{ ref: entry.ref, action: 'open', args: [] }] });
        expect(clickSpy).toHaveBeenCalledTimes(1);

        const file = new File(['hello'], 'hello.pdf', { type: 'application/pdf' });
        await agent.act({ steps: [{ ref: entry.ref, action: 'addFiles', args: [[file]] }] });
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange.mock.calls[0][0].target.files).toEqual([file]);

        rerender(<FileUpload label="Attachments" isDisabled />);
        const disabledEntry = agent.snapshot().find((item) => item.component === 'file-upload');
        expect(disabledEntry.disabled).toBe(true);
        expect(disabledEntry.actions).toEqual([]);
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

    it('RichTextEditor exposes state, escapes setText, wires toolbar a11y, and honors isDisabled', async () => {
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
            <RichTextEditor label="Notes" defaultValue="<p>Hello</p>" onChange={onChange} />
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

        rerender(<RichTextEditor label="Notes" isDisabled />);
        const disabledEntry = agent.snapshot().find((item) => item.component === 'rich-text-editor');
        expect(disabledEntry.disabled).toBe(true);
        expect(disabledEntry.actions).toEqual([]);
        expect([...document.querySelectorAll('[role="toolbar"] button')].every((button) => button.disabled)).toBe(true);
    });
});
