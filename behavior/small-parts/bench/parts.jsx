import React, { useState } from 'react';
import {
    Avatar, AvatarGroup, Button, ButtonItem, Calendar, CheckboxItem, DateTag, DropdownMenu, DropdownMenuSection, FilterButton, IconButton, ImageCropper,
    LinkItem, ProgressIndicator, ProgressTracker, RadioItem, SplitButton, StatusTag, Tag, TagGroup, Toggle, ToggleGroup,
} from '@/components';

export const PEOPLE = ['Rosa Chen', 'Omar Diaz', 'Priya Nair', 'Ava Thompson', 'Leo Marsh', 'Mina Okafor', 'Theo Blum', 'Ines Costa'];
export const SUBJECTS = ['Algebra', 'Biology', 'Chemistry', 'Drama', 'Economics', 'French', 'Geometry', 'History'];
export const photo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><rect width="640" height="420" fill="#9ab"/><circle cx="460" cy="150" r="56" fill="#fff"/></svg>')}`;

const rowsOf = (n, say) => Array.from({ length: n }, (_, i) => {
    const name = SUBJECTS[i % SUBJECTS.length] + (i >= SUBJECTS.length ? ` ${i}` : '');
    return <ButtonItem key={i} onClick={() => say('pick', name)}>{name}</ButtonItem>;
});

/* Everything small that opens something. Each logs what it was asked to do. */
export const parts = {
    menu: ({ now, say }) => (
        <DropdownMenu trigger={<Button text="Actions" iconAfter="angle-down" disabled={Boolean(now.disabled)} isLoading={Boolean(now.loading)} />} isLoading={Boolean(now.rowsLoading)} onOpenChange={(open) => say('part', open ? 'open' : 'closed')} maxHeight="240px">
            {rowsOf(Number(now.rows ?? 5), say)}
        </DropdownMenu>
    ),
    split: ({ now, say }) => (
        <SplitButton aria-label="Save">
            <Button text="Save" onClick={() => say('save')} />
            <DropdownMenu trigger={<IconButton icon="angle-down" label="More save options" disabled={Boolean(now.disabled)} />} onOpenChange={(open) => say('part', open ? 'open' : 'closed')}>{rowsOf(3, say)}</DropdownMenu>
        </SplitButton>
    ),
    filter: ({ now, say }) => (
        <DropdownMenu trigger={<FilterButton label="Status" text={now.value ?? 'All'} disabled={Boolean(now.disabled)} {...(now.selected === undefined ? {} : { isSelected: Boolean(now.selected) })} />} onOpenChange={(open) => say('part', open ? 'open' : 'closed')}>{rowsOf(4, say)}</DropdownMenu>
    ),
    status: ({ now, say }) => {
        const [value, setValue] = useState('Present');
        return (
            <StatusTag appearance="success" aria-label={`Attendance, Rosa Chen: ${value}`} disabled={Boolean(now.disabled)} isLoading={Boolean(now.loading)} onOpenChange={(open) => say('part', open ? 'open' : 'closed')}
                menu={['Present', 'Absent', 'Late'].map((name) => <ButtonItem key={name} isSelected={name === value} onClick={() => { say('pick', name); setValue(name); if (now.saves) window.bench.set({ loading: true }); }}>{name}</ButtonItem>)}>
                {value}
            </StatusTag>
        );
    },
    date: ({ now, say }) => (
        <DateTag aria-label="Due date, Session 12: Due tomorrow" disabled={Boolean(now.disabled)} isLoading={Boolean(now.loading)} onOpenChange={(open) => say('part', open ? 'open' : 'closed')}
            menu={<Calendar value="2026-11-27" onValueChange={(day) => { say('pick', String(day)); if (now.saves) window.bench.set({ loading: true }); }} />}>
            Due tomorrow
        </DateTag>
    ),
    tags: ({ now, say }) => (
        <TagGroup label="Subjects" overflow="collapse" maxVisible={Number(now.max ?? 2)} disabled={Boolean(now.disabled)} style={{ width: 360 }}>
            {SUBJECTS.slice(0, Number(now.items ?? 6)).map((name) => <Tag key={name} color="blue">{name}</Tag>)}
        </TagGroup>
    ),
    avatars: ({ now }) => (
        <AvatarGroup label="Session attendees" max={Number(now.max ?? 3)}>
            {PEOPLE.slice(0, Number(now.items ?? 6)).map((name) => <Avatar key={name} name={name} />)}
        </AvatarGroup>
    ),
    /* No popup of their own. */
    toggles: ({ now, say }) => (
        <ToggleGroup label="Format" disabled={Boolean(now.disabled)} onValueChange={(value) => say('value', value.join('+') || 'none')}>
            {['Bold', 'Italic', 'Underline'].filter((n) => n !== now.without).map((name) => <Toggle key={name} value={name} text={name} />)}
        </ToggleGroup>
    ),
    tracker: ({ now, say }) => (
        <ProgressTracker label="Steps" onValueChange={(id) => say('step', id)} items={[
            { id: 'plan', label: 'Plan', status: 'visited' }, { id: 'teach', label: 'Teach', status: 'current' },
            { id: 'review', label: 'Review', status: now.stepStatus ?? 'unvisited' }, { id: 'send', label: 'Send', status: 'disabled' },
        ]} />
    ),
    dots: ({ now, say }) => {
        const [at, setAt] = useState(0);
        return <ProgressIndicator label="Slides" values={['One', 'Two', 'Three']} selectedIndex={now.at === undefined ? at : Number(now.at)} onSelect={({ index }) => { say('dot', index); setAt(index); }} />;
    },
    cropper: ({ now, say }) => (
        <div style={{ width: 360 }}>
            <ImageCropper label="Lesson banner" src={now.src === 'none' ? undefined : (now.src ?? photo)} shape={now.shape ?? 'rectangle'} showReset disabled={Boolean(now.disabled)} onCropChange={(_, d) => say('change', d.reason)} onCropCommit={(crop, d) => say('commit', d.reason, crop.x, crop.y, crop.width, crop.height, crop.rotation ?? 0)} />
        </div>
    ),
    removable: ({ now, say }) => {
        const [left, setLeft] = useState(SUBJECTS.slice(0, 4));
        return <TagGroup label="Chosen subjects">{left.map((name) => <Tag key={name} isRemovable isLoading={Boolean(now.loading)} onAfterRemoveAction={() => { say('remove', name); setLeft((all) => all.filter((x) => x !== name)); }}>{name}</Tag>)}</TagGroup>;
    },
    rows: ({ now, say }) => {
        const [on, setOn] = useState({ one: true });
        const [size, setSize] = useState('small');
        return (
            <DropdownMenu trigger={<Button text="View" />} onOpenChange={(open) => say('part', open ? 'open' : 'closed')}>
                <DropdownMenuSection title="Show">
                    {['one', 'two'].map((k) => <CheckboxItem key={k} checked={Boolean(on[k])} onCheckedChange={(v) => { say('check', k, v); setOn((s) => ({ ...s, [k]: v })); }}>{`Column ${k}`}</CheckboxItem>)}
                </DropdownMenuSection>
                <DropdownMenuSection title="Size" value={size} onValueChange={(v) => { say('radio', v); setSize(v); }}>
                    <RadioItem value="small">Small</RadioItem><RadioItem value="large">Large</RadioItem>
                </DropdownMenuSection>
                <ButtonItem disabled onClick={() => say('pick disabled')}>Archive</ButtonItem>
                <LinkItem href="#help" onClick={() => say('link')}>Help</LinkItem>
            </DropdownMenu>
        );
    },
};
