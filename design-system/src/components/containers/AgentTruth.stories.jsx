import React, { useEffect, useRef, useState } from 'react';
import { expect, waitFor, within } from 'storybook/test';
import {
    askPerson, Breadcrumb, Button, Cascader, FileItem, Flag, FlagGroup, Frame, NotificationItem, ProgressIndicator, PromptInput,
    RichTextEditor, SearchField, SectionMessage, Sidebar, Tag, TagInput, TreeSelect,
} from '@/components';
import { startAgentBridge } from '@/lib/agentBridge';
import { inTestRunner, pressAt, pressKey, tapAt } from '@/storybook-docs/lib/test-viewport.js';
import { readQuestion } from '@/storybook-docs/lib/read-question.js';

/**
 * An agent does what it was asked, and hears the truth when nothing happened:
 * a step that can't be done is refused, with what is there instead. The person's
 * presses are real ones.
 */
export default {
    title: 'Components/Containers/Agent told the truth',
    tags: ['!dev', '!autodocs'],
};

const TREE = [{ label: 'Math', value: 'math', children: [{ label: 'Algebra', value: 'algebra' }, { label: 'Geometry', value: 'geometry', disabled: true }] }];
const CASCADE = [{ text: 'Math', value: 'math', children: [{ text: 'Algebra', value: 'algebra' }] }, { text: 'Art', value: 'art' }];
const LEVELS = [{ text: 'Home', href: '/home' }, { text: 'Reyes', href: '/reyes' }, { text: 'Unit' }];

/** Each row: what is drawn, the step, and what the agent hears. `ran` is called by whatever the component does. */
const REFUSED = {
    'a level that is not there': [(ran) => <Breadcrumb items={LEVELS.map((item) => ({ ...item, onClick: item.href && ran }))} />, 'breadcrumb', 'open', ['Geometry'], /no level "Geometry".*"Home", "Reyes", "Unit"/],
    'a level that is plain text': [(ran) => <Breadcrumb items={LEVELS.map((item) => ({ ...item, onClick: item.href && ran }))} />, 'breadcrumb', 'open', ['Unit'], /plain text.*"Home", "Reyes"/],
    'two levels of one name': [(ran) => <Breadcrumb items={['Home', 'Reyes', 'Reyes'].map((text) => ({ text, href: '#', onClick: ran }))} />, 'breadcrumb', 'open', ['Reyes'], /levels 2 and 3.*the number/],
    'a message action that is not there': [(ran) => <SectionMessage title="Schedule" actions={[{ text: 'Reschedule', onClick: ran }]}>It is provisional.</SectionMessage>, 'section-message', 'choose', ['Cancel'], /no action "Cancel".*"Reschedule"/],
    'dismissing a message that stays': [(ran) => <SectionMessage title="Schedule" dismissible={false} onDismiss={ran}>It is provisional.</SectionMessage>, 'section-message', 'dismiss', [], /can't be dismissed/],
    'marking a read update as read': [(ran) => <NotificationItem title="Ana moved a session" onMarkRead={ran} />, 'notification-item', 'markRead', [], /already read/],
    'marking an update that can’t be marked': [() => <NotificationItem title="Ana moved a session" unread />, 'notification-item', 'markRead', [], /can't be marked/],
    'opening an update with nowhere to go': [(ran) => <NotificationItem title="Ana moved a session" href={null} unread onMarkRead={ran} />, 'notification-item', 'open', [], /nowhere to open.*markRead/],
    'opening a read update with nowhere to go': [() => <NotificationItem title="Ana moved a session" href={null} />, 'notification-item', 'open', [], /nowhere to open.*nothing else/],
    'dismissing a bold flag': [(ran) => <Flag appearance="error" title="Not sent" defaultExpanded actions={[{ text: 'Try again', onClick: ran }]} onOpenChange={ran}>Offline.</Flag>, 'flag', 'dismiss', [], /one of its actions ends it.*"Try again"/],
    'expanding a flag that shows it all': [() => <Flag title="Saved" autohide={false} />, 'flag', 'expand', [], /nothing to expand/],
    'collapsing a flag that can’t': [() => <Flag title="Saved" autohide={false}>To your plan.</Flag>, 'flag', 'collapse', [], /doesn't collapse/],
    'removing a tag that is saving': [(ran) => <Tag isRemovable isLoading onAfterRemoveAction={ran}>Algebra</Tag>, 'tag', 'remove', [], /"Algebra" is still saving/],
    'step 8 of 3': [(ran) => <ProgressIndicator label="Slides" values={['1', '2', '3']} selectedIndex={0} onSelect={ran} />, 'progress-indicator', 'select', [7], /no step 7.*0 to 2/],
    'a format the editor lacks': [() => <RichTextEditor label="Notes" defaultValue="<p>Fractions</p>" />, 'rich-text-editor', 'format', ['sparkle'], /no format "sparkle".*"h1".*"bold"/],
    'a link, which a person adds': [() => <RichTextEditor label="Notes" defaultValue="<p>Fractions</p>" />, 'rich-text-editor', 'format', ['link'], /A person adds a link/],
    'a skill that is not there': [(ran) => <PromptInput label="Ask" skills={[{ value: 'plan', label: 'Plan' }]} onSkillChange={ran} />, 'prompt-input', 'setSkill', ['draw'], /no skill "draw".*"plan"/],
    'a tag already picked': [(ran) => <TagInput label="Topics" options={['Algebra']} defaultValue={['Algebra']} onValueChange={ran} />, 'tag-input', 'addTag', ['Algebra'], /already picked/],
    'one tag too many': [(ran) => <TagInput label="Topics" options={['Algebra', 'Art']} defaultValue={['Algebra']} maxTags={1} onValueChange={ran} />, 'tag-input', 'addTag', ['Art'], /Only 1 can be picked.*"Algebra"/],
    'removing a tag that is not there': [(ran) => <TagInput label="Topics" options={['Algebra']} defaultValue={['Algebra']} onValueChange={ran} />, 'tag-input', 'removeTag', ['Art'], /no tag "Art".*"Algebra"/],
    'an option under a level that lacks it': [(ran) => <Cascader label="Topic" options={CASCADE} onValueChange={ran} />, 'cascader', 'setValue', [['math', 'art']], /no option under "math" "art".*"algebra"/],
    'half a path': [(ran) => <Cascader label="Topic" options={CASCADE} onValueChange={ran} />, 'cascader', 'setValue', [['math']], /levels under it.*"algebra"/],
    'an option that is off, with one that is on': [(ran) => <TreeSelect label="Topic" multiple options={TREE} onValueChange={ran} />, 'tree-select', 'setValue', [['algebra', 'geometry']], /no option "geometry".*"algebra"/],
    'a file that did not fail': [(ran) => <FileItem name="plan.pdf" onRetry={ran} onRemove={ran} />, 'file-item', 'retry', [], /did not fail/],
    'a Panel the page lacks': [() => <Frame sidebar={<Sidebar user="tutor" activeId="home" />}>Page</Frame>, 'frame', 'setPanelOpen', [true], /no Panel/],
    'a row the search lacks': [(ran) => <SearchField placeholder="Search tutors" mode="focused" defaultPanelOpen recent={['Ada']} onSearch={ran} />, 'search-panel', 'choose', ['Zed'], /no row "Zed".*"Ada"/],
};

let show;
let ran;
const Bench = () => {
    const [node, setNode] = useState(null);
    useEffect(() => { show = setNode; }, []);
    return <main style={{ minHeight: 480 }}>{node}</main>;
};
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const put = async (draw) => {
    ran = [];
    show(null);
    await wait(30);
    show(draw((...args) => { args[0]?.preventDefault?.(); ran.push('ran'); }));
    await wait(120);
};
const entries = (component) => window.agent.snapshot().filter((entry) => entry.component === component && !entry.offPage);
const step = async (ref, action, args = []) => {
    const { ok, error, steps } = await window.agent.act({ steps: [{ ref, action, args }] });
    return { ok, said: error?.message ?? steps[0]?.result };
};
const center = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};

/** Every PLUS action that could once return without a word. */
export const RefusedWithWhatIsThere = {
    render: () => <Bench />,
    play: async () => {
        await waitFor(() => expect(show).toBeTruthy());
        for (const [what, [draw, component, action, args, words]] of Object.entries(REFUSED)) {
            await put(draw);
            // The preview's own Frame is around every story; the one under test is the last.
            const { ref } = entries(component).filter(({ actions }) => actions.includes(action)).find((entry) => component !== 'frame' || entry.panel === null) ?? {};
            const { ok, said } = await step(ref, action, args);
            await expect(ok, `${what} is refused`).toBe(false);
            await expect(said, what).toMatch(words);
            await expect(ran, `${what}: nothing ran`).toEqual([]);
        }
        show(null);
    },
};

/** The same steps, when they can be done. */
export const DoneWhenItCan = {
    render: () => <Bench />,
    play: async () => {
        await waitFor(() => expect(show).toBeTruthy());
        const opened = [];
        await put(() => <Breadcrumb items={['Home', 'Reyes', 'Reyes'].map((text, index) => ({ text, href: '#', onClick: () => opened.push(index) }))} />);
        await expect((await step('breadcrumb', 'open', [3])).ok, 'the second level of one name, by its number').toBe(true);
        await expect((await step('breadcrumb', 'open', ['Home'])).ok).toBe(true);
        await expect(opened).toEqual([2, 0]);

        await put((run) => <SectionMessage title="Schedule" actions={[{ text: 'Reschedule', onClick: run }]}>It is provisional.</SectionMessage>);
        const [{ label }] = entries('section-message');
        await expect(label, 'a message goes by its title').toBe('Schedule');
        await expect((await step(label, 'choose', ['Reschedule'])).ok, 'and answers to it').toBe(true);
        await expect(ran).toEqual(['ran']);

        await put((run) => <Tag isRemovable onAfterRemoveAction={run}>Algebra</Tag>);
        await expect((await step('Algebra', 'remove')).ok).toBe(true);
        await expect(ran).toEqual(['ran']);

        await put((run) => <Failed onRetry={run} />);
        const retried = await step('plan.pdf', 'retry');
        await expect(retried.ok, `a file goes by its name: ${retried.said}`).toBe(true);
        await expect(ran).toEqual(['ran']);

        await put(() => <PromptInput label="Ask" />);
        await expect((await step('Ask', 'setValue', ['Agent'])).ok, 'the message box goes by its name').toBe(true);
        show(null);
    },
};

const Failed = ({ onRetry }) => {
    const [status, setStatus] = useState('error');
    return <FileItem name="plan.pdf" status={status} onRetry={() => { onRetry(); setStatus('uploading'); }} onRemove={() => {}} />;
};

const Undoable = ({ onUndo, onClose }) => {
    const [flags, setFlags] = useState(['Lincoln', 'Roosevelt']);
    const close = (name) => setFlags((all) => all.filter((each) => each !== name));
    return (
        <FlagGroup containerPosition="static">
            {['Lincoln', 'Roosevelt'].map((name) => (
                <Flag
                    key={name}
                    title={`${name} is yours`}
                    autohide={false}
                    open={flags.includes(name)}
                    actions={[{ text: 'Undo', onClick: () => { onUndo(name); close(name); } }]}
                    onOpenChange={() => { onClose(name); close(name); }}
                />
            ))}
        </FlagGroup>
    );
};

/** An agent told to press Undo presses Undo, and a person's Undo works by mouse, keyboard and touch. */
export const UndoIsUndo = {
    render: () => <Bench />,
    play: async ({ canvasElement }) => {
        await waitFor(() => expect(show).toBeTruthy());
        const undone = [];
        const closed = [];
        const draw = () => put(() => <Undoable onUndo={(name) => undone.push(name)} onClose={(name) => closed.push(name)} />);
        const undos = () => within(canvasElement).getAllByRole('button', { name: 'Undo' });
        await draw();
        const both = await step('Undo', 'press');
        await expect(both.ok, 'with two flags it is asked which').toBe(false);
        await expect(closed, 'and nothing is dismissed').toEqual([]);
        const older = window.agent.snapshot().find((entry) => entry.label === 'Undo' && /Lincoln/.test(entry.row));
        await expect(await step(older.ref, 'press')).toEqual({ ok: true, said: 'Pressed "Undo".' });
        await waitFor(() => expect(undos()).toHaveLength(1));
        await expect((await step('Undo', 'press')).said, 'by its words alone').toBe('Pressed "Undo".');
        await expect(undone).toEqual(['Lincoln', 'Roosevelt']);
        await expect(closed).toEqual([]);

        if (!inTestRunner()) return;
        const presses = {
            mouse: (el) => pressAt(...center(el)),
            touch: (el) => tapAt(...center(el)),
            Enter: (el) => { el.focus(); return pressKey('Enter'); },
            Space: (el) => { el.focus(); return pressKey('Space'); },
        };
        for (const [how, press] of Object.entries(presses)) {
            undone.length = 0;
            await draw();
            await wait(400);
            await press(undos()[0]);
            await waitFor(() => expect(undone, `Undo by ${how}`).toEqual(['Lincoln']));
        }
        await expect(closed).toEqual([]);
        show(null);
    },
};

const Goes = ({ onTake, isMenu }) => {
    const [isHere, setHere] = useState(true);
    const [, redraw] = useState(0);
    const ref = useRef(null);
    useEffect(() => { ref.current.take = () => setHere(false); ref.current.redraw = () => redraw((n) => n + 1); });
    const button = isHere && <Button onClick={onTake} data-agent-confirm="Takes the session">Take session</Button>;
    return <div ref={ref} data-goes="">{isMenu ? <SectionMessage title="Open session" actions={isHere ? [{ text: 'Take session', onClick: onTake, 'data-agent-confirm': 'Takes the session' }] : []}>Friday at 4.</SectionMessage> : button}</div>;
};

/** A control that leaves while the person is being asked was not pressed, and the agent hears so. */
export const GoneWhileAsked = {
    render: () => <Bench />,
    play: async ({ canvasElement }) => {
        await waitFor(() => expect(show).toBeTruthy());
        const ofPage = window.agent;
        delete window.agent;
        // A test browser says a program drives it, so nobody would be asked.
        startAgentBridge({ ask: askPerson, isPersonThere: () => true });
        try {
            for (const isMenu of [false, true]) {
                for (const leaves of [true, false]) {
                    const what = `${isMenu ? 'a message action' : 'a button'} that ${leaves ? 'leaves' : 'stays'}`;
                    await put((run) => <Goes onTake={run} isMenu={isMenu} />);
                    const reply = isMenu ? step('Open session', 'choose', ['Take session']) : step('Take session', 'press');
                    const question = await within(document.body).findByRole('alertdialog');
                    await readQuestion();
                    canvasElement.querySelector('[data-goes]')[leaves ? 'take' : 'redraw']();
                    await wait(100);
                    within(question).getByRole('button', { name: 'Allow' }).click();
                    const { ok, said } = await reply;
                    await expect(ok, what).toBe(!leaves);
                    if (leaves) await expect(said, what).toMatch(/left the page while the person was being asked/);
                    await expect(ran, what).toEqual(leaves ? [] : ['ran']);
                }
            }
        } finally {
            window.agent = ofPage;
            show(null);
        }
    },
};
