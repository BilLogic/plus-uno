import React, { useEffect, useState } from 'react';
import { expect, waitFor, within } from 'storybook/test';
import {
    Button, Card, DropdownMenu, ButtonItem, Fieldset, Link, Modal, PromptInput, RichTextEditor, SearchField, Select, Tabs, TagInput, TextArea, TextField,
} from '@/components';
import { inTestRunner, pressAt, pressKey, tapAt } from '@/storybook-docs/lib/test-viewport.js';

/**
 * An agent never types over a person. A draft in hand, words they wrote in the
 * field they are in, is theirs however long they pause, and while they type
 * nothing is written anywhere. The person here types on a real keyboard.
 */
export default {
    title: 'Components/Containers/Agent and typing',
    tags: ['!dev', '!autodocs'],
};

const SKILLS = [{ value: 'plan', label: 'Plan' }];

const Prompt = () => {
    const [value, setValue] = useState('');
    const [skill, setSkill] = useState(null);
    return <PromptInput label="Ask" value={value} onValueChange={setValue} skills={SKILLS} skill={skill} onSkillChange={setSkill} />;
};
const Note = () => {
    const [value, setValue] = useState('');
    return <TextArea label="Note" value={value} onValueChange={setValue} />;
};

/** Every field people type in: how it is drawn, and each step an agent could change it by. `ref` is the name it goes by. */
const FIELDS = {
    'Text field': [() => <TextField label="Name" />, [['Name', 'setValue', ['Agent']]]],
    'Text area': [() => <Note />, [['Note', 'setValue', ['Agent']]]],
    'Search field': [() => <SearchField label="Search tutors" placeholder="Search tutors" />, [['Search tutors', 'setValue', ['Agent']], ['Clear search', 'press']]],
    'Search field with a list': [() => <SearchField label="Search tutors" placeholder="Search tutors" suggestions={['Ada']} />, [['Search tutors', 'setValue', ['Agent']]]],
    'Prompt input': [() => <Prompt />, [['Ask', 'setValue', ['Agent']], ['Ask', 'setSkill', ['plan']]]],
    'Rich text editor': [() => <RichTextEditor label="Report" />, [['rich-text-editor', 'setText', ['Agent']], ['rich-text-editor', 'format', ['bold']]]],
    'Tag input': [() => <TagInput label="Topics" options={['Algebra']} />, [['tag-input', 'addTag', ['Algebra']]]],
    Select: [() => <Select label="Subject" options={[{ value: 'algebra', label: 'Ben' }, { value: 'art', label: 'Art' }]} />, [['Subject', 'setValue', ['algebra']]]],
};

let show;
const Bench = () => {
    const [node, setNode] = useState(null);
    useEffect(() => { show = setNode; }, []);
    return (
        <div style={{ minHeight: 480 }}>
            <nav><Link href="#there" onClick={(event) => event.preventDefault()}>There</Link></nav>
            {/* Above the field, where no open list covers it. */}
            <div><Button>Elsewhere</Button></div>
            <div>{node}</div>
        </div>
    );
};
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const started = () => waitFor(() => expect(show).toBeTruthy());
const put = async (draw) => {
    document.activeElement?.blur();
    show(null);
    await wait(50);
    show(draw());
    await wait(150);
};
const step = async (ref, action, args = []) => {
    const { ok, error, steps } = await window.agent.act({ steps: [{ ref, action, args }] });
    return { ok, said: error?.message ?? steps[0]?.result };
};
const typed = (root) => root.querySelector('textarea, [contenteditable="true"], input:not([type="hidden"])');
const textIn = (field) => field.value ?? field.textContent;
const type = async (text) => { for (const key of text) await pressKey(key === ' ' ? 'Space' : key); };
const center = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};
/** Longer than the pause that ends typing. */
const THINKS = 2300;

const HANDS = {
    mouse: (el) => pressAt(...center(el)),
    touch: (el) => tapAt(...center(el)),
    keyboard: (el) => el.focus(),
};

/** In every field: refused while they type and while they think, and done once they have left. */
const everyField = (how, names = Object.keys(FIELDS), pauses = [0]) => ({
    render: () => <Bench />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        await started();
        for (const name of names) {
            const [draw, steps] = FIELDS[name];
            await put(draw);
            const field = typed(canvasElement);
            await HANDS[how](field);
            await type('Ben');
            await expect(textIn(field), `${name}: they typed`).toContain('Ben');
            const words = textIn(field);
            for (const pause of pauses) {
                await wait(pause);
                for (const [ref, action, args] of steps) {
                    const { ok, said } = await step(ref, action, args);
                    const what = `${name}: ${action} ${pause ? 'while they think' : 'while they type'}`;
                    await expect(ok, `${what} is refused`).toBe(false);
                    await expect(said, what).toMatch(/^Someone is writing in ".+", .*try again when they leave the field\.$/i);
                    await expect(textIn(field), `${what} changes nothing`).toBe(words);
                    await expect(document.activeElement, `${what} leaves focus`).toBe(field);
                }
            }
            await type('ny');
            await expect(textIn(field), `${name}: they go on`).toContain('Benny');
            await pressAt(...center(within(canvasElement).getByRole('button', { name: 'Elsewhere', hidden: true })));
            await wait(400);
            await expect(document.activeElement, `${name}: they left`).not.toBe(field);
            const [ref, action, args] = steps[0];
            const { ok, said } = await step(ref, action, args);
            await expect(ok, `${name}: ${action} once they have left: ${said}`).toBe(true);
        }
        show(null);
    },
});

/** By mouse with the long pause, a few fields to a story so none runs too long. */
export const FieldsByMouse = everyField('mouse', ['Text field', 'Text area', 'Select'], [0, THINKS]);
export const SearchFieldsByMouse = everyField('mouse', ['Search field', 'Search field with a list', 'Tag input'], [0, THINKS]);
export const LongFieldsByMouse = everyField('mouse', ['Prompt input', 'Rich text editor'], [0, THINKS]);
export const EveryFieldByTouch = everyField('touch');
export const EveryFieldByKeyboard = everyField('keyboard');

const Form = ({ onPress }) => {
    const [note, setNote] = useState('');
    const [isOpen, setOpen] = useState(false);
    return (
        <>
            <Card>
                <TextArea label="Note" value={note} onValueChange={setNote} />
                <TextField label="Topic" />
                <Button onClick={() => { onPress('Clear'); setNote(''); }}>Clear</Button>
            </Card>
            <section>
                <Button aria-controls="ready-made" onClick={() => onPress('Use a ready-made note')}>Use a ready-made note</Button>
                <Button onClick={() => { onPress('Open details'); setOpen(true); }}>Open details</Button>
                <Button onClick={() => onPress('Refresh')}>Refresh</Button>
                <Link href="/away">Leave</Link>
            </section>
            <Modal open={isOpen} onOpenChange={setOpen} title="Details" primaryButton={{ text: 'Done', onClick: () => setOpen(false) }}>Nothing here.</Modal>
        </>
    );
};

/** What else could change the draft, or take it away, waits too. What couldn't runs. */
export const WhatCouldChangeADraft = {
    render: () => <Bench />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        await started();
        const pressed = [];
        await put(() => <div id="page-part"><Form onPress={(name) => pressed.push(name)} /></div>);
        const field = within(canvasElement).getByRole('textbox', { name: 'Note' });
        field.closest('.plus-field-stack').id = 'ready-made';
        await pressAt(...center(field));
        await type('Ben');

        const other = await step('Topic', 'setValue', ['Ratios']);
        await expect(other.ok, 'another field waits while they type').toBe(false);
        await expect(other.said).toMatch(/^Someone is typing in "Note", so this did not run\. Try again in a few seconds/);
        await expect((await step('Refresh', 'press')).ok, 'a press elsewhere runs').toBe(true);

        await wait(THINKS);
        await expect((await step('Topic', 'setValue', ['Ratios'])).ok, 'and is written once they pause').toBe(true);
        for (const name of ['Clear', 'Use a ready-made note']) {
            const { ok, said } = await step(name, 'press');
            await expect(ok, `${name} is refused`).toBe(false);
            await expect(said, name).toMatch(/could change or lose their words/);
        }
        await expect((await step('There', 'press')).ok, 'a link inside the page runs').toBe(true);
        await expect((await step('Elsewhere', 'press')).ok).toBe(true);
        const leave = await step('Leave', 'press');
        await expect(leave.ok, 'a link off the page is refused').toBe(false);
        await expect(pressed).toEqual(['Refresh']);
        await expect(field.value).toBe('Ben');

        // An agent that takes focus away first gets no further.
        await expect((await step('Open details', 'press')).ok).toBe(true);
        await waitFor(() => expect(document.activeElement).not.toBe(field));
        await expect((await step('Done', 'press')).ok).toBe(true);
        await wait(400);
        await expect((await step('Note', 'setValue', ['Agent'])).ok, 'the draft is still theirs').toBe(false);
        await pressAt(...center(within(canvasElement).getByRole('button', { name: 'Elsewhere' })));
        await expect((await step('Note', 'setValue', ['Agent'])).ok, 'until they go somewhere themselves').toBe(true);
        await expect(field.value).toBe('Agent');

        // The words in it are the agent's now, so being in the field is not a draft.
        await pressAt(...center(field));
        await expect((await step('Note', 'setValue', ['Agent again'])).ok).toBe(true);
        await type('!');
        await wait(THINKS);
        await expect((await step('Note', 'setValue', ['Third'])).ok, 'until they add to them').toBe(false);
        show(null);
    },
};

/** A Modal, a set of tabs and an edit in place each hold the field, so an agent can't close or leave them under a person. */
export const WhatHoldsADraft = {
    render: () => <Bench />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        await started();
        const page = within(document.body);
        const HOLDERS = {
            Modal: [() => <Modal open title="Edit note" onOpenChange={() => {}} primaryButton={{ text: 'Save', onClick: () => {} }}><TextField label="Held" /></Modal>, [['Edit note', 'setOpen', [false]], ['Save', 'press'], ['Close', 'press']]],
            Tabs: [() => <Tabs aria-label="Views" defaultValue="one"><Tabs.Tab value="one">One</Tabs.Tab><Tabs.Tab value="two">Two</Tabs.Tab><Tabs.Panel value="one"><TextField label="Held" /></Tabs.Panel><Tabs.Panel value="two">Second</Tabs.Panel></Tabs>, [['tabs', 'setValue', ['two']], ['Two', 'press']]],
            Fieldset: [() => <Fieldset legend="Session"><TextField label="Held" /><Button>Reset</Button></Fieldset>, [['Reset', 'press']]],
        };
        for (const [name, [draw, steps]] of Object.entries(HOLDERS)) {
            await put(draw);
            await wait(400);
            const field = page.getByRole('textbox', { name: 'Held' });
            await pressAt(...center(field));
            await type('Ben');
            await wait(THINKS);
            for (const [ref, action, args] of steps) {
                const { ok, said } = await step(ref, action, args);
                await expect(ok, `${name}: ${ref} ${action} (${said})`).toBe(false);
                await expect(said, `${name}: ${ref}`).toMatch(/Someone is writing in "Held"/);
            }
            await expect(field.value).toBe('Ben');
        }
        show(null);
        await wait(400);
        await expect(canvasElement).toBeInTheDocument();
    },
};

/** Words from before are not a draft, a sent message leaves none, and a menu elsewhere still opens. */
export const NotADraft = {
    render: () => <Bench />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        await started();
        await put(() => <TextField label="Name" defaultValue="Ada" />);
        const field = typed(canvasElement);
        await pressAt(...center(field));
        await expect((await step('Name', 'setValue', ['Agent'])).ok, 'in a field, nothing typed').toBe(true);

        await put(() => <TextField label="Name" />);
        await pressAt(...center(typed(canvasElement)));
        await type('Be');
        await pressKey('Backspace');
        await pressKey('Backspace');
        await expect((await step('Name', 'setValue', ['Agent'])).ok, 'emptied by hand, about to write again').toBe(false);
        await wait(THINKS);
        await expect((await step('Name', 'setValue', ['Agent'])).ok, 'emptied and left so').toBe(true);

        await put(() => <><TextField label="Name" /><p>Far from it</p><DropdownMenu trigger={<Button>More</Button>}><ButtonItem>Rename</ButtonItem></DropdownMenu></>);
        await expect((await step('Name', 'setValue', ['Ada'])).ok, 'a field nobody is in').toBe(true);
        show(null);
    },
};
