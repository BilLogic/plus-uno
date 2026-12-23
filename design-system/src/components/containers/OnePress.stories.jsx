import React, { useState } from 'react';
import { expect, waitFor, within } from 'storybook/test';
import { createAgent } from '@ui-sdk/react/agent';
import { Button, ButtonGroup, ButtonItem, DropdownMenu, FileItem, FileUpload, FilterButton, IconButton, Modal, Pagination, Popup, Select, SortableList, Tag, TagInput, TextArea, TextField } from '@/components';
import { isSecondHalf } from '@/lib/onePress';
import { holdKey, inTestRunner, pressAt, pressKey, pressTwice, tapAt } from '@/storybook-docs/lib/test-viewport.js';

/**
 * One press does one thing (`@/lib/onePress`): the second half of a double
 * press, and the repeats of a held Enter or Space, never land on what has just
 * come under the pointer or taken focus. A second press on the same control
 * counts. The presses here are real ones, because the browser decides what a
 * double click's second half and a held key do.
 */
export default {
    title: 'Components/Containers/One press',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

let ran = [];
const did = (what) => { ran.push(what); };
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
/** A save that takes a while. */
const save = async (what) => { did(what); await wait(1500); };
const page = () => within(document.body);
const button = (name) => page().getByRole('button', { name });
const center = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};
const PAD = { padding: 'var(--card-pad)' };
const TOPICS = ['Slope', 'Area', 'Angles', 'Ratios'];
const useTopics = () => {
    const [topics, setTopics] = useState(TOPICS);
    return [topics, (topic) => { did(topic); setTopics((all) => all.filter((each) => each !== topic)); }, setTopics];
};

/** Longer than a double press, so what comes next is a new one. */
const over = () => wait(600);

/** Presses `name` twice, `gap` ms apart, and expects `wanted` to have run. */
const twice = (render, name, how, wanted, after) => ({
    render,
    play: async () => {
        if (!inTestRunner()) return;
        ran = [];
        await waitFor(() => expect(button(name)).toBeVisible());
        await over();
        const at = center(button(name));
        if (how === 'key' || how === 'space') button(name).focus();
        await pressTwice(how, 150, ...at);
        await wait(400);
        expect(ran, `${how}: what ran`).toEqual(wanted);
        await after?.(at);
    },
});
/** Holds a key on `name`. */
const held = (render, name, key, wanted, after) => ({
    render,
    play: async () => {
        if (!inTestRunner()) return;
        ran = [];
        await waitFor(() => expect(button(name)).toBeVisible());
        await over();
        button(name).focus();
        await holdKey(key, 900);
        await over();
        expect(ran, `${key} held: what ran`).toEqual(wanted);
        await after?.();
    },
});

// --- What takes the place of an item that went ---

const Lessons = () => {
    const [topics, remove] = useTopics();
    return <div style={{ ...PAD, width: 400 }}><SortableList label="Lessons" items={topics.map((topic) => ({ id: topic, label: topic }))} onRemove={remove} /></div>;
};
/** The next item can still be removed, once the double press is over. */
const nextOne = async (at) => {
    await over();
    await pressAt(...at);
    await waitFor(() => expect(ran, 'a press after that counts').toEqual(['Area', 'Angles']));
};
export const SortableListByMouse = twice(() => <Lessons />, 'Remove Area', 'mouse', ['Area'], nextOne);
export const SortableListByTouch = twice(() => <Lessons />, 'Remove Area', 'tap', ['Area']);
export const SortableListByEnter = twice(() => <Lessons />, 'Remove Area', 'key', ['Area']);
export const SortableListBySpace = twice(() => <Lessons />, 'Remove Area', 'space', ['Area']);
export const SortableListEnterHeld = held(() => <Lessons />, 'Remove Area', 'Enter', ['Area']);

/** Two tags as wide as each other, so the next × comes to the same place. */
const TagRow = () => {
    const [topics, remove] = useTopics();
    return <div style={{ ...PAD, display: 'flex' }}>{topics.map((topic) => <Tag key={topic} label="Area" removeButtonLabel={`Remove ${topic}`} isRemovable onAfterRemoveAction={() => remove(topic)} />)}</div>;
};
export const TagByMouse = twice(() => <TagRow />, 'Remove Area', 'mouse', ['Area']);
/** The page is too busy to answer until after both halves: when a press was made counts, not when it was heard. */
const BusyTags = () => {
    const [topics, remove] = useTopics();
    return (
        <div style={{ ...PAD, display: 'flex' }}>
            {topics.map((topic) => (
                <Tag
                    key={topic}
                    label="Area"
                    removeButtonLabel={`Remove ${topic}`}
                    isRemovable
                    onAfterRemoveAction={() => {
                        const until = performance.now() + 800;
                        while (performance.now() < until);
                        remove(topic);
                    }}
                />
            ))}
        </div>
    );
};
export const TagOnABusyPage = twice(() => <BusyTags />, 'Remove Area', 'mouse', ['Area']);
export const TagByTouch = twice(() => <TagRow />, 'Remove Area', 'tap', ['Area']);
export const TagByEnter = twice(() => <TagRow />, 'Remove Area', 'key', ['Area']);

const Files = () => {
    const [topics, remove] = useTopics();
    return <div style={{ ...PAD, width: 400 }}><FileUpload label="Files" multiple>{topics.map((topic) => <FileItem key={topic} name={`${topic}.pdf`} status="done" onRemove={() => remove(topic)} />)}</FileUpload></div>;
};
export const FileByMouse = twice(() => <Files />, 'Remove Area.pdf', 'mouse', ['Area']);
export const FileByTouch = twice(() => <Files />, 'Remove Area.pdf', 'tap', ['Area']);
export const FileByEnter = twice(() => <Files />, 'Remove Area.pdf', 'key', ['Area']);

const NUMBERS = Array.from({ length: 6 }, (_, i) => `Unit ${i + 1}`);
const Picks = ({ as: Field }) => {
    const [value, setValue] = useState(NUMBERS.slice(0, 5));
    return <div style={{ ...PAD, width: 600 }}><Field label="Topics" options={NUMBERS.map((each) => ({ value: each, label: each }))} {...(Field === Select && { multiple: true })} value={value} onValueChange={(next) => { did(next.length); setValue(next); }} /></div>;
};
Picks.propTypes = { as: () => null };
export const SelectTagByMouse = twice(() => <Picks as={Select} />, 'Remove Unit 1', 'mouse', [4]);
export const SelectTagByTouch = twice(() => <Picks as={Select} />, 'Remove Unit 1', 'tap', [4]);
export const TagInputTagByMouse = twice(() => <Picks as={TagInput} />, 'Remove Unit 1', 'mouse', [4]);
export const TagInputTagByTouch = twice(() => <Picks as={TagInput} />, 'Remove Unit 1', 'tap', [4]);

// --- A selected-style button that saves ---

const Saves = ({ as: Part = Button, ...props }) => <div style={PAD}><Part isSelected={false} onClick={() => save('sent')} {...props} /></div>;
Saves.propTypes = { as: () => null };
const PIN = () => <Saves>Pin</Saves>;
/** It says it is busy, keeps focus, and takes a press again once the save is over. */
const busyThenReady = async (at) => {
    expect(button('Pin')).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(button('Pin')).not.toHaveAttribute('aria-busy'), { timeout: 3000 });
    await pressAt(...at);
    await waitFor(() => expect(ran, 'a press after that counts').toEqual(['sent', 'sent']));
};
export const SavesOnceByMouse = twice(PIN, 'Pin', 'mouse', ['sent'], busyThenReady);
export const SavesOnceByTouch = twice(PIN, 'Pin', 'tap', ['sent']);
export const SavesOnceByEnter = twice(PIN, 'Pin', 'key', ['sent'], async () => expect(button('Pin')).toHaveFocus());
export const SavesOnceEnterHeld = held(PIN, 'Pin', 'Enter', ['sent']);
export const IconButtonSavesOnce = twice(() => <Saves as={IconButton} icon="star" label="Pin" />, 'Pin', 'mouse', ['sent']);
export const FilterButtonSavesOnce = twice(() => <Saves as={FilterButton} text="Pin" />, 'Pin', 'mouse', ['sent']);

/** One that says `isLoading` itself takes no key either, though it keeps focus. */
export const LoadingTakesNoKey = {
    render: () => <Saves isLoading>Pin</Saves>,
    play: async () => {
        if (!inTestRunner()) return;
        ran = [];
        await over();
        button('Pin').focus();
        expect(button('Pin')).toHaveFocus();
        await pressKey('Enter');
        await pressKey('Space');
        await wait(100);
        expect(ran).toEqual([]);
    },
};

// --- A key held on what opens something ---

const Menu = () => (
    <div style={PAD}>
        <DropdownMenu trigger={<Button>Actions</Button>}>
            <ButtonItem onClick={() => did('first row')}>Copy link</ButtonItem>
            <ButtonItem onClick={() => did('second row')}>Rename</ButtonItem>
        </DropdownMenu>
    </div>
);
const menuIsOpen = async () => {
    await over();
    expect(page().getByRole('menuitem', { name: 'Copy link' })).toHaveFocus();
    await pressKey('Enter');
    await waitFor(() => expect(ran, 'a new press picks the row').toEqual(['first row']));
};
export const MenuEnterHeld = held(() => <Menu />, 'Actions', 'Enter', [], menuIsOpen);
export const MenuSpaceHeld = held(() => <Menu />, 'Actions', 'Space', [], menuIsOpen);
export const MenuByEnterTwice = twice(() => <Menu />, 'Actions', 'key', [], menuIsOpen);

const Note = () => {
    const [isOpen, setOpen] = useState(false);
    return (
        <>
            <Button style={{ position: 'fixed', top: 0, left: 0 }} onClick={() => { did('open'); setOpen(true); }}>Notes and goals</Button>
            <Modal open={isOpen} onOpenChange={(next) => { did('close'); setOpen(next); }} width="4-col" title="Iris" showBottomButtons={false}>
                <TextArea label="Note" data-autofocus />
            </Modal>
        </>
    );
};
const note = () => page().getByRole('textbox', { name: 'Note' });
/** Nothing was typed by the press that opened it, and typing works at once. */
const noteIsEmpty = async () => {
    note().focus();
    expect(note().value).toBe('');
    for (const key of ['a', 'Space', 'b', 'Enter', 'Enter', 'c']) await pressKey(key);
    expect(note().value, 'every key typed counts').toBe('a b\n\nc');
};
const FocusesNote = () => {
    const [isOpen, setOpen] = useState(false);
    return (
        <div style={PAD}>
            {isOpen ? <TextArea label="Note" autoFocus /> : <Button onClick={() => setOpen(true)}>Add note</Button>}
        </div>
    );
};
export const NoteEnterHeld = held(() => <FocusesNote />, 'Add note', 'Enter', [], noteIsEmpty);
export const NoteEnterTwice = twice(() => <FocusesNote />, 'Add note', 'key', [], noteIsEmpty);

// --- A Modal that opens or closes under the pointer ---

const staysOpen = async () => {
    await waitFor(() => expect(page().getByRole('dialog')).toBeVisible());
    await over();
    await pressAt(5, 5);
    await waitFor(() => expect(ran, 'a press outside after that closes it').toEqual(['open', 'close']));
};
export const ModalOpensByMouse = twice(() => <Note />, 'Notes and goals', 'mouse', ['open'], staysOpen);
export const ModalOpensByTouch = twice(() => <Note />, 'Notes and goals', 'tap', ['open'], staysOpen);
export const ModalOpensByEnter = twice(() => <Note />, 'Notes and goals', 'key', ['open'], staysOpen);

const SignUp = () => {
    const [isOpen, setOpen] = useState(true);
    return (
        <>
            <Button style={{ position: 'fixed', inset: 0, width: '100%', height: '100%' }} onClick={() => did('sort')}>Teacher</Button>
            <Modal open={isOpen} onOpenChange={setOpen} width="4-col" title="Sign up?" primaryButton={{ text: 'Sign up', onClick: () => { did('sign up'); setOpen(false); } }} />
        </>
    );
};
const pageWorks = async (at) => {
    expect(page().queryByRole('dialog')).toBeNull();
    await over();
    await pressAt(...at);
    await waitFor(() => expect(ran, 'a press after that counts').toEqual(['sign up', 'sort']));
};
export const ModalClosesByMouse = twice(() => <SignUp />, 'Sign up', 'mouse', ['sign up'], pageWorks);
export const ModalClosesByTouch = twice(() => <SignUp />, 'Sign up', 'tap', ['sign up'], pageWorks);
export const ModalClosesByEnter = twice(() => <SignUp />, 'Sign up', 'key', ['sign up'], pageWorks);
export const ModalClosesEnterHeld = held(() => <SignUp />, 'Sign up', 'Enter', ['sign up']);

// --- What still counts ---

const Steps = () => {
    const [at, setAt] = useState(1);
    return (
        <div style={{ ...PAD, display: 'grid', justifyItems: 'start' }}>
            <ButtonGroup>
                <Button onClick={() => did('less')}>Less</Button>
                <Button onClick={() => did('more')}>More</Button>
            </ButtonGroup>
            <Pagination page={at} pageCount={20} onPageChange={(next) => { did(next); setAt(next); }} />
        </div>
    );
};
const SAME = ['mouse', 'tap', 'key', 'space'];
const same = (how) => twice(() => <Steps />, 'More', how, ['more', 'more']);
export const SameControlByMouse = same(SAME[0]);
export const SameControlByTouch = same(SAME[1]);
export const SameControlByEnter = same(SAME[2]);
export const SameControlBySpace = same(SAME[3]);
export const PagingByMouse = twice(() => <Steps />, 'Next', 'mouse', [2, 3]);
export const PagingByEnter = twice(() => <Steps />, 'Next', 'key', [2, 3]);

/** Where each press began, in ms, so a test can say that two were quick. */
const quick = async (press) => {
    const times = [];
    const note_ = (event) => { if (!event.repeat && event.key !== 'Tab') times.push(event.timeStamp); };
    window.addEventListener('pointerdown', note_, true);
    window.addEventListener('keydown', note_, true);
    try { await press(); } finally {
        window.removeEventListener('pointerdown', note_, true);
        window.removeEventListener('keydown', note_, true);
    }
    expect(times.length).toBe(2);
    expect(times[1] - times[0], 'the two presses were as close as a double press').toBeLessThan(500);
};
/** Two small neighbors, pressed just either side of the line between them. */
const Neighbors = ({ leaves = false }) => {
    const [isGone, setGone] = useState(false);
    return (
        <div style={{ position: 'relative', height: 100 }}>
            {!isGone && <Button style={{ position: 'absolute', top: 20, left: 20, width: 40 }} onClick={() => { did('one'); setGone(leaves); }}>1</Button>}
            <Button style={{ position: 'absolute', top: 20, left: 60, width: 40 }} onClick={() => did('two')}>2</Button>
        </div>
    );
};
Neighbors.propTypes = { leaves: () => null };
const neighbors = (press, reach, leaves) => ({
    render: () => <Neighbors leaves={leaves} />,
    play: async () => {
        if (!inTestRunner()) return;
        ran = [];
        await over();
        const { right } = button('1').getBoundingClientRect();
        const [, y] = center(button('1'));
        await quick(async () => {
            await press(right - reach, y);
            await press(right + reach, y);
        });
        await waitFor(() => expect(ran).toEqual(['one', 'two']));
    },
});
export const NeighborsByMouse = neighbors(pressAt, 3, false);
export const NeighborsByTouch = neighbors(tapAt, 8, false);
/** The first goes when it is pressed. The second was there all along. */
export const NeighborStaysByMouse = neighbors(pressAt, 3, true);
export const NeighborStaysByTouch = neighbors(tapAt, 8, true);

/** Tab in between makes the second press a new one. */
export const TabBetween = {
    render: () => <Steps />,
    play: async () => {
        if (!inTestRunner()) return;
        ran = [];
        await over();
        button('Less').focus();
        await quick(async () => {
            await pressKey('Enter');
            await pressKey('Tab');
            await pressKey('Enter');
        });
        await waitFor(() => expect(ran).toEqual(['less', 'more']));
    },
};

/** Arrows and Backspace repeat in a field, Space and Enter do in a field of many lines, and Escape always works. */
export const HeldKeysInFields = {
    render: () => (
        <div style={PAD}>
            <Popup trigger={<Button>Details</Button>} label="Details">Details</Popup>
            <TextField label="Seats" type="number" defaultValue="1" />
            <TextArea label="Note" defaultValue="a long note that is here to go" />
        </div>
    ),
    play: async () => {
        if (!inTestRunner()) return;
        await over();
        note().focus();
        note().setSelectionRange(30, 30);
        await holdKey('ArrowLeft', 300);
        expect(note().selectionStart, 'ArrowLeft repeats').toBeLessThan(28);
        await holdKey('Backspace', 300);
        expect(note().value.length, 'Backspace repeats').toBeLessThan(28);
        const { length } = note().value;
        await holdKey('Space', 300);
        await holdKey('Enter', 300);
        expect(note().value.match(/ {3}/), 'Space repeats').not.toBeNull();
        expect(note().value.match(/\n{3}/), 'Enter repeats').not.toBeNull();
        expect(note().value.length).toBeGreaterThan(length + 5);
        await over();
        button('Details').focus();
        await pressKey('Enter');
        await waitFor(() => expect(page().getByRole('dialog', { name: 'Details' })).toBeVisible());
        await pressKey('Escape');
        await waitFor(() => expect(page().queryByRole('dialog', { name: 'Details' })).toBeNull());
    },
};

/** An agent's presses all count, however quick, and right after a person's. */
export const AgentIsNeverHeld = {
    render: () => <Steps />,
    play: async () => {
        if (!inTestRunner()) return;
        ran = [];
        await over();
        const agent = createAgent({ allow: () => true });
        try {
            await pressAt(...center(button('Less')));
            for (const ref of ['More', 'Less', 'More', 'More']) {
                const { ok } = await agent.act({ steps: [{ ref, action: 'press' }] });
                expect(ok, `${ref}: the agent is told it worked`).toBe(true);
            }
            expect(ran).toEqual(['less', 'more', 'less', 'more', 'more']);
        } finally { agent.destroy?.(); }
    },
};

/** Nothing looks or reads as disabled while a press is dropped. */
export const NothingLooksDisabled = twice(() => <Lessons />, 'Remove Area', 'mouse', ['Area'], async () => {
    for (const each of page().getAllByRole('button')) expect(each).toBeEnabled();
    expect(document.querySelector('[aria-busy="true"], [aria-disabled="true"]')).toBeNull();
});

/** A button that waits lets a press through to what it is in. Near its edge, where the box around it was in reach too. */
export const SaveInABox = {
    render: () => <div style={PAD} onClick={() => did('box')}><Button isSelected={false} onClick={(event) => { event.stopPropagation(); return save('sent'); }}>Pin</Button></div>,
    play: async () => {
        if (!inTestRunner()) return;
        ran = [];
        await over();
        const { left } = button('Pin').getBoundingClientRect();
        const [, y] = center(button('Pin'));
        await pressTwice('mouse', 150, left + 4, y);
        await wait(300);
        expect(ran).toEqual(['sent']);
        await over();
        await pressAt(left - 4, y);
        await waitFor(() => expect(ran, 'the box takes a press of its own').toEqual(['sent', 'box']));
    },
};

/** An action that runs once and stays on screen asks `isSecondHalf`: the rule lets a second press on the same control through. */
const KeepAll = () => <div style={PAD}><Button onClick={(event) => { if (!isSecondHalf(event)) did('keep'); }}>Keep all</Button></div>;
const keptAgain = async (at) => {
    await over();
    await pressAt(...at);
    await waitFor(() => expect(ran, 'a new press counts').toEqual(['keep', 'keep']));
    button('Keep all').click();
    await waitFor(() => expect(ran, 'so does an agent’s').toEqual(['keep', 'keep', 'keep']));
};
export const RunsOnceByMouse = twice(() => <KeepAll />, 'Keep all', 'mouse', ['keep'], keptAgain);
export const RunsOnceByTouch = twice(() => <KeepAll />, 'Keep all', 'tap', ['keep'], keptAgain);
export const RunsOnceByEnter = twice(() => <KeepAll />, 'Keep all', 'key', ['keep'], keptAgain);
export const RunsOnceBySpace = twice(() => <KeepAll />, 'Keep all', 'space', ['keep'], keptAgain);
