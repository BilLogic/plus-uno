import React, {
    createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState,
} from 'react';
import { isFocusNowhere } from '@/lib/personBusy';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';
import { Dialog, DialogContent } from '@ui-sdk/react/dialog';
import {
    ScrollArea, ScrollAreaContent, ScrollAreaScrollToEnd, ScrollAreaViewport, createScrollAreaController,
} from '@ui-sdk/react/scroll-area';
import { useAgentLayer } from '@/lib/agentLayer';
import { DOUBLE_PRESS_MS, isByKey } from '@/lib/onePress';
import { getOverlayPortalRoot, useHeldOpen, useOpenSurface, useSurfaceLayer } from '@/lib/overlay';
import { pressKeepsFocus } from '@/lib/pressKeepsFocus';
import {
    AiIcon,
    AiMessage,
    Button,
    ButtonItem,
    DropdownMenu,
    IconButton,
    Popup,
    PromptInput,
    PromptStarters,
    VisuallyHidden,
} from '@/components';
// The container modules, not the barrel (docs/engineering/coding.md § Imports): this file loads while the components barrel does, and
// the barrel would pull every container (and the components they read at load) in ahead of the components.
import Frame from '../../containers/Frame';
import {
    PanelBody,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    PanelHostContext,
} from '../../containers/Panel';
import {
    AI_CHAT_FULLSCREEN_BELOW,
    AI_CHAT_MODES,
    AI_CHAT_STORAGE_KEY,
    aiChatReducer,
    initialAiChatState,
    isFabHidden,
    readAiChatMemory,
    readAiChatMessages,
    writeAiChatMemory,
    writeAiChatMessages,
} from './aiChatState';
import './AiChat.scss';
import Tag from '../../tags/Tag';
import SkillIcon from '../PromptInput/SkillIcon';
import { plainText } from '../AiMessage/aiMarkdown';

// How long a finished answer stays in the status region, in ms: long enough for a screen reader to pick it up.
const SAID_FOR = 5000;

const NARROW_QUERY = `(max-width: ${AI_CHAT_FULLSCREEN_BELOW - 0.02}px)`;

/** Whether the window is under 768, where a popup is shown full screen. */
const useNarrow = () => {
    const [narrow, setNarrow] = useState(() => (
        typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        && window.matchMedia(NARROW_QUERY).matches
    ));
    useEffect(() => {
        if (typeof window.matchMedia !== 'function') return undefined;
        const query = window.matchMedia(NARROW_QUERY);
        const update = () => setNarrow(query.matches);
        update();
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);
    return narrow;
};

/** The one fallibility line, under the prompt input. */
export const AI_CHAT_DISCLAIMER = 'AI can make mistakes. Check important info.';

/** What stands where the reply would be when none came. */
const AI_CHAT_FAILED = "Couldn't answer. Your question is still here.";

const AiChatContext = createContext(null);

/** The chat's state and actions, for anything inside an `AiChat`. Null outside one. */
export const useAiChat = () => useContext(AiChatContext);

const textOf = (m) => (m.sources?.length ? `${m.text}\n${m.sources.map((s) => `${s.title}: ${s.href}`).join('\n')}` : m.text);

const transcriptOf = (messages) => messages
    .map((m) => `${m.role === 'user' ? 'You' : 'AI'}: ${textOf(m)}`)
    .join('\n\n');

/** What an agent hears when it may not move the chat. */
const WAITS_ON_PAGE = 'Something on the page waits for the person.';

/** Marks a control that moves the chat, which only the person may press while something on the page waits for them. */
const personOnly = (pageNotice) => (pageNotice ? { 'data-agent-hidden': '' } : {});

/**
 * The button to what waits on the page the chat is over. It closes the chat and
 * goes there. Only the person can: an agent neither reads nor presses it.
 */
const PageNotice = () => {
    const { pageNotice: { text, announcement, onClick }, dispatch } = useAiChat();
    const box = useRef(null);
    const first = useRef(announcement);
    // Said each time it comes, so each time chat opens with changes waiting, but not as its count changes.
    useEffect(() => announce(first.current), []);
    // When it goes from under the person, focus goes back to the prompt.
    useLayoutEffect(() => {
        const node = box.current;
        return () => { if (node.contains(document.activeElement)) node.closest('.plus-ai-chat')?.querySelector('textarea')?.focus(); };
    }, []);
    return (
        <div ref={box} className="plus-ai-chat__page-notice" data-agent-hidden="">
            <Button text={text} onClick={() => { dispatch({ type: 'close' }); onClick(); }} />
        </div>
    );
};

/** Moves focus to the prompt input without scrolling the conversation back down. */
const focusPrompt = (from) => from.closest('.plus-ai-chat')?.querySelector('textarea')?.focus({ preventScroll: true });

/**
 * The way back to the newest message, over the conversation while the person is
 * scrolled up from it. ui-sdk shows it, scrolls and makes it inert again. When
 * it goes while it has focus, pressed or scrolled past, focus moves to the
 * prompt input. A press made from the keyboard records its time so a second
 * Enter right after it does not send the draft. A mouse or a finger leaves
 * focus where it is, so no on-screen keyboard opens.
 */
const ToNewest = ({ onKeyPress }) => (
    <ScrollAreaScrollToEnd
        render={<IconButton icon="arrow-down" label="Go to newest message" shape="circle" className="plus-ai-chat__to-end" />}
        onMouseDown={pressKeepsFocus}
        onClick={(event) => {
            const { currentTarget, timeStamp } = event;
            if (isByKey(event)) onKeyPress(timeStamp);
            if (document.activeElement === currentTarget) focusPrompt(currentTarget);
        }}
        onBlur={({ currentTarget }) => { if (currentTarget.inert) focusPrompt(currentTarget); }}
    />
);

ToNewest.propTypes = { onKeyPress: PropTypes.func.isRequired };

/**
 * In place of a reply that failed: what happened, and Try again on the newest
 * one. A press takes the button away, so focus on it goes to the question it
 * asks again: a second Enter does nothing there, and in the prompt input it
 * would send the draft. The next Tab reaches Try again, or the reply.
 */
const FailedReply = ({ onRetry }) => (
    <div className="plus-ai-chat__failed">
        <AiMessage className="plus-ai-chat__text" text={AI_CHAT_FAILED} />
        {onRetry ? (
            <Button
                text="Try again"
                onMouseDown={pressKeepsFocus}
                onClick={({ currentTarget }) => {
                    if (document.activeElement === currentTarget) currentTarget.closest('.plus-ai-chat__failed').previousElementSibling.focus({ preventScroll: true });
                    onRetry();
                }}
            />
        ) : null}
    </div>
);

/** For the question that takes focus from Try again: a screen reader names it by its words, and as no control. */
const askedAgain = ({ text, skill }, skills) => ({
    tabIndex: -1,
    role: 'group',
    'aria-label': `Your question: ${text || skills?.find((item) => item.value === skill)?.label || ''}`,
});

FailedReply.propTypes = { onRetry: PropTypes.func };

/**
 * One chat surface for every mode: the Panel parts (header, body, footer)
 * holding the conversation and a prompt input. `presentation` only changes
 * which controls the header carries.
 */
const ChatSurface = ({ presentation }) => {
    const chat = useAiChat();
    const {
        title, placeholder, emptyText, messages, loading, draft, setDraft, skill, setSkill, starters, skills, mentions, dispatch, clear, send, retry, stop, narrow, linkTarget, resolveHref, rate, pageNotice, refuseAgentMove,
    } = chat;
    const [scroller] = useState(() => createScrollAreaController());
    const last = messages[messages.length - 1] ?? null;
    // A question whose reply failed is news again each time it fails.
    const newsId = last ? `${last.id}:${last.failed ?? 0}` : null;
    const seenId = useRef(newsId);
    const arrowPressedAt = useRef(-Infinity);
    const [said, setSaid] = useState(null);

    // Holding Enter, or a second Enter right after activating Go to newest message from the keyboard, does not send the draft.
    const ignoreArrowEnter = (event) => {
        if (event.key !== 'Enter' || event.shiftKey) return;
        if (event.repeat || event.timeStamp - arrowPressedAt.current < DOUBLE_PRESS_MS) event.preventDefault();
    };

    // A message that arrives after mount: the reader's own goes into view; an answer is announced once.
    // A restored conversation and a change of mode are present at mount, so they say nothing.
    useEffect(() => {
        if (newsId === seenId.current) return;
        seenId.current = newsId;
        if (!last) {
            setSaid(null);
        } else if (last.failed) {
            setSaid({ id: newsId, words: AI_CHAT_FAILED });
        } else if (last.role === 'user') {
            scroller.scrollToEnd({ behavior: 'instant' });
        } else {
            setSaid({ id: newsId, words: `AI: ${plainText(last.text)}` });
        }
    }, [last, newsId, scroller]);

    // Emptied once it has been read out, so someone browsing the chat does not meet the answer twice.
    useEffect(() => {
        if (!said) return undefined;
        const timer = setTimeout(() => setSaid(null), SAID_FOR);
        return () => clearTimeout(timer);
    }, [said]);

    const agentMessages = useMemo(
        () => messages.map((m) => ({ role: m.role, text: m.text, rating: m.feedback ?? null, ...(m.failed ? { failed: true } : {}) })),
        [messages],
    );

    const copy = () => {
        window.navigator?.clipboard?.writeText(transcriptOf(messages));
    };

    const inPanel = presentation === 'panel';
    const actions = (
        <>
            <IconButton icon="eraser" label="Clear chat" spacing="compact" appearance="subtle" disabled={messages.length === 0} onClick={clear} data-agent-confirm={`Clears ${messages.length === 1 ? 'the only message' : `all ${messages.length} messages`}\nYou can’t undo this`} />
            <IconButton
                icon={inPanel ? 'window-restore' : 'table-columns'}
                label={inPanel ? 'Move to popup' : 'Move to Panel'}
                spacing="compact"
                appearance="subtle"
                onClick={() => dispatch({ type: 'switchMode' })}
                {...personOnly(pageNotice)}
            />
            {narrow ? null : (
                <IconButton
                    icon={presentation === 'fullscreen' ? 'compress' : 'expand'}
                    label={presentation === 'fullscreen' ? 'Exit full screen' : 'Full screen'}
                    spacing="compact"
                    appearance="subtle"
                    onClick={() => dispatch({ type: 'toggleFullscreen' })}
                    {...personOnly(pageNotice)}
                />
            )}
            <DropdownMenu
                placement="bottom-end"
                trigger={<IconButton icon="ellipsis" label="More actions" spacing="compact" appearance="subtle" />}
            >
                <ButtonItem disabled={messages.length === 0} onClick={copy}>Copy conversation</ButtonItem>
            </DropdownMenu>
            <IconButton icon="xmark" label="Close chat" spacing="compact" appearance="subtle" onClick={() => dispatch({ type: 'close' })} {...personOnly(pageNotice)} />
        </>
    );

    const surface = useAgentLayer(
        {
            name: 'ai-chat',
            state: { label: title, mode: presentation, loading, messages: agentMessages },
            actions: {
                setMode: (mode) => {
                    refuseAgentMove();
                    if (AI_CHAT_MODES.includes(mode)) dispatch({ type: 'setMode', mode });
                },
            },
        },
        <PanelContainer className={`plus-ai-chat plus-ai-chat--${presentation}`} data-ai-chat-presentation={presentation} data-agent-keeps-open={pageNotice ? WAITS_ON_PAGE : undefined}>
            <PanelHeader titleIcon={<AiIcon name="ask" className="plus-ai-chat__title-icon" />} title={title} actions={actions} />
            <PanelBody className="plus-ai-chat__body">
                <ScrollArea stickToEnd controller={scroller} className="plus-ai-chat__scroll">
                    <ScrollAreaViewport className="plus-ai-chat__messages" role="log" aria-label="Conversation" aria-live="off">
                        <ScrollAreaContent className="plus-ai-chat__list">
                            {messages.length === 0 ? (
                                <div className="plus-ai-chat__empty">
                                    <p className="plus-ai-chat__empty-text">{emptyText}</p>
                                    {starters?.length ? (
                                        <PromptStarters label="Suggested prompts" starters={starters} onSelect={(s) => setDraft(s.text ?? s.label)} />
                                    ) : null}
                                </div>
                            ) : messages.map((m) => (
                                <React.Fragment key={m.id}>
                                    <div className={`plus-ai-chat__message plus-ai-chat__message--${m.role}`} {...(m.failed || m.retried ? askedAgain(m, skills) : {})}>
                                        {m.role === 'ai'
                                            ? (
                                                <AiMessage
                                                    className="plus-ai-chat__text"
                                                    text={m.text}
                                                    sources={m.sources}
                                                    linkTarget={linkTarget}
                                                    resolveHref={resolveHref}
                                                    feedback={m.feedback ?? null}
                                                    onFeedback={(feedback) => rate(m, feedback)}
                                                />
                                            )
                                            : (
                                                <>
                                                    {/* The picked skill, read-only, above what was typed. */}
                                                    {m.skill ? <SentSkill skill={skills?.find((item) => item.value === m.skill)} /> : null}
                                                    {m.text ? <p className="plus-ai-chat__text">{m.text}</p> : null}
                                                </>
                                            )}
                                    </div>
                                    {m.failed && !(loading && m === last) ? <FailedReply onRetry={m === last ? () => { setSaid({ id: `${newsId}:again`, words: 'Asking again' }); retry(m); } : undefined} /> : null}
                                </React.Fragment>
                            ))}
                            {loading ? (
                                <div className="plus-ai-chat__message plus-ai-chat__message--ai">
                                    <AiMessage className="plus-ai-chat__text" status="thinking" />
                                </div>
                            ) : null}
                            {/* Last, so it stays under the newest message. */}
                            {!inPanel && pageNotice ? <PageNotice /> : null}
                        </ScrollAreaContent>
                    </ScrollAreaViewport>
                    <ToNewest onKeyPress={(at) => { arrowPressedAt.current = at; }} />
                </ScrollArea>
            </PanelBody>
            <PanelFooter className="plus-ai-chat__footer">
                <div className="plus-ai-chat__compose">
                    <PromptInput
                        label={`Message to ${title}`}
                        placeholder={placeholder}
                        value={draft}
                        onValueChange={(text) => setDraft(text)}
                        skills={skills}
                        skill={skill}
                        onSkillChange={setSkill}
                        mentions={mentions}
                        onSubmit={(text, extra) => { setDraft(''); setSkill(null); send(text, extra?.skill); }}
                        isLoading={loading}
                        onStop={stop}
                        onKeyDown={ignoreArrowEnter}
                        // In the Panel the prompt takes focus when the Panel opens.
                        data-autofocus={inPanel ? '' : undefined}
                    />
                </div>
                {/* Fallibility, said once under the input, never per message. */}
                <p className="plus-ai-chat__disclaimer">{AI_CHAT_DISCLAIMER}</p>
            </PanelFooter>
            {/* Always mounted and empty at first, so only an answer that arrives is read out. Inside the surface: full screen makes the rest of the page inert. ui-sdk's announcer keeps one message at a time, so an answer said there could replace one, or be replaced. */}
            <VisuallyHidden role="status">
                {said ? <span key={said.id}>{said.words}</span> : null}
            </VisuallyHidden>
        </PanelContainer>,
    );

    // The Panel area already hosts its content; a popup and full screen host their own, so the surface fills them.
    return inPanel ? surface : <PanelHostContext.Provider value>{surface}</PanelHostContext.Provider>;
};

ChatSurface.propTypes = { presentation: PropTypes.oneOf(['popup', 'panel', 'fullscreen']).isRequired };

/**
 * A ui-sdk Dialog named by the chat's title that takes focus in its textarea and
 * hands it back on close. The floating chat sits in flow and the page stays
 * usable; full screen is modal, in the portal root.
 */
const ChatLayer = ({ open: asksToOpen, onClose, presentation }) => {
    const { title, refuseAgentMove } = useAiChat();
    const fullscreen = presentation === 'fullscreen';
    const [node, setNode] = useState(null);
    const [open] = useHeldOpen(asksToOpen, { surface: node, inline: !fullscreen });
    // Escape inside is nobody else's; a let-go press still reaches the chat.
    useSurfaceLayer({ open, surface: node, onEscape: onClose });
    useOpenSurface(open, node, true);
    return (
        <Dialog open={open} onOpenChange={(next, details) => { if (details?.source === 'agent') refuseAgentMove(); if (!next) onClose(); }} modal={fullscreen} container={fullscreen ? getOverlayPortalRoot() : undefined}>
            <DialogContent
                inline={!fullscreen}
                ref={setNode}
                className={fullscreen ? 'plus-ai-chat__fullscreen' : 'plus-ai-chat__floating'}
                aria-label={title}
                initialFocus="textarea"
                // Back from full screen, the popup's prompt input has focus, not its first button.
                finalFocus={fullscreen ? () => document.querySelector('.plus-ai-chat--popup textarea') : undefined}
            >
                <ChatSurface presentation={presentation} />
            </DialogContent>
        </Dialog>
    );
};

ChatLayer.propTypes = {
    open: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    presentation: PropTypes.oneOf(['popup', 'fullscreen']).isRequired,
};

/** The one entry point: a floating action button at the bottom right of the Page, with the popup anchored to it. */
const Launcher = () => {
    const { state, dispatch, title, narrow, launcher, pageNotice, refuseAgentMove } = useAiChat();
    const fabHidden = isFabHidden(state);
    // Under 768 a popup is shown full screen, the same layer as full screen mode.
    const fullscreenShown = state.open && (state.mode === 'fullscreen' || (state.mode === 'popup' && narrow));
    const popupShown = state.open && state.mode === 'popup' && !narrow;
    // On its button the popup covers the page as the layers below do.
    useOpenSurface(launcher && popupShown, null, true);

    // Closing takes the chat from under the person, and the button comes back once the chat has left: it takes focus then.
    const wasOpen = useRef(state.open);
    useEffect(() => {
        const closed = wasOpen.current && !state.open;
        wasOpen.current = state.open;
        if (!closed) return undefined;
        const inChat = () => Boolean(document.activeElement?.closest('.plus-ai-chat'));
        // Focus somewhere else on the page is the person's own.
        if (!inChat() && !isFocusNowhere()) return undefined;
        let frame = 0;
        const until = performance.now() + 1000;
        const look = () => {
            const button = document.querySelector('.plus-ai-chat__fab');
            if (button && isFocusNowhere()) button.focus({ preventScroll: true });
            else if (performance.now() < until && (isFocusNowhere() || inChat())) frame = requestAnimationFrame(look);
        };
        frame = requestAnimationFrame(look);
        return () => cancelAnimationFrame(frame);
    }, [state.open]);

    const handleFullscreenChange = (next) => {
        if (next) return;
        // Under 768 the popup is full screen again, so there is no mode to go back to: leave chat.
        dispatch({ type: state.mode === 'fullscreen' && !narrow ? 'toggleFullscreen' : 'close' });
    };

    // The popup on the button does not take focus by itself, so coming back from full screen it is given to the prompt input.
    const wasFullscreen = useRef(false);
    useEffect(() => {
        const back = wasFullscreen.current && popupShown;
        wasFullscreen.current = fullscreenShown;
        if (!back) return undefined;
        const frame = requestAnimationFrame(() => document.querySelector('.plus-ai-chat--popup textarea')?.focus({ preventScroll: true }));
        return () => cancelAnimationFrame(frame);
    }, [fullscreenShown, popupShown]);

    return (
        <>
            {!launcher ? <ChatLayer open={popupShown} onClose={() => dispatch({ type: 'close' })} presentation="popup" /> : null}
            {!launcher || fabHidden || fullscreenShown ? null : (
                <Popup
                    triggerType="manual"
                    placement="top-end"
                    className="plus-ai-chat__popup"
                    label={title}
                    open={popupShown}
                    onOpenChange={(next, details) => {
                        if (details?.source === 'agent') refuseAgentMove();
                        dispatch({ type: next ? 'open' : 'close' });
                    }}
                    offset={[12]}
                    trigger={(
                        <IconButton
                            icon={<AiIcon name="ask" size={16} />}
                            label={title}
                            appearance="primary"
                            shape="circle"
                            className="plus-ai-chat__fab"
                            {...personOnly(pageNotice)}
                        />
                    )}
                >
                    <ChatSurface presentation="popup" />
                </Popup>
            )}
            <ChatLayer open={fullscreenShown} onClose={() => handleFullscreenChange(false)} presentation="fullscreen" />
        </>
    );
};

/** The skill a sent message used: a read-only Tag. */
const SentSkill = ({ skill }) => (skill ? (
    <Tag elemBefore={<SkillIcon icon={skill.icon} />} text={skill.label} />
) : null);

SentSkill.propTypes = {
    skill: PropTypes.shape({ label: PropTypes.string.isRequired, icon: PropTypes.string }),
};

/**
 * AI chat on a Frame: a floating action button at the bottom right of the
 * Page opens chat as a popup; from there it moves to the Frame's Panel or to
 * full screen. It takes the Frame's props and adds the chat.
 *
 * - The button is the one way in. It hides while chat is open in the Panel or
 *   full screen.
 * - The mode is remembered for the tab in sessionStorage (and an open Panel).
 * - Under 768 the popup is shown full screen.
 * - The conversation moves with the mode and is kept for the tab (the last
 *   50 messages, under `${storageKey}-messages`), so a reload keeps it. There is no backend: `respond(text, history)` returns the reply, `history` being the turns before it as `{ role, text }`.
 *   A reply is text, or `{ text, sources }`: the pages or records it drew on list under it.
 *
 * @passes-props-to Frame
 */
const AiChat = ({
    defaultMode = 'popup',
    defaultOpen = false,
    storageKey = AI_CHAT_STORAGE_KEY,
    launcher = true,
    linkTarget,
    resolveHref,
    onModeChange,
    respond,
    onFeedback,
    starters,
    skills,
    mentions,
    title = 'AI chat',
    placeholder = 'Ask anything',
    emptyText = 'Ask about what you are working on.',
    panelLabel,
    pageNotice = null,
    children,
    ...frameProps
}) => {
    const [state, dispatch] = useReducer(
        aiChatReducer,
        undefined,
        () => initialAiChatState(readAiChatMemory(storageKey), defaultMode, defaultOpen),
    );
    const [messages, setMessages] = useState(() => readAiChatMessages(storageKey));
    const messagesRef = useRef(messages);
    messagesRef.current = messages;
    // What is in the message box: it moves with the chat, whose surface starts over in each mode.
    const [draft, setDraft] = useState('');
    const [skill, setSkill] = useState(null);
    const [loading, setLoading] = useState(false);
    const narrow = useNarrow();
    const pending = useRef(0);

    useEffect(() => { writeAiChatMemory(storageKey, state); }, [storageKey, state]);
    useEffect(() => { writeAiChatMessages(storageKey, messages); }, [storageKey, messages]);

    const lastMode = useRef(state.mode);
    useEffect(() => {
        if (lastMode.current === state.mode) return;
        lastMode.current = state.mode;
        onModeChange?.(state.mode);
    }, [state.mode, onModeChange]);

    const clear = useCallback(() => {
        pending.current += 1;
        setMessages([]);
        setLoading(false);
    }, []);

    const stop = useCallback(() => {
        pending.current += 1;
        setLoading(false);
        setMessages((prev) => prev.map((m) => (m.asking ? { ...m, asking: undefined } : m)));
    }, []);

    // Asks for the reply to one question. A reply that fails, or has nothing in it, is kept on the question it was to.
    const ask = useCallback(async (question, before) => {
        if (!respond) return;
        const ticket = pending.current + 1;
        pending.current = ticket;
        const history = before.map((m) => ({ role: m.role === 'ai' ? 'assistant' : 'user', text: m.text }));
        setLoading(true);
        let reply;
        try {
            reply = await respond(question.text, history, { skill: question.skill ?? null });
        } catch {
            reply = null;
        }
        // A clear or a stop in the meantime owns the conversation now.
        if (pending.current !== ticket) return;
        setLoading(false);
        // A reply is its text, or `{ text, sources }`; sources are what it drew on.
        const { text, sources } = typeof reply === 'string' ? { text: reply } : (reply ?? {});
        const answered = typeof text === 'string' && text.trim() !== '';
        setMessages((prev) => {
            const next = prev.map((m) => (m.id === question.id ? { ...m, asking: undefined, failed: answered ? undefined : (m.failed ?? 0) + 1 } : m));
            return answered ? [...next, { id: `a${prev.length}-${Date.now().toString(36)}`, role: 'ai', text, sources }] : next;
        });
    }, [respond]);

    const send = useCallback((text, skill) => {
        const before = messagesRef.current;
        const question = { id: `u${before.length}-${Date.now().toString(36)}`, role: 'user', text, ...(skill ? { skill } : {}), ...(respond ? { asking: true } : {}) };
        setMessages((prev) => [...prev, question]);
        ask(question, before);
    }, [ask, respond]);

    // The same question, with what came before it.
    const retry = useCallback((question) => {
        const all = messagesRef.current;
        setMessages((prev) => prev.map((m) => (m.id === question.id ? { ...m, retried: true } : m)));
        ask(question, all.slice(0, all.findIndex((m) => m.id === question.id)));
    }, [ask]);

    // Every answer takes a rating; it stays on the message as chat moves between modes.
    const rate = useCallback((message, feedback) => {
        setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, feedback: feedback.rating } : m)));
        onFeedback?.(message, feedback);
    }, [onFeedback]);

    const refuseAgentMove = useCallback(() => {
        if (pageNotice) throw new Error(`${WAITS_ON_PAGE} Leave the chat as it is.`);
    }, [pageNotice]);

    const value = useMemo(() => ({
        title, placeholder, emptyText, messages, loading, draft, setDraft, skill, setSkill, starters, skills, mentions, state, dispatch, clear, send, retry, stop, narrow, launcher, linkTarget, resolveHref, rate, pageNotice, refuseAgentMove,
    }), [pageNotice, refuseAgentMove, launcher, linkTarget, resolveHref, title, placeholder, emptyText, messages, loading, draft, skill, starters, skills, mentions, state, clear, send, retry, stop, narrow, rate]);

    return (
        <AiChatContext.Provider value={value}>
            <Frame
                panel={<ChatSurface presentation="panel" />}
                panelKind="ai"
                panelLabel={panelLabel ?? title}
                panelOpen={state.open && state.mode === 'panel'}
                onPanelOpenChange={(next, details) => {
                    if (details?.source === 'agent') refuseAgentMove();
                    dispatch({ type: next ? 'open' : 'close' });
                }}
                {...frameProps}
            >
                {children}
                <Launcher />
            </Frame>
        </AiChatContext.Provider>
    );
};

AiChat.propTypes = {
    /** The mode a tab with nothing remembered starts in. */
    defaultMode: PropTypes.oneOf(AI_CHAT_MODES),
    /** Whether chat starts open when the tab has nothing remembered. */
    defaultOpen: PropTypes.bool,
    /** The sessionStorage key the mode and the conversation are kept under (the Storybook docs' chat passes its own); null keeps nothing. */
    storageKey: PropTypes.string,
    /** `false` leaves out the floating button: the popup then floats above the bottom right corner, and the host opens chat with `useAiChat().dispatch({ type: 'open' })`. */
    launcher: PropTypes.bool,
    /** Where a reply's links and source links open, such as `_top` from inside a frame. */
    linkTarget: PropTypes.string,
    /** Rewrites a link's address in a reply's text: `(href) => href`, such as a page named by its title. */
    resolveHref: PropTypes.func,
    /** Called with the new mode whenever chat moves between popup, Panel and full screen. */
    onModeChange: PropTypes.func,
    /** Returns the reply (or a promise of it) to a sent message: a string, or `{ text, sources: [{ title, href, type }] }`. Without it nothing answers. When it throws, rejects or returns no text, the chat says it couldn’t answer and offers Try again, which calls it again with the same question and history. */
    respond: PropTypes.func,
    /** Called with the answer and `{ rating }` (or `{ rating: 'down', comment }`) when a person rates it. Every answer offers thumbs. */
    onFeedback: PropTypes.func,
        /** `{ id, label, text }` prompts offered in the empty conversation, under its opening line. */
    starters: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
        label: PropTypes.string.isRequired,
        text: PropTypes.string,
    })),
    /** AI skills the composer offers, as `PromptInput`'s `skills`. A sent message shows the one it used. */
    skills: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        description: PropTypes.string,
        icon: PropTypes.string,
    })),
    /** People or records a person can name, as `PromptInput`'s `mentions`. Typing `@` in the composer lists them. */
    mentions: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        description: PropTypes.string,
        icon: PropTypes.string,
    })),
    /** The chat's name: the header title, the button's label and the Panel landmark. */
    title: PropTypes.string,
    /** The prompt input's placeholder: what this chat can be asked about. Keep it to one line. */
    placeholder: PropTypes.string,
    /** The line an empty conversation opens with, above the starters. */
    emptyText: PropTypes.string,
    /** Overrides the Panel landmark's name; defaults to `title`. */
    panelLabel: PropTypes.string,
    /** What waits for the person on the page, such as a notice: `{ text, announcement, onClick }`. While chat is over the page, as a popup or full screen, a button named `text` ends the conversation. It closes chat, then calls `onClick`. `announcement` is read out each time the button comes, such as when chat opens, but not when its number changes. Until it is null an agent can't open, move or close chat. */
    pageNotice: PropTypes.shape({
        text: PropTypes.string.isRequired,
        announcement: PropTypes.string.isRequired,
        onClick: PropTypes.func.isRequired,
    }),
    /** The Page content. */
    children: PropTypes.node,
};

export default AiChat;
