// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import React, { useState } from 'react';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    AiChat, AiNoteCleanup, Breadcrumb, Button, ButtonItem, Card, Carousel, Cascader, ColorPicker, CommandMenu, DropdownMenu, DynamicTable, Fieldset,
    FileItem, FileUpload, Flag, Frame, InlineEditableTextfield, Link, NavigationMenu, NotificationItem, OneTimeCode,
    Pagination, Popup, ProgressIndicator, ProgressTracker, PromptInput, RichTextEditor, SearchField, SectionMessage, Sidebar, SortableList,
    Suggestion, Tabs, Tag, TagInput, TextField, Timeline, Tree, TreeSelect, TreeTable, Waterfall,
} from '@/components';
import PopupSelect from '@/components/forms-and-inputs/PopupSelect/PopupSelect';
import TriggerMenu from '@/components/forms-and-inputs/TriggerMenu/TriggerMenu';
import PanelSplitter from '@/components/containers/Frame/PanelSplitter.jsx';
import { useAgentLayer } from './agentLayer';
import { useDisabled } from './disabled';

afterEach(cleanup);

const agent = createAgent();
/** What is on the page. ui-sdk also lists what has left it, marked `offPage`. */
const readPage = () => agent.snapshot().filter((entry) => !entry.offPage);

const TREE = [{ label: 'Math', value: 'math', children: [{ label: 'Algebra', value: 'algebra' }] }];
const HEAD = { cells: [{ key: 'name', content: 'Name', isSortable: true }] };
const MENU = [{ id: 'home', items: [{ id: 'home', text: 'Home', icon: 'house' }] }];

/**
 * One example of every component that has an agent layer, by its file and the name an agent reads.
 * `changed` is any callback that means the agent got through.
 */
const LAYERS = {
    'components/ai/AiChat/AiChat.jsx': ['ai-chat', () => <AiChat launcher={false} defaultOpen storageKey={null}><p>Page</p></AiChat>, { portal: true }],
    'components/ai/AiNoteCleanup/AiNoteCleanup.jsx': ['ai-note-cleanup', (changed) => <AiNoteCleanup label="Note" value="a realy b" status="review" segments={['a ', { id: '1', from: 'realy', to: 'really' }, ' b']} onValueChange={changed} onResolve={changed} />],
    'components/ai/PromptInput/PromptInput.jsx': ['prompt-input', (changed) => <PromptInput label="Ask" value="Hi" onValueChange={changed} onSubmit={changed} />],
    'components/ai/Suggestion/Suggestion.jsx': ['suggestion', (changed) => <Suggestion onAccept={changed}>Fractions</Suggestion>],
    'components/containers/Card/Card.jsx': ['card', (changed) => <Card title="Lincoln Middle" role="button" onClick={changed}>42 students</Card>],
    'components/containers/Frame/Frame.jsx': ['frame', () => <Frame sidebar={<Sidebar storageKey={null} groups={MENU} activeId="home" />}>Page</Frame>],
    'components/containers/Frame/PanelSplitter.jsx': ['panel-splitter', (changed) => <PanelSplitter width={300} min={200} max={500} onCommit={changed} onPreview={() => {}} />],
    'components/forms-and-inputs/Cascader/Cascader.jsx': ['cascader', (changed) => <Cascader label="Topic" options={TREE.map(({ label, value, children }) => ({ text: label, value, children: children.map((child) => ({ text: child.label, value: child.value })) }))} onValueChange={changed} />],
    'components/forms-and-inputs/ColorPicker/ColorPicker.jsx': ['color-picker', (changed) => <ColorPicker label="Color" value="#0F7A7A" onValueChange={changed} />],
    'components/forms-and-inputs/FileItem/FileItem.jsx': ['file-item', (changed) => <FileItem name="plan.pdf" status="error" onRemove={changed} onRetry={changed} />],
    'components/forms-and-inputs/FileUpload/FileUpload.jsx': ['file-upload', (changed) => <FileUpload label="Files" onValueChange={changed} />],
    'components/forms-and-inputs/OneTimeCode/OneTimeCode.jsx': ['one-time-code', (changed) => <OneTimeCode label="Code" onValueChange={changed} />],
    'components/forms-and-inputs/PopupSelect/PopupSelect.jsx': ['popup-select', (changed) => <PopupSelect label="Status" options={['a', 'b']} isSearchable={false} onValueChange={changed} />],
    'components/forms-and-inputs/RichTextEditor/RichTextEditor.jsx': ['rich-text-editor', (changed) => <RichTextEditor label="Notes" defaultValue="<p>Hi</p>" onValueChange={changed} />],
    'components/forms-and-inputs/SearchField/SearchField.jsx': ['search-panel', (changed) => <SearchField placeholder="Find" mode="focused" recent={['math']} onValueChange={changed} onSearch={changed} />, { opens: 'combobox' }],
    'components/forms-and-inputs/TagInput/TagInput.jsx': ['tag-input', (changed) => <TagInput label="Topics" options={['Algebra', 'Geometry']} defaultValue={['Algebra']} onValueChange={changed} />],
    'components/forms-and-inputs/TreeSelect/TreeSelect.jsx': ['tree-select', (changed) => <TreeSelect label="Topic" options={TREE} onValueChange={changed} />],
    'components/forms-and-inputs/TriggerMenu/TriggerMenu.jsx': ['mention-list', (changed) => <TriggerMenu lists={[{ char: '@', label: 'People', items: [{ value: 'ada', label: 'Ada' }] }]} onSelect={changed}><textarea aria-label="Note" defaultValue="Hi" onChange={changed} /></TriggerMenu>],
    'components/messaging/Flag/Flag.jsx': ['flag', () => <Flag title="Saved" autohide={false} />, { portal: true }],
    'components/messaging/NotificationItem/NotificationItem.jsx': ['notification-item', (changed) => <NotificationItem title="New reply" unread href="#reply" onMarkRead={changed} />],
    'components/messaging/SectionMessage/SectionMessage.jsx': ['section-message', (changed) => <SectionMessage title="Off" dismissible onDismiss={changed}>Body</SectionMessage>],
    'components/navigation/Breadcrumb/Breadcrumb.jsx': ['breadcrumb', (changed) => <Breadcrumb label="Trail" items={[{ text: 'One', href: '#one', onClick: changed }, { text: 'Two' }]} />],
    'components/navigation/CommandMenu/CommandMenu.jsx': ['command-menu', () => <CommandMenu open onOpenChange={() => {}} actions={[{ id: 'go', label: 'Go', onSelect: () => {} }]} />, { portal: true }],
    'components/navigation/Link/Link.jsx': ['link', (changed) => <Link href="#x" onClick={changed}>Report</Link>],
    'components/navigation/NavigationMenu/NavigationMenu.jsx': ['link', () => <NavigationMenu label="Site" items={[{ value: 'more', label: 'More', links: [{ label: 'Help', href: '#help' }] }]} />, { opens: 'button' }],
    'components/navigation/Sidebar/Sidebar.jsx': ['button', () => <Sidebar storageKey={null} groups={MENU} activeId="home" />],
    'components/progress-and-loading/ProgressIndicator/ProgressIndicator.jsx': ['progress-indicator', (changed) => <ProgressIndicator label="Steps" values={['1', '2']} selectedIndex={0} onSelect={changed} />],
    'components/tags/Tag/Tag.jsx': ['tag', (changed) => <Tag isRemovable onAfterRemoveAction={changed}>Algebra</Tag>],
    'components/text-and-data-display/Timeline/Timeline.jsx': ['timeline-events', () => <Timeline label="History" items={[{ id: 'a', title: 'Joined', date: 'Jan 1' }]} />],
    'components/text-and-data-display/Tree/Tree.jsx': ['tree', (changed) => <Tree label="Topics" items={TREE} onValueChange={changed} onExpandedChange={changed} />],
    'components/text-and-data-display/Waterfall/Waterfall.jsx': ['waterfall-steps', () => <Waterfall label="Trace" items={[{ value: 'a', label: 'Read', start: 0, end: 5 }]} />],
    'lib/menu/MenuGroup.jsx': ['menu-item', (changed) => <DropdownMenu trigger={<Button>Status</Button>}><ButtonItem isSelected onClick={changed}>Late</ButtonItem></DropdownMenu>, { opens: 'button', portal: true }],
};

/** Every file that calls `useAgentLayer`, read from the source. */
const callers = () => {
    const src = path.resolve(import.meta.dirname, '..');
    return fs.readdirSync(src, { recursive: true })
        .map((file) => file.split(path.sep).join('/'))
        .filter((file) => /\.jsx?$/.test(file) && !/\.(test|stories)\./.test(file) && file !== 'lib/agentLayer.js')
        .filter((file) => /\buseAgentLayer\(/.test(fs.readFileSync(path.join(src, file), 'utf8')));
};

const GROUPS = {
    Fieldset: ({ disabled, children }) => <Fieldset legend="Group" disabled={disabled}>{children}</Fieldset>,
    'plain fieldset': ({ disabled, children }) => <fieldset disabled={disabled}>{children}</fieldset>,
    'Fieldset inside a disabled Fieldset': ({ disabled, children }) => <Fieldset legend="Outer" disabled={disabled}><Fieldset legend="Inner">{children}</Fieldset></Fieldset>,
};

const entriesOf = (name) => readPage().filter((entry) => entry.component === name);

describe('useAgentLayer in a disabled group', () => {
    it('has an example here for every component that calls it', () => {
        expect(callers().sort(), 'a component gained or lost an agent layer: add it to LAYERS, or take it out').toEqual(Object.keys(LAYERS).sort());
    });

    describe.each(Object.entries(GROUPS))('%s', (kind, Group) => {
        const cases = Object.entries(LAYERS).filter(([, [, , options]]) => !(kind === 'plain fieldset' && options?.portal));
        it.each(cases)('%s says it is disabled and refuses every step', async (file, [name, example, options]) => {
            const changed = vi.fn();
            const draw = (disabled) => <Group disabled={disabled}>{example(changed)}</Group>;
            const { rerender } = render(draw(false));
            if (options?.opens) await userEvent.click(screen.getByRole(options.opens));
            await waitFor(() => expect(readPage().map((entry) => entry.component)).toContain(name));
            const before = entriesOf(name);
            for (const entry of before) expect(entry.disabled, 'on while the group is on').toBeFalsy();
            changed.mockClear();

            rerender(draw(true));
            // What a disabled field had open is closed, so its layer is gone.
            if (options?.opens) {
                await waitFor(() => expect(entriesOf(name)).toEqual([]));
                return;
            }
            await waitFor(() => {
                expect(entriesOf(name)).toHaveLength(before.length);
                for (const entry of entriesOf(name)) expect(entry).toMatchObject({ disabled: true, actions: [] });
            });
            for (const entry of before) {
                for (const action of entry.actions) {
                    const result = await agent.act({ steps: [{ ref: entry.ref, action, args: ['a'] }] });
                    expect(result.ok, `${entry.component} ${action}`).toBe(false);
                    expect(result.error.message).toMatch(/disabled|now/);
                }
            }
            expect(changed).not.toHaveBeenCalled();

            rerender(draw(false));
            await waitFor(() => {
                for (const entry of entriesOf(name)) expect(entry.disabled).toBeFalsy();
            });
        });
    });

    it('keeps a control in a plain fieldset\'s own legend on, as HTML does', () => {
        render(<fieldset disabled><legend><Link href="#x">Help</Link></legend><Link href="#y">Report</Link></fieldset>);
        expect(entriesOf('link').map((entry) => [entry.label, Boolean(entry.disabled)])).toEqual([['Help', false], ['Report', true]]);
    });
});

/** Components with an agent layer of their own, or ui-sdk's, and a step that would change each. */
const STEPS = {
    SortableList: [(changed) => <SortableList label="Order" items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]} onValueChange={changed} onRemove={changed} />],
    DynamicTable: [(changed) => <DynamicTable label="Students" isSelectable head={HEAD} rows={[{ key: 'a', cells: [{ content: 'Ada' }] }]} onSelectionChange={changed} onSort={changed} />],
    TreeTable: [(changed) => <TreeTable label="Sites" head={HEAD} items={[{ id: 'p', cells: [{ content: 'P' }], children: [{ id: 'c', cells: [{ content: 'C' }] }] }]} onExpandedChange={changed} />],
    InlineEditableTextfield: [(changed) => <InlineEditableTextfield label="Name" value="Ada" onConfirm={changed} />],
    Pagination: [(changed) => <Pagination label="Pages" page={1} pageCount={4} onPageChange={changed} />],
    Tabs: [(changed) => <Tabs defaultValue="one" onValueChange={changed}><Tabs.Tab value="one">One</Tabs.Tab><Tabs.Tab value="two">Two</Tabs.Tab></Tabs>, ['setValue', 'two']],
    ProgressTracker: [(changed) => <ProgressTracker label="Steps" items={[{ id: 'a', label: 'A', status: 'visited', onClick: changed }, { id: 'b', label: 'B', status: 'current' }]} />, ['setValue', 'a']],
    Carousel: [(changed) => <Carousel aria-label="Tour" slides={[{ title: 'One' }, { title: 'Two' }]} onPageChange={changed} />, ['setPage', 2], ['next'], ['pause']],
    NavigationMenu: [(changed) => <NavigationMenu label="Site" onValueChange={changed} items={[{ value: 'more', label: 'More', links: [{ label: 'Help', href: '#help' }] }]} />, ['setValue', 'more']],
    Waterfall: [(changed) => <Waterfall label="Trace" items={[{ value: 'a', label: 'Read', start: 0, end: 5 }]} onValueChange={changed} />, ['setValue', 'a']],
};

describe('an agent in a disabled group', () => {
    describe.each(['Fieldset', 'plain fieldset'])('%s', (kind) => {
        it.each(Object.entries(STEPS))('changes nothing in %s', async (_, [example, ...steps]) => {
            const Group = GROUPS[kind];
            const changed = vi.fn();
            render(<Group disabled>{example(changed)}</Group>);
            await act(async () => {});
            const entries = readPage();
            expect(entries.length).toBeGreaterThan(0);
            // Without a step of its own here, a component takes every action away.
            if (!steps.length) for (const entry of entries) expect(entry, entry.component).toMatchObject({ disabled: true, actions: [] });
            for (const [action, ...args] of steps) {
                const entry = entries.find((one) => one.actions.includes(action));
                expect(entry, `${action} is offered`).toBeDefined();
                const result = await agent.act({ steps: [{ ref: entry.ref, action, args }] });
                expect(result.ok, `${entry.component} ${action}`).toBe(false);
                expect(result.error.message).toBeTruthy();
            }
            expect(changed).not.toHaveBeenCalled();
        });
    });
});

describe('useAgentLayer and useDisabled', () => {
    const Picker = ({ disabled = false, onPick }) => useAgentLayer({ name: 'picker', state: { disabled }, actions: { pick: onPick } }, <div role="group" aria-label="Course" />);
    const Answer = ({ disabled }) => { const [isOff, ref] = useDisabled(disabled); return <span ref={ref}>{isOff ? 'off' : 'on'}</span>; };

    it('refuses a step with a reason, by its own prop or the group\'s', async () => {
        const onPick = vi.fn();
        const { rerender } = render(<Picker onPick={onPick} disabled />);
        const pick = () => agent.act({ steps: [{ ref: 'Course', action: 'pick' }] });
        const own = await pick();
        rerender(<Fieldset legend="Group" disabled><Picker onPick={onPick} /></Fieldset>);
        const group = await pick();
        for (const result of [own, group]) expect(result).toMatchObject({ ok: false, error: { message: expect.stringContaining('takes no pick now') } });
        expect(onPick).not.toHaveBeenCalled();
    });

    it('keeps a disabled field\'s label and caption on: only its control is off', async () => {
        render(
            <TextField
                label={<>Goal <Link href="#goals">Goals</Link></>}
                caption={<Popup label="Why" trigger={<Button>Why</Button>}>Closed for now.</Popup>}
                disabled
            />,
        );
        expect(screen.getByRole('textbox')).toBeDisabled();
        expect(entriesOf('link')).toHaveLength(1);
        expect(entriesOf('link')[0].disabled).toBeFalsy();
        await userEvent.click(screen.getByRole('button', { name: 'Why' }));
        expect(await screen.findByRole('dialog', { name: 'Why' })).toBeInTheDocument();
    });

    it('leaves nothing behind for a card that left the page', async () => {
        const { unmount } = render(<Card title="Lincoln Middle" role="button" onClick={() => {}}>42 students</Card>);
        expect(entriesOf('card')).toHaveLength(1);
        unmount();
        // ui-sdk takes it off a moment after React does.
        await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 100); }); });
        expect(agent.snapshot().filter((entry) => entry.component === 'card')).toEqual([]);
    });

    it('hears a plain fieldset turned off and on by script', async () => {
        const { container } = render(<fieldset><Answer /></fieldset>);
        const fieldset = container.querySelector('fieldset');
        expect(screen.getByText('on')).toBeInTheDocument();
        await act(async () => { fieldset.disabled = true; });
        expect(await screen.findByText('off')).toBeInTheDocument();
        await act(async () => { fieldset.disabled = false; });
        expect(await screen.findByText('on')).toBeInTheDocument();
    });

    it('reaches what opens in a popup from inside the group', async () => {
        const Page = () => {
            const [isOff, setIsOff] = useState(false);
            return (
                <Fieldset legend="Group" disabled={isOff}>
                    <Popup defaultOpen trigger={<Button>Open</Button>} label="More"><Answer /><Button onClick={() => setIsOff(true)}>Turn off</Button></Popup>
                </Fieldset>
            );
        };
        render(<Page />);
        expect(await screen.findByText('on')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Turn off' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('closes an open menu when its trigger is disabled or starts saving, and leaves it closed after', async () => {
        const onPick = vi.fn();
        const Menu = (props) => <DropdownMenu trigger={<Button {...props}>Status</Button>}><ButtonItem onClick={onPick}>Late</ButtonItem></DropdownMenu>;
        for (const off of [{ disabled: true }, { isLoading: true }]) {
            const { rerender, unmount } = render(<Menu />);
            await userEvent.click(screen.getByRole('button', { name: 'Status' }));
            await screen.findByRole('menu');
            rerender(<Menu {...off} />);
            await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
            expect(document.body).not.toHaveFocus();
            rerender(<Menu />);
            await act(async () => {});
            expect(screen.queryByRole('menu')).toBeNull();
            unmount();
        }
        expect(onPick).not.toHaveBeenCalled();
    });
});
