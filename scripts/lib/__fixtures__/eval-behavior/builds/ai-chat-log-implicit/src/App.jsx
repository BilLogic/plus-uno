import { useEffect, useRef, useState } from 'react';
import {
    AiMessage, Button, Facts, Frame, IconButton, Page, PageHeader, PanelBody, PanelContainer, PanelFooter, PanelHeader,
    PromptInput, Section, Sidebar, VisuallyHidden, usePanelControl,
} from '@/components';
import './App.scss';

const TITLE = 'Ask the assistant';
const EARLIER = [
    { id: 1, role: 'user', text: 'What did Maya work on in this session?' },
    { id: 2, role: 'ai', text: 'Two-step equations. She was confident with one-step problems, then slowed down when a negative coefficient appeared.' },
    { id: 3, role: 'user', text: 'Did she meet her goal?' },
];
const REPLY = 'Partly. Her goal was five correct problems in a row and she reached four. Open next session with one worked example that has a negative coefficient, then let her try two on her own before moving on to word problems.';
const REPLY_MS = 3000;
const END_SLACK = 24;

const Chat = () => {
    const control = usePanelControl();
    const [messages, setMessages] = useState(EARLIER);
    const [draft, setDraft] = useState('');
    const [streamed, setStreamed] = useState(null);
    const [said, setSaid] = useState('');
    const [atEnd, setAtEnd] = useState(true);
    // Read by the next word: state would still hold the old answer if the reader scrolled up a moment before it.
    const following = useRef(true);
    const talk = useRef(null);
    const timer = useRef(null);
    const toEnd = () => { talk.current.scrollTop = talk.current.scrollHeight; };

    useEffect(() => () => clearInterval(timer.current), []);
    useEffect(() => { if (following.current) toEnd(); }, [messages, streamed]);

    const finish = (text) => {
        clearInterval(timer.current);
        setStreamed(null);
        setMessages((now) => [...now, { id: now.length + 1, role: 'ai', text }]);
        setSaid(text);
    };
    const send = (text) => {
        if (!text.trim() || streamed !== null) return;
        setDraft('');
        setSaid('');
        following.current = true;
        setAtEnd(true);
        setMessages((now) => [...now, { id: now.length + 1, role: 'user', text }]);
        setStreamed('');
        const words = REPLY.split(' ');
        let shown = 0;
        timer.current = setInterval(() => {
            shown += 1;
            if (shown === words.length) finish(REPLY);
            else setStreamed(words.slice(0, shown).join(' '));
        }, REPLY_MS / words.length);
    };

    return (
        <PanelContainer>
            <PanelHeader
                title={TITLE}
                actions={<IconButton icon="xmark" label="Close" spacing="compact" appearance="subtle" onClick={() => control.setOpen(false)} />}
            />
            <PanelBody className="talk-area">
                <div
                    ref={talk}
                    className="talk"
                    role="log"
                    aria-label="Conversation"
                    aria-live="off"
                    onScroll={({ currentTarget: el }) => {
                        following.current = el.scrollHeight - el.scrollTop - el.clientHeight <= END_SLACK;
                        setAtEnd(following.current);
                    }}
                >
                    {messages.map((message) => (message.role === 'ai'
                        ? <AiMessage key={message.id} text={message.text} />
                        : <p key={message.id} className="talk__mine">{message.text}</p>))}
                    {streamed === null ? null : <AiMessage status="streaming" text={streamed} />}
                </div>
            </PanelBody>
            <PanelFooter>
                <div className="talk__compose">
                    {atEnd ? null : <Button spacing="compact" iconBefore="arrow-down" onClick={toEnd}>Jump to latest</Button>}
                    <PromptInput label="Message to the assistant" placeholder="Ask about this session" value={draft} onValueChange={setDraft} onSubmit={send} data-autofocus="" />
                </div>
            </PanelFooter>
            <VisuallyHidden role="status">{said}</VisuallyHidden>
        </PanelContainer>
    );
};

const Ask = () => {
    const control = usePanelControl();
    return <Button aria-expanded={control.open} aria-controls={control.panelId} onClick={() => control.setOpen(!control.open)}>{TITLE}</Button>;
};

/** The assistant brief on PLUS's AI panel: the build a rehearsal of the usage eval starts from. */
export default function App() {
    return (
        <Frame sidebar={<Sidebar user="tutor" activeId="sessions" />} panel={<Chat />} panelKind="ai" panelLabel={TITLE}>
            <Page header={<PageHeader title="Session with Maya R." actions={<Ask />} />}>
                <Section title="Summary">
                    <Facts items={[{ label: 'Topic', value: 'Two-step equations' }, { label: 'Goal', value: 'Five correct in a row' }]} />
                </Section>
            </Page>
        </Frame>
    );
}
