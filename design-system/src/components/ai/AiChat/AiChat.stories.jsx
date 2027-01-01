import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import {
    AiChat,
    AI_CHAT_STORAGE_KEY,
    Breadcrumb,
    Button,
    Sidebar,
    Modal,
    PANEL_STORAGE_KEY,
} from '@/components';
import { inTestRunner, pressKey, pressTwice, wheelAt, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { focused } from '@/storybook-docs/lib/focused.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { stubReducedMotionQuery } from '@/storybook-docs/lib/reduced-motion.js';
import { px, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { slotContent } from '@/storybook-docs/lib/docs-demo-parts.jsx';
import DocsAiAgent from '@/storybook-docs/chrome/DocsAiAgent';
import { buildDocsEntries } from '@/storybook-docs/chrome/docsSearch';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import { AI_CHAT_FULLSCREEN_BELOW } from './aiChatState.js';
import { groupArgTypes } from '@/lib/propGroups.js';

/**
 * AI chat — a floating action button at the bottom right of the Page opens
 * chat as a popup; from there it moves to the Panel or to full screen.
 *
 * THE TEST SEAM IS THIS FILE. Each story drives the mode switches a person
 * makes, then reads what is on screen: the button, the popup, the Panel
 * landmark, the full-screen dialog and what the tab remembered.
 */

const HEIGHT = 900;
// Tall enough for the open popup (--ai-chat-height) over the button and its pads, so it stays inside its canvas.
const DOCS_HEIGHT = 'calc(var(--ai-chat-height) + var(--ai-chat-fab-size) + var(--page-pad) * 3)';

const STARTERS = [
    { id: 'summarize', label: 'Summarize today’s sessions', text: 'Summarize my upcoming sessions at Lincoln Middle.' },
    { id: 'next', label: 'Review SMART goals', text: 'Which students need a SMART goal check-in next?' },
];

const BREADCRUMBS = [{ text: 'Home', href: '#' }];
const ACCOUNT = { id: 'maya-k', name: 'Maya K.', role: 'Lead' };

/** The conversation in a chat: a finished answer is also said once in a hidden status, so answers are looked up here. */
const logIn = (node) => within(within(node).getByRole('log', { name: 'Conversation' }));

const respond = async (text) => `You asked: "${text}". Maya K. has 3 Grade 7 math sessions at Lincoln Middle today.`;

const ChatPage = ({ height = '100vh', withModal = false, ...args }) => {
    const [modal, setModal] = React.useState(false);
    return (
    <div style={{ height }}>
        <AiChat
            header={<Breadcrumb items={BREADCRUMBS} />}
            sidebar={<Sidebar user="tutor" activeTabId="home" account={ACCOUNT} />}
            respond={respond}
            starters={STARTERS}
            {...args}
        >
            {slotContent('Today’s Grade 7 math sessions at Lincoln Middle')}
            {withModal ? <div><Button text="Page settings" onClick={() => setModal(true)} /></div> : null}
            {withModal ? (
                <Modal
                    open={modal}
                    title="Page settings"
                    primaryButton={{ text: 'Done', onClick: () => setModal(false) }}
                    onOpenChange={(open) => !open && setModal(false)}
                >
                    Settings
                </Modal>
            ) : null}
        </AiChat>
    </div>
    );
};

/** These stories read settled layouts, so the Frame's space motion is held off; its own motion stories live in Frame.stories. */
const settledLayout = (Story) => <MotionPreferenceContext.Provider value><Story /></MotionPreferenceContext.Provider>;

export default {
    decorators: [settledLayout],
    title: 'AI UI/Components/AI chat',
    component: AiChat,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
    // Each story starts with nothing remembered for chat or the Panel.
    beforeEach: () => {
        window.sessionStorage.removeItem(AI_CHAT_STORAGE_KEY);
        window.sessionStorage.removeItem(PANEL_STORAGE_KEY);
    },
    // Under 768 an open chat takes the whole screen, over the docs page that shows the demo, so a
    // demo on that page starts closed there; its button opens it.
    render: (args, { viewMode }) => (
        <ChatPage {...args} defaultOpen={args.defaultOpen && !(viewMode === 'docs' && window.matchMedia(`(max-width: ${AI_CHAT_FULLSCREEN_BELOW - 0.02}px)`).matches)} />
    ),
    // Called while a story plays or renders: an explicit spy, so Storybook has no implicit action to flag.
    args: { onModeChange: fn(), onFeedback: fn() },
    argTypes: groupArgTypes(AiChat, {
        defaultMode: { control: 'select', options: ['popup', 'panel', 'fullscreen'], table: { category: 'Design' } },
        withModal: {
            storyOnly: true,
            table: { disable: true },
        },
        height: {
            storyOnly: true,
            table: { disable: true },
        },
        defaultOpen: { control: 'boolean', table: { category: 'Design' } },
        title: { control: 'text', table: { category: 'Design' } },
        respond: { table: { disable: true } },
        starters: { table: { disable: true } },
        children: { table: { disable: true } },
        storageKey: { control: false, table: { disable: true } },
        panelLabel: { control: false, table: { disable: true } },
        onModeChange: { control: false, table: { disable: true } },
        onFeedback: { control: false, table: { disable: true } },
    }),
};

/* ------------------------------------------------------------- probes */

const parts = (canvasElement) => {
    const body = within(document.body);
    return {
        canvas: within(canvasElement),
        body,
        fab: () => body.queryByRole('button', { name: 'AI chat' }),
        popup: () => document.querySelector('.plus-popup.plus-ai-chat__popup'),
        panel: () => canvasElement.querySelector('.plus-frame__panel'),
        landmark: () => within(canvasElement).queryByRole('complementary', { name: 'AI chat' }),
        fullscreen: () => document.querySelector('.plus-ai-chat__fullscreen'),
        remembered: () => JSON.parse(window.sessionStorage.getItem(AI_CHAT_STORAGE_KEY)),
    };
};

const press = (scope, name) => userEvent.click(scope.getByRole('button', { name }));

/** Overview: chat closed, the button at the bottom right of the Page. A short, wide Page: the button sits in its corner. */
export const Overview = {
    args: { height: '240px' /* demo frame */ },
};

/** Docs: the popup, open, in an inline frame. Nothing is remembered. */
export const Popup = {
    args: { defaultOpen: true, storageKey: null, height: DOCS_HEIGHT },
    parameters: { layout: 'padded' },
};

/** Docs: chat in the Panel, open. */
export const PanelMode = {
    args: { defaultMode: 'panel', defaultOpen: true, storageKey: null, height: DOCS_HEIGHT },
    parameters: { layout: 'padded' },
};

/** Docs: chat full screen, open. */
export const Fullscreen = {
    args: { defaultMode: 'fullscreen', defaultOpen: true, storageKey: null, height: DOCS_HEIGHT },
};

/** Docs: the playground. Chat starts open in the Panel, so every control works inline; nothing is remembered. */
export const Interactive = {
    args: { defaultMode: 'panel', defaultOpen: true, title: 'AI chat', storageKey: null, height: DOCS_HEIGHT },
    parameters: { layout: 'padded' },
};

/** 1440: the button opens the popup; the popup moves to the Panel, to full screen and back, and closes. */
export const SwitchingModes = {
    play: async ({ canvasElement }) => withTestViewport(1440, HEIGHT, async () => {
        const p = parts(canvasElement);
        await expect(p.fab(), 'the button is the one way in').not.toBeNull();
        await expect(p.popup(), 'closed to start').toBeNull();

        await userEvent.click(p.fab());
        await waitFor(() => expect(p.popup(), 'the button opens the popup').not.toBeNull());
        await expect(p.fab(), 'the button stays while the popup is open').not.toBeNull();
        await expect(p.panel()).toBeNull();

        await press(within(p.popup()), 'Move to Panel');
        await waitFor(() => expect(p.landmark(), 'the Panel opens').not.toBeNull());
        await expect(p.popup(), 'the popup is gone').toBeNull();
        await expect(p.fab(), 'the button hides while chat is in the Panel').toBeNull();
        await expect(p.remembered()).toEqual({ mode: 'panel', open: true });

        await press(within(p.panel()), 'Full screen');
        await waitFor(() => expect(p.fullscreen(), 'full screen opens').not.toBeNull());
        await waitFor(() => expect(p.panel(), 'the Panel closes').toBeNull());
        await expect(p.fab(), 'the button hides in full screen').toBeNull();

        await press(within(p.fullscreen()), 'Exit full screen');
        await waitFor(() => expect(p.landmark(), 'back in the Panel').not.toBeNull());
        await waitFor(() => expect(p.fullscreen()).toBeNull());

        await press(within(p.panel()), 'Move to popup');
        await waitFor(() => expect(p.popup(), 'back in the popup').not.toBeNull());
        await waitFor(() => expect(p.panel()).toBeNull());
        await expect(p.fab(), 'the button is back').not.toBeNull();

        await press(within(p.popup()), 'Close chat');
        await waitFor(() => expect(p.popup(), 'Close closes it').toBeNull());
        await expect(p.fab(), 'the button stays').not.toBeNull();
        await expect(p.remembered(), 'a popup is never remembered open').toEqual({ mode: 'popup', open: false });
    }),
};

/** The conversation moves with the mode, and Clear chat empties it. */
export const ConversationFollowsTheMode = {
    play: async ({ canvasElement }) => withTestViewport(1440, HEIGHT, async () => {
        const p = parts(canvasElement);
        await userEvent.click(p.fab());
        await waitFor(() => expect(p.popup()).not.toBeNull());
        const input = within(p.popup()).getByRole('textbox', { name: 'Message to AI chat' });
        await userEvent.type(input, 'Hello there{Enter}');
        await waitFor(() => expect(logIn(p.popup()).getByText(/You asked: "Hello there"/)).toBeInTheDocument());

        await press(within(p.popup()), 'Move to Panel');
        await waitFor(() => expect(p.panel()).not.toBeNull());
        await expect(within(p.panel()).getByText('Hello there'), 'the message came along').toBeInTheDocument();

        await press(within(p.panel()), 'Clear chat');
        await waitFor(() => expect(within(p.panel()).queryByText('Hello there')).toBeNull());
        await expect(within(p.panel()).getByRole('button', { name: 'Clear chat' }), 'nothing left to clear').toBeDisabled();
    }),
};

/** The composer's picked skill shows as a read-only tag above the sent message. */
export const SentWithASkill = {
    args: {
        defaultMode: 'panel',
        defaultOpen: true,
        storageKey: null,
        height: DOCS_HEIGHT,
        // An example only: PLUS ships no AI skill until a surface needs one.
        skills: [{ value: 'summarize', label: 'Summarize session notes', icon: 'summarize' }],
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Skills' }));
        // The list is on the document body, outside the canvas.
        await userEvent.click(await within(document.body).findByRole('option', { name: /Summarize session notes/ }));
        await userEvent.type(canvas.getByRole('textbox', { name: 'Message to AI chat' }), 'For Maya{Enter}');
        const log = within(canvas.getByRole('log', { name: 'Conversation' }));
        await expect(log.getByText('Summarize session notes')).toBeVisible();
        await expect(log.getByText('For Maya')).toBeVisible();
        await expect(log.queryByRole('button', { name: /Remove/ })).toBeNull();
        // A sent message holding a skill tag pads block with --pad-y-lg; a plain one stays at --pad-y-sm.
        const tagged = log.getByText('For Maya').closest('.plus-ai-chat__message--user');
        const tagPad = tokenLength(canvasElement, '--pad-y-lg');
        await expect(px(getComputedStyle(tagged).paddingTop), 'tagged top padding').toBe(tagPad);
        await expect(px(getComputedStyle(tagged).paddingBottom), 'tagged bottom padding').toBe(tagPad);
        await userEvent.type(canvas.getByRole('textbox', { name: 'Message to AI chat' }), 'Plain follow-up{Enter}');
        const plain = (await log.findByText('Plain follow-up')).closest('.plus-ai-chat__message--user');
        const plainPad = tokenLength(canvasElement, '--pad-y-sm');
        await expect(px(getComputedStyle(plain).paddingTop), 'plain top padding').toBe(plainPad);
        await expect(px(getComputedStyle(plain).paddingBottom), 'plain bottom padding').toBe(plainPad);
    },
};

const LONG_ANSWER = Array.from({ length: 10 }, (_, i) => `Line ${i + 1} of a long answer about today’s sessions at Lincoln Middle.`).join('\n\n');
const answerSlowly = async () => {
    await new Promise((resolve) => { setTimeout(resolve, 700); });
    return LONG_ANSWER;
};

/** The chat follows new answers while the reader is at the end, lets go when the reader scrolls up, and follows again once back at the end. */
export const ScrollingUpStopsFollowing = {
    args: {
        defaultMode: 'panel',
        defaultOpen: true,
        storageKey: null,
        height: DOCS_HEIGHT,
        respond: answerSlowly,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const field = canvas.getByRole('textbox', { name: 'Message to AI chat' });
        const log = canvas.getByRole('log', { name: 'Conversation' });
        const atEnd = () => log.scrollHeight - log.clientHeight - log.scrollTop < 2;
        let answers = 0;
        const say = (text) => userEvent.type(field, `${text}{Enter}`);
        const answered = async () => {
            answers += 1;
            await waitFor(() => expect(within(log).getAllByText(/Line 1 of a long answer/)).toHaveLength(answers), { timeout: 4000 });
        };
        const ask = async (text) => {
            await say(text);
            await answered();
        };

        // Send until it overflows.
        await ask('First question');
        while (log.scrollHeight <= log.clientHeight + 40 && answers < 6) {
            await ask(`Question ${answers + 1}`);
        }
        await expect(log.scrollHeight).toBeGreaterThan(log.clientHeight);
        await waitFor(() => expect(atEnd()).toBe(true));

        // The reader's own message goes into view; then the reader scrolls up and the chat lets go.
        await say('While I read');
        log.scrollTop = 0;
        await waitFor(() => expect(log).not.toHaveAttribute('data-sticking'));

        // The answer arrives and the view stays where the reader left it.
        await answered();
        await expect(log.scrollTop).toBe(0);
        await expect(canvas.getByRole('button', { name: 'Go to newest message' }), 'and the arrow offers the way down').toBeVisible();

        // Back at the end, the next answer is followed again.
        log.scrollTop = log.scrollHeight;
        await waitFor(() => expect(log).toHaveAttribute('data-sticking'));
        await ask('Back at the end');
        await waitFor(() => expect(atEnd()).toBe(true));
    },
};

/* ------------------------------------------------ the floating message box */

const LONG_CHAT_KEY = 'plus-ai-chat-long';
/** Low enough that the long conversation scrolls in every mode. */
const LOW = 600;
const NEWEST = 'Tell me if you want it shorter or more formal.';

const LONG_CHAT = [
    ['user', 'What happened in Ava’s last session?'],
    ['ai', 'Ava joined 15 minutes late and worked on equivalent fractions with Maya K. She solved four of six problems without help. Maya noted that she was tired and that she asked for shorter problem sets.\n\nShe did not attend the two sessions after that. No reason was recorded for either day.'],
    ['user', 'What should I focus on next?'],
    ['ai', 'Start with a short check on equivalent fractions, since that is where she stopped.\n\nThen try three problems on comparing fractions. Keep each set to four problems, as she asked.\n\nSee [her goals](#goals) before you plan the rest.'],
    ['user', 'Draft a short message to her teacher.'],
    ['ai', `Here is a draft you can edit:\n\nHi Ms. Rivera, Ava missed her last two math sessions. She was making good progress with equivalent fractions. Is there a time this week that works better for her? We can move the next session if that helps.\n\n${NEWEST}`],
].map(([role, text], i) => ({ id: `m${i}`, role, text }));

/** Starts a story with a conversation already kept for the tab, which is how a reload finds it. */
const keepChat = (messages) => () => {
    window.sessionStorage.removeItem(LONG_CHAT_KEY);
    window.sessionStorage.setItem(`${LONG_CHAT_KEY}-messages`, JSON.stringify(messages));
    return () => {
        window.sessionStorage.removeItem(LONG_CHAT_KEY);
        window.sessionStorage.removeItem(`${LONG_CHAT_KEY}-messages`);
    };
};

const longChat = {
    beforeEach: keepChat(LONG_CHAT),
    args: { defaultMode: 'panel', defaultOpen: true, storageKey: LONG_CHAT_KEY },
};

/** The parts of the chat that is open, wherever it sits, and where each one is. */
const boxParts = () => {
    const chat = document.querySelector('.plus-ai-chat');
    const log = within(chat).getByRole('log', { name: 'Conversation' });
    const field = within(chat).getByRole('textbox', { name: 'Message to AI chat' });
    const box = field.closest('.plus-field');
    const arrow = () => within(chat).queryByRole('button', { name: 'Go to newest message' });
    const rect = (node) => node.getBoundingClientRect();
    return {
        chat, log, field, box, arrow, rect,
        newest: () => [...log.querySelectorAll('.plus-ai-chat__message')].at(-1),
        atEnd: () => log.scrollHeight - log.clientHeight - log.scrollTop < 2,
        /** What a person sees at a point: null when it is under something else. */
        onTop: (x, y) => document.elementFromPoint(x, y),
        shown: () => Boolean(arrow()) && !arrow().closest('[inert]') && getComputedStyle(arrow()).opacity === '1',
        gone: () => !arrow() || Boolean(arrow().closest('[inert]')),
        scrollUp: (by = 220) => { log.scrollTop = log.scrollHeight - log.clientHeight - by; },
    };
};

/** The newest message rests whole above the box, thumbs included. */
const expectNothingCovered = async (p) => {
    await waitFor(() => expect(p.atEnd(), 'at the newest message').toBe(true));
    await waitFor(() => expect(p.rect(p.newest()).bottom, 'the newest message ends above the box').toBeLessThan(p.rect(p.box).top));
    await waitFor(() => expect(p.gone(), 'no arrow at the newest message').toBe(true));
};

/** Scrolled up, messages pass behind the box and none comes out below it, and the arrow floats clear above it. */
const expectRunsOnBehind = async (p) => {
    p.scrollUp();
    await waitFor(() => expect(p.shown(), 'the arrow shows while scrolled up').toBe(true));
    const box = p.rect(p.box);
    await expect(p.rect(p.log).bottom, 'the conversation runs on behind the box').toBeGreaterThan(box.top);
    await expect(p.rect(p.log).bottom, 'and none of it comes out below').toBeLessThan(box.bottom);
    await expect(p.box.contains(p.onTop(box.left + box.width / 2, box.top + 4)), 'the box is over the conversation').toBe(true);
    const footer = getComputedStyle(p.box.closest('.plus-panel-footer'));
    await expect(footer.borderTopWidth, 'no line above the box').toBe('0px');
    const arrow = p.rect(p.arrow());
    await expect(arrow.bottom, 'the arrow is clear of the box').toBeLessThan(box.top);
    await expect(arrow.width, 'round').toBe(arrow.height);
    await expect(Math.abs((arrow.left + arrow.right) - (box.left + box.right)), 'and centered over it').toBeLessThan(3);
};

/** The message box floats: messages run on behind it, and at the newest one nothing is covered. An arrow goes back to the newest message. */
export const LongConversation = {
    ...longChat,
    args: { ...longChat.args, height: DOCS_HEIGHT },
    parameters: { layout: 'padded' },
    play: async () => withTestViewport(1440, HEIGHT, async () => {
        const p = boxParts();
        await expectNothingCovered(p);
        await expectRunsOnBehind(p);
        await userEvent.click(p.arrow());
        await expectNothingCovered(p);
    }),
};

/** The same in full screen. */
export const LongConversationFullscreen = {
    ...longChat,
    args: { ...longChat.args, defaultMode: 'fullscreen' },
    play: async () => withTestViewport(1440, LOW, async () => {
        const p = boxParts();
        await expectNothingCovered(p);
        await expectRunsOnBehind(p);
    }),
};

/** The same at 375, where the Panel floats over the Page. */
export const LongConversationAt375 = {
    ...longChat,
    play: async () => withTestViewport(375, 667, async () => {
        const p = boxParts();
        await expectNothingCovered(p);
        await expectRunsOnBehind(p);
        await expect(p.rect(p.chat).right, 'nothing past the window').toBeLessThanOrEqual(375);
    }),
};

/** A conversation that fits rests above the box, does not scroll and has no arrow. */
export const ShortConversation = {
    ...longChat,
    beforeEach: keepChat(LONG_CHAT.slice(0, 2)),
    play: async () => withTestViewport(1440, HEIGHT, async () => {
        const p = boxParts();
        await waitFor(() => expect(p.log.scrollHeight, 'nothing to scroll').toBe(p.log.clientHeight));
        await expect(p.rect(p.newest()).bottom).toBeLessThan(p.rect(p.box).top);
        await expect(p.arrow(), 'the arrow is out of reach').toBeNull();
        await expect(p.chat.querySelector('.plus-ai-chat__to-end'), 'but it is part of the chat').not.toBeNull();
    }),
};

const FIVE_LINES = 'One{Shift>}{Enter}{/Shift}two{Shift>}{Enter}{/Shift}three{Shift>}{Enter}{/Shift}four{Shift>}{Enter}{/Shift}five';

/** Types five lines, and checks that the box grew by them and the newest message is still whole above it. */
const growTheBox = async (p) => {
    const before = p.rect(p.box).height;
    await userEvent.type(p.field, FIVE_LINES);
    await expect(p.rect(p.box).height, 'the box grew').toBeGreaterThan(before + 40);
    await expectNothingCovered(p);
};

/** A long prompt grows the box: the newest message stays whole above it, and a reader who has scrolled up stays where they were. */
export const LongPromptGrowsTheBox = {
    ...longChat,
    play: async () => withTestViewport(1440, LOW, async () => {
        const p = boxParts();
        await expectNothingCovered(p);
        await growTheBox(p);
        await expectRunsOnBehind(p);

        const kept = p.log.scrollTop;
        await userEvent.clear(p.field);
        await userEvent.type(p.field, FIVE_LINES);
        await expect(p.log.scrollTop, 'the reader stays where they were').toBe(kept);
        await expect(p.shown()).toBe(true);
    }),
};

/** A conversation that only just fits starts to scroll as the prompt grows, and the newest message is still whole above the box. */
export const LongPromptOverAChatThatFits = {
    ...longChat,
    play: async () => withTestViewport(1440, HEIGHT, async () => {
        const p = boxParts();
        await waitFor(() => expect(p.log.scrollHeight, 'nothing to scroll yet').toBe(p.log.clientHeight));
        await growTheBox(p);
        await expect(p.log.scrollHeight, 'now it scrolls').toBeGreaterThan(p.log.clientHeight);
    }),
};

/**
 * The arrow from the keyboard: Tab reaches it between the conversation and the
 * prompt, and when it goes, focus moves to the prompt. Holding Enter on it does
 * not send what is written there, and Shift+Enter still makes a new line. A
 * mouse press leaves focus where it was.
 */
export const ArrowFromTheKeyboard = {
    ...longChat,
    args: { ...longChat.args, respond: fn(respond) },
    beforeEach: () => {
        const forget = keepChat(LONG_CHAT)();
        const restore = stubReducedMotionQuery(document);
        return () => { forget(); restore(); };
    },
    play: async ({ args }) => withTestViewport(1440, LOW, async () => {
        const p = boxParts();
        await expectNothingCovered(p);
        await userEvent.type(p.field, 'A draft');
        p.scrollUp();
        await waitFor(() => expect(p.shown()).toBe(true));
        await userEvent.tab({ shift: true });
        await expect(p.arrow(), 'one step back from the prompt').toHaveFocus();
        await expect(p.shown(), 'and still there').toBe(true);

        await userEvent.keyboard('{Enter>4/}');
        await expect(p.field, 'focus moves to the prompt').toHaveFocus();
        await expect(p.atEnd(), 'reduced motion: there at once').toBe(true);
        await expectNothingCovered(p);
        await expect(p.field, 'the draft is still there').toHaveValue('A draft');
        await expect(args.respond, 'and was not sent').not.toHaveBeenCalled();

        await userEvent.keyboard('{Shift>}{Enter}{/Shift}more');
        await expect(p.field, 'Shift+Enter makes a new line and typing works').toHaveValue('A draft\nmore');
        await expect(args.respond, 'and still was not sent').not.toHaveBeenCalled();

        // It goes because the reader scrolled to the end while it had focus.
        p.scrollUp();
        await waitFor(() => expect(p.shown()).toBe(true));
        p.arrow().focus();
        const { left, top } = p.rect(p.log);
        await wheelAt(left + 40, top + 40, 0, 2000);
        await expectNothingCovered(p);
        await waitFor(() => expect(p.field, 'focus is not lost with it').toHaveFocus());

        // A mouse press takes no focus, so it opens no on-screen keyboard.
        p.field.blur();
        p.scrollUp();
        await waitFor(() => expect(p.shown()).toBe(true));
        await userEvent.click(p.arrow());
        await expectNothingCovered(p);
        await expect(p.field).not.toHaveFocus();
    }),
};

const arrowDoubleEnterNeverSends = (defaultMode) => ({
    ...longChat,
    tags: ['test'],
    args: { ...longChat.args, defaultMode, respond: fn(respond) },
    play: async ({ args }) => {
        if (!inTestRunner()) return;
        await withTestViewport(1440, LOW, async () => {
            await waitFor(() => expect(document.querySelector('.plus-ai-chat')).not.toBeNull());
            const p = boxParts();
            await expectNothingCovered(p);
            await userEvent.type(p.field, 'A draft');
            p.scrollUp();
            await waitFor(() => expect(p.shown()).toBe(true));

            await pressKey('Shift+Tab');
            await expect(p.arrow(), 'one step back from the prompt').toHaveFocus();
            await newPress();
            const box = p.rect(p.arrow());
            await pressTwice('key', 120, box.left + box.width / 2, box.top + box.height / 2);
            await new Promise((resolve) => { setTimeout(resolve, 200); });
            await expect(p.field, 'focus moves to the prompt').toHaveFocus();
            await expect(p.field, 'the draft is still there').toHaveValue('A draft');
            await expect(args.respond, 'and was not sent').not.toHaveBeenCalled();

            // Focus is on the text box: typing reaches it, and Enter after the window sends.
            await pressKey('.');
            await expect(p.field, 'typing reaches the box').toHaveValue('A draft.');
            await expect(args.respond, 'and sends nothing').not.toHaveBeenCalled();

            await newPress();
            await pressKey('Enter');
            await waitFor(() => expect(args.respond, 'Enter after the window sends').toHaveBeenCalledTimes(1));
            await expect(args.respond.mock.calls[0][0]).toBe('A draft.');
            await expect(p.field).toHaveValue('');
        });
    },
});

/** Two quick presses of Enter on Go to newest message in the Panel never send a half-written draft. */
export const ArrowDoubleEnterKeepsTheDraft = arrowDoubleEnterNeverSends('panel');
/** The same in the popup. */
export const ArrowDoubleEnterKeepsTheDraftInPopup = arrowDoubleEnterNeverSends('popup');

/** Every control in the conversation reached with Tab is in sight: above the box, and not under the arrow. */
export const KeyboardFocusIsNeverCovered = {
    ...longChat,
    play: async () => withTestViewport(1440, LOW, async () => {
        const p = boxParts();
        await expectNothingCovered(p);
        const inSight = async (from) => {
            const at = document.activeElement;
            const { left, right, top, bottom } = p.rect(at);
            await expect(top, `${from}: below the header`).toBeGreaterThanOrEqual(p.rect(p.log).top);
            await expect(bottom, `${from}: above the box`).toBeLessThanOrEqual(p.rect(p.box).top);
            await expect(at.contains(p.onTop((left + right) / 2, (top + bottom) / 2)), `${from}: nothing over it`).toBe(true);
            const arrow = p.gone() ? null : p.rect(p.arrow());
            if (arrow) await expect(bottom <= arrow.top || right <= arrow.left || left >= arrow.right, `${from}: not under the arrow`).toBe(true);
        };
        const walk = async (key, from) => {
            let steps = 0;
            await pressKey(key);
            while (p.log.contains(document.activeElement) && steps < 20) {
                steps += 1;
                // The scroll event, and the arrow that follows it, come a frame later.
                await new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });
                await inSight(`${from} ${steps}`);
                await pressKey(key);
            }
            return steps;
        };
        p.field.focus();
        await expect(await walk('Shift+Tab', 'back'), 'the thumbs of three replies, one stop each, and a link').toBe(4);
        // Forward again from the header, over a conversation left at its start.
        p.log.scrollTop = 0;
        await expect(await walk('Tab', 'forward')).toBe(4);
    }),
};

const QUESTION = 'Which students missed two sessions this month?';
const FAILED_CHAT_KEY = 'plus-ai-chat-failed';
const FAILED = "Couldn't answer. Your question is still here.";

/** Answers with what each call of `outcomes` gives, in order: an Error fails, anything else is the reply. The last one repeats. */
const answersInTurn = (...outcomes) => {
    const answer = fn(async () => {
        const outcome = outcomes[Math.min(answer.mock.calls.length, outcomes.length) - 1];
        await new Promise((resolve) => { setTimeout(resolve, 250); });
        if (outcome instanceof Error) throw outcome;
        return outcome;
    });
    return answer;
};

const failedParts = () => {
    const chat = document.querySelector('.plus-ai-chat');
    const log = within(chat).getByRole('log', { name: 'Conversation' });
    return {
        chat,
        field: within(chat).getByRole('textbox', { name: 'Message to AI chat' }),
        shown: () => within(log).queryByText(FAILED),
        again: () => within(log).queryByRole('button', { name: 'Try again' }),
        asked: (text = QUESTION) => within(log).queryAllByText(text).length,
        answer: (text) => within(log).findByText(text),
        said: () => within(chat).getAllByRole('status').map((region) => region.textContent).join(' '),
    };
};

const askAndFail = async (p, text = QUESTION) => {
    await userEvent.type(p.field, `${text}{Enter}`);
    await waitFor(() => expect(p.shown(), 'the chat says it couldn’t answer').toBeVisible());
};

const failingChat = (respondWith) => ({
    args: { defaultMode: 'panel', defaultOpen: true, storageKey: null, height: DOCS_HEIGHT, respond: respondWith },
});

/** Docs: a question the chat couldn't answer, with the way to ask it again. Kept for the tab, so a reload shows it too. */
export const CouldNotAnswer = {
    args: { defaultMode: 'panel', defaultOpen: true, storageKey: FAILED_CHAT_KEY, height: DOCS_HEIGHT, respond: async () => 'Leo and Ava missed two sessions this month.' },
    parameters: { layout: 'padded' },
    beforeEach: () => {
        window.sessionStorage.setItem(`${FAILED_CHAT_KEY}-messages`, JSON.stringify([{ id: 'u0', role: 'user', text: QUESTION, failed: 1 }]));
        return () => [FAILED_CHAT_KEY, `${FAILED_CHAT_KEY}-messages`].forEach((key) => window.sessionStorage.removeItem(key));
    },
    play: async () => {
        const p = failedParts();
        await expect(p.shown()).toBeVisible();
        await expect(p.again()).toBeVisible();
        await expect(p.said(), 'a restored failure is not read out again').not.toContain("Couldn't answer");
    },
};

/** A failed reply is said in the conversation and read out. Try again, from the keyboard, sends the same question once, and the thread stays. */
export const FailedReplyTriedAgain = {
    ...failingChat(answersInTurn('First answer.', new Error('offline'), 'Leo and Ava.')),
    play: async ({ args }) => {
        const p = failedParts();
        await userEvent.type(p.field, 'Hello{Enter}');
        await p.answer('First answer.');
        await askAndFail(p);
        await expect(p.said(), 'and it is read out').toContain(FAILED);

        p.again().focus();
        await (inTestRunner() ? pressKey('Enter') : userEvent.keyboard('{Enter}'));
        await expect(focused(), 'the button has gone, so focus is on its question').toHaveTextContent(QUESTION);
        await expect(p.field).not.toHaveFocus();
        await expect(document.activeElement, 'named by its words, and no button').toHaveAccessibleName(`Your question: ${QUESTION}`);
        await expect(document.activeElement).toHaveRole('group');
        await expect(p.said(), 'and what is happening is read out').toContain('Asking again');
        await expect(p.shown(), 'no failure while it is asked again').toBeNull();
        await p.answer('Leo and Ava.');
        await expect(args.respond).toHaveBeenCalledTimes(3);
        await expect(args.respond.mock.calls[2], 'the same question, with the same thread before it').toEqual(args.respond.mock.calls[1]);
        await expect(p.asked(), 'the question is there once').toBe(1);
        await expect(p.asked('Hello'), 'the thread stayed').toBe(1);
        await expect(p.again(), 'and nothing is left to try').toBeNull();
        await expect(document.activeElement, 'focus still has a name once it is answered').toHaveAccessibleName(`Your question: ${QUESTION}`);
    },
};

/** A second failure is said and read out again. */
export const FailedReplyFailsAgain = {
    ...failingChat(answersInTurn(new Error('offline'))),
    play: async ({ args }) => {
        const p = failedParts();
        await askAndFail(p);
        const region = [...p.chat.querySelectorAll('[role="status"]')].at(-1);
        const first = region.firstElementChild;
        await userEvent.click(p.again());
        await waitFor(() => expect(p.shown()).toBeNull());
        await waitFor(() => expect(p.shown()).toBeVisible());
        await expect(region, 'read out again').toHaveTextContent(FAILED);
        await expect(region.firstElementChild, 'as new words').not.toBe(first);
        await expect(p.chat.querySelectorAll('.plus-ai-chat__failed'), 'one message, not two').toHaveLength(1);
        await expect(args.respond).toHaveBeenCalledTimes(2);
        await expect(p.asked()).toBe(1);
    },
};

/** A reply with nothing in it is a failed reply. */
export const EmptyReply = {
    ...failingChat(answersInTurn('  ', { text: '' }, undefined)),
    play: async () => {
        const p = failedParts();
        await askAndFail(p);
        for (let i = 0; i < 2; i += 1) {
            await userEvent.click(p.again());
            await waitFor(() => expect(p.shown()).toBeNull());
            await waitFor(() => expect(p.shown()).toBeVisible());
        }
        await expect(p.chat.querySelectorAll('.plus-ai-message [aria-label="Rate this answer"]'), 'no empty answer to rate').toHaveLength(0);
    },
};

/** A new question leaves the old one saying it wasn't answered. Only the newest can be tried again, so answers stay in order. */
export const FailedReplyThenAnotherQuestion = {
    ...failingChat(answersInTurn(new Error('offline'), 'Thursday at 4:00 PM.')),
    play: async () => {
        const p = failedParts();
        await askAndFail(p);
        await userEvent.type(p.field, 'When is the next session?{Enter}');
        await p.answer('Thursday at 4:00 PM.');
        await expect(p.shown(), 'still said under its question').toBeVisible();
        await expect(p.again()).toBeNull();
    },
};

/** Stop while it is asked again: the way to try again comes back. The failure moves with the chat. */
export const FailedReplyStoppedAndMoved = {
    ...failingChat(answersInTurn(new Error('offline'))),
    play: async ({ canvasElement }) => withTestViewport(1440, HEIGHT, async () => {
        const p = failedParts();
        await askAndFail(p);
        await userEvent.click(p.again());
        await userEvent.click(within(p.chat).getByRole('button', { name: 'Stop generating' }));
        await expect(p.again()).toBeVisible();
        await press(within(p.chat), 'Move to popup');
        await waitFor(() => expect(parts(canvasElement).popup()).not.toBeNull());
        await waitFor(() => expect(parts(canvasElement).panel()).toBeNull());
        await expect(failedParts().again(), 'the failure came along').toBeVisible();
    }),
};

/** A double click, a double tap and two quick presses of Enter or Space on Try again each ask once. */
export const TryAgainPressedTwice = {
    ...failingChat(answersInTurn(new Error('offline'))),
    play: async ({ args }) => {
        if (!inTestRunner()) return;
        const p = failedParts();
        await askAndFail(p);
        let asked = 1;
        for (const how of ['mouse', 'tap', 'key', 'space']) {
            await waitFor(() => expect(p.again()).not.toBeNull());
            await newPress();
            const button = p.again();
            const box = button.getBoundingClientRect();
            if (how === 'key' || how === 'space') button.focus();
            await pressTwice(how, 90, box.x + box.width / 2, box.y + box.height / 2);
            asked += 1;
            await waitFor(() => expect(p.again(), `after ${how}`).not.toBeNull());
            await expect(args.respond, `once for ${how}`).toHaveBeenCalledTimes(asked);
            await userEvent.clear(p.field);
        }
        await expect(p.asked()).toBe(1);
    },
};

/** Fails at once, as a refused connection does. */
const refused = async () => {
    await new Promise((resolve) => { setTimeout(resolve, 30); });
    throw new Error('refused');
};

const twiceNeverSends = (how) => ({
    ...failingChat(fn(refused)),
    play: async ({ args }) => {
        if (!inTestRunner()) return;
        const p = failedParts();
        await askAndFail(p);
        await userEvent.type(p.field, 'Half a thou');
        const button = p.again();
        button.focus();
        const box = button.getBoundingClientRect();
        await pressTwice(how, 150, box.x + box.width / 2, box.y + box.height / 2);
        await new Promise((resolve) => { setTimeout(resolve, 200); });
        await expect(p.field, 'the draft is as it was').toHaveValue('Half a thou');
        await expect(args.respond, 'asked again once').toHaveBeenCalledTimes(2);
        await expect(p.asked('Half a thou'), 'and the draft was not sent').toBe(0);

        // From its question, the button is one step away, and the message box the next.
        await expect(focused()).toHaveTextContent(QUESTION);
        await pressKey('Tab');
        await expect(p.again()).toHaveFocus();
        await pressKey('Tab');
        await expect(p.field).toHaveFocus();
    },
});

/** Two quick presses of Enter on Try again, when it fails at once between them, never send what is half written. */
export const DoubleEnterKeepsTheDraft = twiceNeverSends('key');
/** The same with Space. */
export const DoubleSpaceKeepsTheDraft = twiceNeverSends('space');

const RELOADED_KEY = 'plus-ai-chat-reloaded';
/** A page that can be loaded again: a new chat reads what the tab kept. */
const Reloading = ({ respond: respondWith }) => {
    const [load, setLoad] = React.useState(0);
    return (
        <>
            <Button text="Reload" onClick={() => setLoad(load + 1)} />
            <ChatPage key={load} defaultMode="panel" defaultOpen storageKey={RELOADED_KEY} height={DOCS_HEIGHT} respond={respondWith} />
        </>
    );
};

/** A reload before the reply came: the question says it wasn't answered, and can be asked again. */
export const ReloadedBeforeTheReply = {
    args: { respond: fn() },
    render: ({ respond: respondWith }) => <Reloading respond={respondWith} />,
    beforeEach: ({ args }) => {
        args.respond.mockReset().mockImplementationOnce(() => new Promise(() => {})).mockImplementation(async () => 'Leo and Ava.');
        const forget = () => [RELOADED_KEY, `${RELOADED_KEY}-messages`].forEach((key) => window.sessionStorage.removeItem(key));
        forget();
        return forget;
    },
    play: async ({ canvasElement }) => {
        await userEvent.type(failedParts().field, `${QUESTION}{Enter}`);
        await expect(failedParts().shown(), 'still being asked').toBeNull();
        await press(within(canvasElement), 'Reload');
        await waitFor(() => expect(failedParts().shown()).toBeVisible());
        await userEvent.click(failedParts().again());
        await failedParts().answer('Leo and Ava.');
        await expect(failedParts().asked()).toBe(1);

        // Stop leaves nothing to say, and so does a reload after it.
        await press(within(canvasElement), 'Reload');
        await waitFor(() => expect(failedParts().asked()).toBe(1));
        await expect(failedParts().shown()).toBeNull();
    },
};

/** Stop is the person's own choice, so it is no failure: nothing is said, and the box takes the next question. */
export const StoppedIsNoFailure = {
    ...failingChat(fn(() => new Promise((_, reject) => { setTimeout(() => reject(new Error('stopped')), 200); }))),
    play: async () => {
        const p = failedParts();
        await userEvent.type(p.field, `${QUESTION}{Enter}`);
        await userEvent.click(within(p.chat).getByRole('button', { name: 'Stop generating' }));
        await new Promise((resolve) => { setTimeout(resolve, 400); });
        await expect(p.shown()).toBeNull();
        await expect(p.said()).not.toContain("Couldn't answer");
        await expect(p.asked()).toBe(1);
    },
};

/** The reply fails while the chat is closed, or on its way to the Panel: the failure is there when the person is. */
export const FailsWhileClosedOrMoving = {
    args: { defaultOpen: true, storageKey: null, respond: answersInTurn(new Error('offline')) },
    play: async ({ canvasElement, args }) => withTestViewport(1440, HEIGHT, async () => {
        const at = parts(canvasElement);
        await waitFor(() => expect(at.popup()).not.toBeNull());
        await userEvent.type(failedParts().field, `${QUESTION}{Enter}`);
        await press(within(at.popup()), 'Close chat');
        await waitFor(() => expect(at.popup()).toBeNull());
        await new Promise((resolve) => { setTimeout(resolve, 400); });
        await userEvent.click(at.fab());
        await waitFor(() => expect(failedParts().again(), 'there when it opens').toBeVisible());

        await userEvent.click(failedParts().again());
        await press(within(at.popup()), 'Move to Panel');
        await waitFor(() => expect(at.popup()).toBeNull());
        await waitFor(() => expect(failedParts().again()).toBeVisible());
        await expect(failedParts().said(), 'and it is read out where the chat is now').toContain(FAILED);
        await expect(document.querySelectorAll('.plus-ai-chat__failed'), 'one message').toHaveLength(1);
        await expect(args.respond).toHaveBeenCalledTimes(2);
    }),
};

/** The picked skill moves with the chat, is sent with the question and with Try again, and is gone after that. */
export const SkillFollowsTheMode = {
    args: {
        defaultOpen: true,
        storageKey: null,
        respond: answersInTurn(new Error('offline'), 'Here is a plan.'),
        // An example only: PLUS ships no AI skill until a surface needs one.
        skills: [{ value: 'plan', label: 'Plan a session' }],
    },
    play: async ({ canvasElement, args }) => withTestViewport(1440, HEIGHT, async () => {
        const at = parts(canvasElement);
        await waitFor(() => expect(at.popup()).not.toBeNull());
        const picked = () => within(document.querySelector('.plus-ai-chat')).queryByRole('button', { name: 'Remove skill Plan a session' });
        await userEvent.click(within(at.popup()).getByRole('button', { name: 'Skills' }));
        await userEvent.click(await at.body.findByRole('option', { name: 'Plan a session' }));
        await userEvent.type(failedParts().field, 'for Maya');
        for (const move of ['Move to Panel', 'Full screen', 'Exit full screen', 'Move to popup']) {
            await press(within(document.querySelector('.plus-ai-chat')), move);
            await waitFor(() => expect(document.querySelectorAll('.plus-ai-chat')).toHaveLength(1));
            await waitFor(() => expect(picked(), `after ${move}`).toBeVisible());
            await expect(failedParts().field).toHaveValue('for Maya');
        }
        await userEvent.click(within(at.popup()).getByRole('button', { name: 'Send' }));
        await waitFor(() => expect(failedParts().again()).toBeVisible());
        await expect(picked(), 'the next question starts without it').toBeNull();
        await userEvent.click(failedParts().again());
        await failedParts().answer('Here is a plan.');
        await expect(args.respond.mock.calls.map(([text, , extra]) => [text, extra.skill])).toEqual([['for Maya', 'plan'], ['for Maya', 'plan']]);
    }),
};

/** A tab that remembered the Panel opens in it: the mode survives a reload. */
export const RemembersThePanel = {
    beforeEach: () => {
        window.sessionStorage.setItem(AI_CHAT_STORAGE_KEY, JSON.stringify({ mode: 'panel', open: true }));
    },
    play: async ({ canvasElement }) => withTestViewport(1440, HEIGHT, async () => {
        const p = parts(canvasElement);
        await waitFor(() => expect(p.landmark(), 'opens in the remembered Panel').not.toBeNull());
        await expect(p.fab(), 'the button stays hidden').toBeNull();
        await press(within(p.panel()), 'Close chat');
        await waitFor(() => expect(p.panel()).toBeNull());
        await expect(p.fab(), 'closed, the button returns').not.toBeNull();
        await userEvent.click(p.fab());
        await waitFor(() => expect(p.landmark(), 'the button reopens in the remembered mode').not.toBeNull());
        await expect(p.popup(), 'not as a popup').toBeNull();
    }),
};

/** A remembered full screen mode comes back closed; the button opens it. */
export const RemembersFullscreenClosed = {
    beforeEach: () => {
        window.sessionStorage.setItem(AI_CHAT_STORAGE_KEY, JSON.stringify({ mode: 'fullscreen', open: true }));
    },
    play: async ({ canvasElement }) => withTestViewport(1440, HEIGHT, async () => {
        const p = parts(canvasElement);
        await expect(p.fullscreen(), 'full screen is never remembered open').toBeNull();
        await userEvent.click(p.fab());
        await waitFor(() => expect(p.fullscreen(), 'the button opens it in the remembered mode').not.toBeNull());
    }),
};

/** Under 768 the popup is shown full screen, and needs no full screen control. */
export const PopupIsFullScreenUnder768 = {
    play: async ({ canvasElement }) => withTestViewport(767, HEIGHT, async () => {
        const p = parts(canvasElement);
        await userEvent.click(p.fab());
        await waitFor(() => expect(p.fullscreen(), 'the popup is full screen').not.toBeNull());
        await expect(p.popup()).toBeNull();
        const win = p.fullscreen().getBoundingClientRect();
        await expect(win.width).toBeCloseTo(window.innerWidth, 0);
        await expect(win.height).toBeCloseTo(window.innerHeight, 0);
        await expect(within(p.fullscreen()).queryByRole('button', { name: /full screen/i })).toBeNull();
        await press(within(p.fullscreen()), 'Close chat');
        await waitFor(() => expect(p.fullscreen(), 'Close closes it').toBeNull());
    }),
};

/** At 768 and up the popup stays a popup. */
export const PopupStaysAPopupAt768 = {
    play: async ({ canvasElement }) => withTestViewport(768, HEIGHT, async () => {
        const p = parts(canvasElement);
        await userEvent.click(p.fab());
        await waitFor(() => expect(p.popup()).not.toBeNull());
        await expect(p.fullscreen()).toBeNull();
    }),
};

/** The popup carries every header control. */
export const HeaderControls = {
    args: { defaultOpen: true },
    play: async ({ canvasElement }) => withTestViewport(1440, HEIGHT, async () => {
        const p = parts(canvasElement);
        await waitFor(() => expect(p.popup()).not.toBeNull());
        const names = within(p.popup()).getAllByRole('button').map((b) => b.getAttribute('aria-label'))
            .filter((n) => ['Clear chat', 'Move to Panel', 'Full screen', 'More actions', 'Close chat'].includes(n));
        await expect(names).toEqual(['Clear chat', 'Move to Panel', 'Full screen', 'More actions', 'Close chat']);
    }),
};

/** A Modal raised from the Page leaves the open popup where it is, and a press inside the Modal does not close it. */
export const ModalLeavesThePopupOpen = {
    args: { withModal: true, defaultOpen: true },
    play: async ({ canvasElement }) => withTestViewport(1440, HEIGHT, async () => {
        const p = parts(canvasElement);
        await waitFor(() => expect(p.popup()).not.toBeNull());
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Page settings' }));
        const dialog = await within(document.body).findByRole('dialog', { name: 'Page settings' });
        await expect(p.popup(), 'the popup stays under the Modal').not.toBeNull();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
        await waitFor(() => expect(within(document.body).queryByRole('dialog', { name: 'Page settings' })).toBeNull());
        await expect(p.popup(), 'still open after the Modal').not.toBeNull();
    }),
};

/** The popup without the button takes focus in its prompt input on open and when full screen ends, and Escape closes it. */
export const FloatingChatKeyboard = {
    args: { launcher: false, defaultOpen: true, storageKey: null },
    play: async ({ canvasElement }) => withTestViewport(1440, HEIGHT, async () => {
        const popup = await within(canvasElement).findByRole('dialog', { name: 'AI chat' });
        const input = within(popup).getByRole('textbox', { name: 'Message to AI chat' });
        await waitFor(() => expect(input).toHaveFocus());
        await userEvent.click(within(popup).getByRole('button', { name: 'Full screen' }));
        await waitFor(() => expect(document.querySelector('.plus-ai-chat__fullscreen textarea')).toHaveFocus());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvasElement.querySelector('.plus-ai-chat__floating textarea'), 'focus is in the prompt input again').toHaveFocus());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(within(canvasElement).queryByRole('dialog', { name: 'AI chat' })).toBeNull());
    }),
};

/**
 * The trust marks: every answer carries the AI icon (once, from AiMessage),
 * and the fallibility line sits once under the prompt input, not per message.
 */
export const TrustMarks = {
    parameters: { docs: { height: DOCS_HEIGHT } },
    play: async ({ canvasElement }) => withTestViewport(1440, HEIGHT, async () => {
        const p = parts(canvasElement);
        await userEvent.click(p.fab());
        await waitFor(() => expect(p.popup()).not.toBeNull());
        const popup = within(p.popup());
        const line = popup.getByText('AI can make mistakes. Check important info.');
        const input = popup.getByRole('textbox', { name: 'Message to AI chat' });
        await expect(
            input.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING,
            'the line sits under the prompt input',
        ).toBeTruthy();
        await userEvent.type(input, 'Hello there{Enter}');
        await waitFor(() => expect(logIn(p.popup()).getByText(/You asked: "Hello there"/)).toBeInTheDocument());
        const reply = logIn(p.popup()).getByText(/You asked: "Hello there"/).closest('.plus-ai-chat__message');
        await expect(within(reply).getAllByRole('img', { name: 'AI' }), 'one AI icon per answer').toHaveLength(1);
        await expect(popup.getAllByText('AI can make mistakes. Check important info.'), 'said once').toHaveLength(1);
        const rating = within(reply).getByRole('group', { name: 'Rate this answer' });
        await userEvent.click(within(rating).getByRole('button', { name: 'Good answer' }));
        // The chosen thumb reports aria-pressed true.
        const chosen = within(rating).getByRole('button', { name: 'Good answer' });
        await expect(chosen).toHaveAttribute('aria-pressed', 'true');
        await expect(within(reply).getByRole('status')).toHaveTextContent('Thanks. Marked as a good answer.');
    }),
};

const SOURCES = [
    { title: 'Session notes, Oct 24', href: '#session-1024', type: 'Session' },
    { title: 'Ava Thompson', href: '#student-ava', type: 'Student' },
    { title: 'Attendance report', href: '#report-attendance', type: 'Report' },
    { title: 'Grade 7 · Math', href: '#class-g7', type: 'Class' },
];

/** A reply that drew on records lists them under the message. */
export const RepliesWithSources = {
    args: { respond: async (text) => ({ text: `About "${text}": Ava attended 12 of 14 sessions.`, sources: SOURCES }) },
    parameters: { docs: { height: DOCS_HEIGHT } },
    play: async ({ canvasElement }) => withTestViewport(1440, HEIGHT, async () => {
        const p = parts(canvasElement);
        await userEvent.click(p.fab());
        await waitFor(() => expect(p.popup()).not.toBeNull());
        const popup = within(p.popup());
        await userEvent.type(popup.getByRole('textbox', { name: 'Message to AI chat' }), 'Ava{Enter}');
        await userEvent.click(await popup.findByRole('button', { name: 'Sources (4)' }));
        const list = popup.getByRole('list', { name: 'Sources' });
        await expect(within(list).getAllByRole('link')).toHaveLength(4);
    }),
};

/* ------------------------------------------- the Storybook docs' agent */

const DOCS_ENTRIES = buildDocsEntries({
    entries: {
        'components-buttons-button--docs': { id: 'components-buttons-button--docs', title: 'Forms and inputs/Button', type: 'docs' },
        'modal--docs': { id: 'modal--docs', title: 'Overlays/Modal', type: 'docs' },
    },
}, ['Button', 'Modal']);

/** The docs-agent function, faked: an answer, or the status a failure answers with. */
const fakeAgent = (status = 200) => async (url, init) => ({
    ok: status < 400,
    status,
    json: async () => (status < 400 ? { text: `[Button](page:Forms and inputs/Button) is in the context. (${JSON.parse(init.body).question})` } : {}),
});

const docsHrefFor = (id) => `/?path=/docs/${id}`;
const DOCS_STORAGE_KEY = `${AI_CHAT_STORAGE_KEY}-storybook`;
const DOCS_PANEL_KEY = 'plus-frame-panel-storybook';

/**
 * The docs' floating button with the AI chat it opens, answered by the
 * docs-agent function (faked here), with the search's pages as the answer's sources.
 * Open from the button, ask, follow the link, clear, move to the Panel and
 * back, close.
 */
export const DocsAgent = {
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen' },
    beforeEach: () => {
        window.sessionStorage.removeItem(DOCS_STORAGE_KEY);
        window.sessionStorage.removeItem(`${DOCS_STORAGE_KEY}-messages`);
        window.sessionStorage.removeItem(DOCS_PANEL_KEY);
    },
    render: () => <DocsAiAgent loadEntries={async () => DOCS_ENTRIES} hrefFor={docsHrefFor} fetchFn={fakeAgent()} />,
    play: async () => withTestViewport(1440, HEIGHT, async () => {
        const body = within(document.body);
        const root = () => document.querySelector('.plus-docs-ai');
        const popup = () => root().querySelector('.plus-ai-chat__floating');
        const panel = () => root().querySelector('.plus-frame__panel');

        await waitFor(() => expect(root()).not.toBeNull());
        // The layer covers the whole window over the docs, so every box in it
        // other than the button and the chat must paint nothing.
        const painted = [root(), ...root().querySelectorAll('.plus-frame, .plus-frame__row, .plus-frame__surface, .plus-frame__content')]
            .filter((el) => getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)')
            .map((el) => el.className);
        await expect(painted, 'the docs show through the AI chat layer').toEqual([]);
        await userEvent.click(await within(root()).findByRole('button', { name: 'Prototype links' }));
        await userEvent.click(await body.findByRole('menuitem', { name: 'AI chat' }));
        await waitFor(() => expect(popup(), 'the AI chat action opens the popup').not.toBeNull());

        const input = within(popup()).getByRole('textbox', { name: 'Message to AI chat' });
        await expect(input, 'focus lands in the input').toHaveFocus();
        await userEvent.type(input, 'Where is Button?{Enter}');
        await logIn(popup()).findByText(/is in the context/);
        const link = within(popup()).getByRole('link', { name: 'Button' });
        await expect(link, 'the answer links the page it names, inline').toHaveAttribute('href', '/?path=/docs/components-buttons-button--docs');
        await expect(within(popup()).getByRole('button', { name: /^Sources \(/ }), 'its sources start folded').toHaveAttribute('aria-expanded', 'false');

        const names = within(popup()).getAllByRole('button').map((b) => b.getAttribute('aria-label'));
        await expect(names, 'the app chat\'s header controls').toEqual(expect.arrayContaining(['Clear chat', 'Move to Panel', 'Full screen', 'More actions', 'Close chat']));

        await press(within(popup()), 'Clear chat');
        await waitFor(() => expect(within(popup()).queryByRole('link', { name: 'Button' })).toBeNull());

        await press(within(popup()), 'Move to Panel');
        await waitFor(() => expect(panel(), 'the Panel opens').not.toBeNull());
        await expect(Math.round(panel().getBoundingClientRect().right), 'at the right edge').toBe(window.innerWidth);
        // The popup plays its closing animation before it leaves the page.
        await waitFor(() => expect(popup(), 'the popup is gone').toBeNull());
        await expect(JSON.parse(window.sessionStorage.getItem(DOCS_STORAGE_KEY))).toEqual({ mode: 'panel', open: true });

        await press(within(panel()), 'Move to popup');
        await waitFor(() => expect(popup(), 'back in the popup').not.toBeNull());

        await press(within(popup()), 'Close chat');
        await waitFor(() => expect(popup(), 'Close closes it').toBeNull());
    }),
};

/** A 429 from the function (Vertex quota or the rate limit): the chat searches the docs and says so. */
export const DocsAgentFallback = {
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen' },
    beforeEach: () => {
        window.sessionStorage.removeItem(DOCS_STORAGE_KEY);
        window.sessionStorage.removeItem(`${DOCS_STORAGE_KEY}-messages`);
        window.sessionStorage.removeItem(DOCS_PANEL_KEY);
    },
    render: () => <DocsAiAgent loadEntries={async () => DOCS_ENTRIES} hrefFor={docsHrefFor} fetchFn={fakeAgent(429)} />,
    play: async () => withTestViewport(1440, HEIGHT, async () => {
        const body = within(document.body);
        const root = () => document.querySelector('.plus-docs-ai');
        const popup = () => root().querySelector('.plus-ai-chat__floating');
        await userEvent.click(await within(root()).findByRole('button', { name: 'Prototype links' }));
        await userEvent.click(await body.findByRole('menuitem', { name: 'AI chat' }));
        await waitFor(() => expect(popup()).not.toBeNull());
        await userEvent.type(within(popup()).getByRole('textbox', { name: 'Message to AI chat' }), 'Where is Button?{Enter}');
        await logIn(popup()).findByText(/unavailable right now, so this is a search/);
        await expect(await within(popup()).findByRole('link', { name: 'Button' })).toHaveAttribute('href', '/?path=/docs/components-buttons-button--docs');
    }),
};
