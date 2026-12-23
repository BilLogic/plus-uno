import React, { useState } from 'react';
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/react/menu';
import { Toggle as SdkToggle } from '@ui-sdk/react/toggle';
import * as DS from '@/components';
import { PEOPLE, SUBJECTS, photo } from './parts.jsx';

const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const Box = ({ children, width }) => <main style={{ padding: 24, display: 'grid', gap: 16, justifyItems: 'start', width }}>{children}<DS.Button text="Page button" /></main>;

export const cases = {
    /* Button: a promise from onClick, with and without `isSelected`. */
    slowPress: ({ now, say }) => {
        const [on, setOn] = useState(false);
        const save = async () => { say('sent'); await wait(600); if (now.fails) throw new Error('Could not save'); setOn((v) => !v); say('done'); };
        const Part = { button: DS.Button, icon: DS.IconButton, filter: DS.FilterButton }[now.kind ?? 'button'];
        const props = { button: { text: 'Pin' }, icon: { icon: 'thumbtack', label: 'Pin' }, filter: { text: 'Pin', hasChevronDown: false } }[now.kind ?? 'button'];
        return <Box><Part {...props} {...(now.toggle ? { isSelected: on } : {})} onClick={save} /></Box>;
    },
    /* Plain buttons in every state. */
    buttons: ({ now, say }) => (
        <Box>
            <DS.Button text="Send" isLoading={Boolean(now.loading)} disabled={Boolean(now.disabled)} onClick={() => { say('send'); if (now.saves) window.bench.set({ loading: true }); }} />
            <DS.LinkButton text="Open" href="#open" onClick={() => say('open link')} />
            <DS.IconButton icon="trash" label="Delete note" tooltip="Delete note" onClick={() => say('delete')} />
            <DS.CloseButton label="Dismiss" onClick={() => say('dismiss')} />
            <DS.LinkIconButton icon="book" label="Open guide" href="#guide" onClick={() => say('guide')} />
            <DS.Toggle text="Pin note" onPressedChange={(v) => say('pinned', v)} disabled={Boolean(now.disabled)} />
            <DS.ButtonGroup label="Reply"><DS.Button text="Yes" onClick={() => say('yes')} /><DS.Button text="No" onClick={() => say('no')} /></DS.ButtonGroup>
            <DS.FooterActions leadingAction={<DS.Button text="Discard" appearance="danger" onClick={() => say('discard')} />}><DS.Button text="Cancel" onClick={() => say('cancel')} /><DS.Button text="Save" appearance="primary" onClick={() => say('save')} /></DS.FooterActions>
        </Box>
    ),
    /* A form: which buttons submit it. */
    form: ({ say }) => (
        <Box><form onSubmit={(e) => { e.preventDefault(); say('submit'); }}>
            <input aria-label="Title" />
            <DS.Button text="Plain" onClick={() => say('plain')} /><DS.Toggle text="Star" /><DS.Tag isSelected={false} onClick={() => say('tag')}>Math</DS.Tag>
            <DS.Tag isRemovable onAfterRemoveAction={() => say('remove')}>Art</DS.Tag><DS.StatusTag aria-label="Status" menu={<DS.ButtonItem>Late</DS.ButtonItem>}>Present</DS.StatusTag>
            <DS.Button type="submit" text="Submit" />
        </form></Box>
    ),
    /* Tags of every kind. */
    tags: ({ now, say }) => {
        const [on, setOn] = useState(false);
        const busy = { isLoading: Boolean(now.loading), disabled: Boolean(now.disabled) };
        return (
            <Box>
                <DS.Tag isSelected={on} {...busy} onClick={() => { say('toggle'); setOn(!on); }}>Fractions</DS.Tag>
                <DS.Tag href="#rosa" isRemovable {...busy} onClick={() => say('follow')} onAfterRemoveAction={() => say('remove')}>Rosa Chen</DS.Tag>
                <DS.Tag href="#art" {...busy} onClick={() => say('follow art')}>Art</DS.Tag>
                <DS.Tag isRemovable {...busy} onAfterRemoveAction={() => say('remove music')}>Music</DS.Tag>
                <DS.CompetencyTag subject="advocacy" isRemovable {...busy} onAfterRemoveAction={() => say('remove advocacy')} />
                <DS.Tag>{`A very long subject name that cannot fit ${'x'.repeat(40)}`}</DS.Tag>
                <DS.StatusTag maxWidth={80}>Waiting for a reply from school</DS.StatusTag>
                <DS.DateTag maxWidth={80}>Due on Wednesday, November 27</DS.DateTag>
            </Box>
        );
    },
    /* The +n menu's rows act. */
    tagMenu: ({ now, say }) => {
        const [on, setOn] = useState({});
        return (
            <Box><DS.TagGroup label="Subjects" overflow="collapse" maxVisible={Number(now.max ?? 1)} style={{ width: now.width ? Number(now.width) : 400 }}>
                {SUBJECTS.slice(0, Number(now.items ?? 5)).map((name, i) => (i === 4
                    ? <DS.Tag key={name} href="#econ" onClick={() => say('follow', name)}>{name}</DS.Tag>
                    : <DS.Tag key={name} isSelected={Boolean(on[name])} isLoading={now.busy === name} onClick={() => { say('toggle', name); setOn((s) => ({ ...s, [name]: !s[name] })); }}>{name}</DS.Tag>))}
            </DS.TagGroup></Box>
        );
    },
    /* Steps that are links. */
    links: ({ say, now }) => (
        <Box><DS.ProgressTracker label="Steps" orientation={now.orientation ?? 'horizontal'} onValueChange={now.quiet ? undefined : (id) => say('step', id)} items={[
            { id: 'plan', label: 'Plan', status: 'visited', href: '#plan', onClick: () => say('click plan') }, { id: 'teach', label: 'Teach', status: 'current' },
            { id: 'review', label: 'Review', status: 'visited', href: '#review' }, { id: 'send', label: 'Send', status: 'disabled', href: '#send' },
        ]} /></Box>
    ),
    /* A tracker whose steps move on. */
    journey: ({ say }) => {
        const [at, setAt] = useState(0);
        return <Box><DS.ProgressTracker label="Steps" onValueChange={(id) => { say('step', id); setAt(Number(id)); }} items={['Plan', 'Teach', 'Review', 'Send'].map((label, i) => ({ id: String(i), label, status: i === at ? 'current' : i < at ? 'visited' : 'unvisited' }))} /></Box>;
    },
    /* Two of everything. */
    twins: ({ say }) => (
        <Box>{['First', 'Second'].map((who) => (
            <section key={who} aria-label={who}>
                <DS.DropdownMenu trigger={<DS.Button text={`${who} menu`} />}><DS.ButtonItem onClick={() => say(who)}>Go</DS.ButtonItem></DS.DropdownMenu>
                <DS.StatusTag aria-label={`${who} status`} menu={<DS.ButtonItem>Late</DS.ButtonItem>}>Present</DS.StatusTag>
                <DS.DateTag aria-label={`${who} date`} menu={<DS.Calendar value="2026-11-27" onValueChange={() => {}} />}>Due</DS.DateTag>
                <DS.ToggleGroup label={`${who} format`}><DS.Toggle value="b" text="Bold" /><DS.Toggle value="i" text="Italic" /></DS.ToggleGroup>
                <DS.ProgressTracker label={`${who} steps`} onValueChange={(id) => say(who, id)} items={[{ id: 'a', label: 'A', status: 'current' }, { id: 'b', label: 'B', status: 'unvisited' }]} />
                <DS.TagGroup label={`${who} tags`} overflow="collapse" maxVisible={1} style={{ width: 300 }}>{SUBJECTS.slice(0, 4).map((s) => <DS.Tag key={s}>{s}</DS.Tag>)}</DS.TagGroup>
                <DS.AvatarGroup label={`${who} people`} max={2}>{PEOPLE.slice(0, 4).map((p) => <DS.Avatar key={p} name={p} />)}</DS.AvatarGroup>
                <div style={{ width: 300 }}><DS.ImageCropper label={`${who} photo`} src={photo} shape="circle" /></div>
                <DS.ProgressBar ariaLabel={`${who} bar`} value={20} /><DS.Separator />
                <DS.ScrollBar maxHeight={60} aria-label={`${who} notes`}><div style={{ height: 300 }}>Notes</div></DS.ScrollBar>
            </section>
        ))}</Box>
    ),
    /* A controlled menu that says no, and one that opens by code. */
    controlled: ({ now, say }) => (
        <Box>
            <DS.DropdownMenu open={Boolean(now.open)} onOpenChange={(next, d) => { say('asked', next, d?.reason); if (!now.refuse) window.bench.set({ open: next }); }} trigger={<DS.Button text="Controlled" />}><DS.ButtonItem onClick={() => say('pick')}>Go</DS.ButtonItem></DS.DropdownMenu>
            <DS.StatusTag aria-label="Attendance, Rosa Chen" open={Boolean(now.statusOpen)} onOpenChange={(next) => { say('status asked', next); if (!now.refuse) window.bench.set({ statusOpen: next }); }} menu={<DS.ButtonItem>Late</DS.ButtonItem>}>Present</DS.StatusTag>
        </Box>
    ),
    /* Retry and late rows. */
    late: ({ now, say }) => (
        <Box><DS.DropdownMenu trigger={<DS.Button text="Late rows" />} isLoading={now.stage === 'loading'} hasError={now.stage === 'error'} onRetry={() => { say('retry'); window.bench.set({ stage: 'loading' }); }}>
            {SUBJECTS.slice(0, Number(now.rows ?? 4)).map((s) => <DS.ButtonItem key={s} onClick={() => say('pick', s)}>{s}</DS.ButtonItem>)}
        </DS.DropdownMenu></Box>
    ),
    /* A menu row that opens a Modal, and one that removes its own trigger. */
    handoff: ({ say }) => {
        const [modal, setModal] = useState(false);
        const [rows, setRows] = useState(PEOPLE.slice(0, 3));
        return (
            <Box>
                <DS.DropdownMenu trigger={<DS.Button text="More" />}><DS.ButtonItem onClick={() => setModal(true)}>Rename</DS.ButtonItem></DS.DropdownMenu>
                <DS.Modal open={modal} onOpenChange={setModal} title="Rename session" showBottomButtons={false}><DS.TextField label="Name" /></DS.Modal>
                {rows.map((name) => <DS.DropdownMenu key={name} trigger={<DS.IconButton icon="ellipsis" label={`Actions for ${name}`} />}><DS.ButtonItem onClick={() => { say('removed', name); setRows((all) => all.filter((x) => x !== name)); }}>Remove</DS.ButtonItem></DS.DropdownMenu>)}
            </Box>
        );
    },
    menubar: ({ say }) => (
        <Box><DS.Menubar label="Session menus">{['File', 'Edit', 'View'].map((name) => (
            <DS.DropdownMenu key={name} trigger={<DS.Button text={name} appearance="subtle" />}>{['Alpha', 'Beta', 'Gamma'].map((r) => <DS.ButtonItem key={r} onClick={() => say(name, r)}>{`${name} ${r}`}</DS.ButtonItem>)}</DS.DropdownMenu>
        ))}</DS.Menubar></Box>
    ),
    /* An item that affects someone, for an agent. */
    marked: ({ say }) => (
        <Box>
            <DS.Tag isRemovable data-agent-confirm={'Removes Rosa Chen\nShe is told by email.'} onAfterRemoveAction={() => say('removed rosa')}>Rosa Chen</DS.Tag>
            <DS.Button text="Send note" data-agent-confirm={'Sends the note\nIt goes to 3 tutors.'} onClick={() => say('sent')} />
            <DS.DropdownMenu trigger={<DS.Button text="Session actions" />}><DS.ButtonItem data-agent-confirm={'Calls off the session\nTutors are told.'} onClick={() => say('called off')}>Call off</DS.ButtonItem></DS.DropdownMenu>
        </Box>
    ),
    /* ui-sdk's own menu, as its docs draw it, to tell its behavior from ours. */
    sdkMenu: ({ now, say }) => {
        const [on, setOn] = useState({});
        const rows = ['Red', 'Green', 'Blue'].map((k) => {
            const row = now.controlled ? <MenuCheckboxItem key={k} checked={Boolean(on[k])} onCheckedChange={(v) => setOn((s) => ({ ...s, [k]: v }))}>{k}</MenuCheckboxItem> : <MenuCheckboxItem key={k} value={now.keyed ? k : undefined} defaultChecked={false}>{k}</MenuCheckboxItem>;
            return now.keyed && now.controlled ? React.cloneElement(row, { value: k }) : row;
        });
        return <Box><Menu open={now.byCode ? Boolean(now.open) : undefined} onOpenChange={(v) => { say('asked', v); window.bench.set({ open: v }); }}><MenuTrigger>Colors</MenuTrigger><MenuContent>{rows}<MenuItem>Reset</MenuItem></MenuContent></Menu></Box>;
    },
    sdkToggle: ({ say }) => <Box><SdkToggle onPressedChange={(v) => say('pressed', v)} onClick={async () => { say('sent'); await wait(600); say('done'); }}>Pin</SdkToggle></Box>,
    checks: () => {
        const [on, setOn] = useState({});
        return <Box><DS.DropdownMenu trigger={<DS.Button text="Colors" />}>{['Red', 'Green', 'Blue'].map((k) => <DS.CheckboxItem key={k} checked={Boolean(on[k])} onCheckedChange={(v) => setOn((s) => ({ ...s, [k]: v }))}>{k}</DS.CheckboxItem>)}<DS.ButtonItem>Reset</DS.ButtonItem></DS.DropdownMenu></Box>;
    },
    /* A disabled Fieldset, as PLUS draws one, around a hand-written trigger. */
    fieldset: ({ now, say }) => {
        const [open, setOpen] = useState(false);
        const own = now.own === 'false' ? { disabled: false } : {};
        return <Box><DS.Fieldset legend="Locked" disabled><DS.DropdownMenu trigger={<button type="button" {...own}>Raw</button>} {...(now.controlled ? { open, onOpenChange: setOpen } : {})}><DS.ButtonItem onClick={() => say('pick')}>Go</DS.ButtonItem></DS.DropdownMenu>
            <Menu><MenuTrigger>Bare</MenuTrigger><MenuContent><MenuItem>Go</MenuItem></MenuContent></Menu>
            <DS.Tag isRemovable onAfterRemoveAction={() => say('remove')}>Music</DS.Tag><DS.Tag isSelected={false} onClick={() => say('toggle')}>Art</DS.Tag><DS.ProgressIndicator label="Slides" values={['One', 'Two']} selectedIndex={0} onSelect={() => say('dot')} />
            <DS.AvatarGroup label="People" max={2}>{PEOPLE.slice(0, 4).map((p) => <DS.Avatar key={p} name={p} />)}</DS.AvatarGroup></DS.Fieldset></Box>;
    },
    /* What is only read. */
    readonly: ({ now }) => (
        <Box width={400}>
            <DS.ProgressBar ariaLabel="Upload" value={Number(now.value ?? 20)} isIndeterminate={Boolean(now.unknown)} /><DS.ProgressBar type="measurement" ariaLabel="Hours" value={3} max={10} />
            <DS.ProgressRing value={Number(now.value ?? 20)} label="Ring" /><DS.ProgressIndicator label="Dots" values={['a', 'b', 'c']} selectedIndex={1} />
            <DS.ProgressTracker label="Read only" items={[{ id: 'a', label: 'A', status: 'visited' }, { id: 'b', label: 'B', status: 'current' }]} />
            <DS.ChangeTag value={Number(now.value ?? 3)} comparison="vs last week" /><DS.CountTag value={Number(now.value ?? 4)} label="4 unread messages" /><DS.Avatar name="Rosa Chen" status="online" src={now.src} />
            {now.spin && <DS.Spinner label="Loading notes" />}
            <DS.Separator>or</DS.Separator><DS.VisuallyHidden>Hidden words</DS.VisuallyHidden>
        </Box>
    ),
};
