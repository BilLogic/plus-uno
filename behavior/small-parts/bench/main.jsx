import React, { useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/main.scss';
import { Accordion, Button, Modal, PanelBody, PanelContainer, PanelHeader, PanelOverlay, Popup, ScrollBar, StaticTable, askPerson } from '@/components';
import { startAgentBridge } from '@/lib/agentBridge';
import { parts } from './parts.jsx';
import { cases } from './cases.jsx';

startAgentBridge({ ask: askPerson, isPersonThere: () => window.bench.personThere });

/* What a script reads and changes: `log` is every action the page heard, `set` changes props while in use. */
const params = new URLSearchParams(window.location.search);
let state = Object.fromEntries([...params].map(([key, value]) => [key, value === 'true' ? true : value]));
const listeners = new Set();
window.bench = {
    log: [],
    personThere: true,
    get: () => state,
    set: (next) => { state = { ...state, ...next }; listeners.forEach((fn) => fn()); },
};
const useBench = () => useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => state);
const say = (...words) => window.bench.log.push(words.join(' '));

const InModal = ({ children }) => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button text="Open container" onClick={() => setOpen(true)} />
            <Modal open={open} onOpenChange={(next) => { say('container', next ? 'open' : 'closed'); setOpen(next); }} title="Edit session" showBottomButtons={false} width="8-col">
                {children}
            </Modal>
        </>
    );
};
const InPanel = ({ children }) => {
    const [open, setOpen] = useState(false);
    const triggerRef = useRef(null);
    return (
        <>
            <Button ref={triggerRef} text="Open container" onClick={() => setOpen(true)} />
            <PanelOverlay open={open} onOpenChange={(next) => { say('container', next ? 'open' : 'closed'); setOpen(next); }} label="Session details" triggerRef={triggerRef} placement="end">
                <PanelContainer><PanelHeader title="Session details" /><PanelBody>{children}</PanelBody></PanelContainer>
            </PanelOverlay>
        </>
    );
};
const InPopup = ({ children }) => {
    const [open, setOpen] = useState(false);
    return (
        <Popup trigger={<Button text="Open container" />} title="Quick look" placement="bottom-start" width="4-col" open={open} onOpenChange={(next) => { say('container', next ? 'open' : 'closed'); setOpen(next); }}>
            {children}
        </Popup>
    );
};
const InCell = ({ children }) => <StaticTable headers={['Student', 'Value']} rows={[['Rosa Chen', { content: children }], ['Omar Diaz', 'None']]} />;
const InAccordion = ({ children }) => <Accordion aria-label="Sections" defaultValue="one" items={[{ value: 'one', header: 'Details', body: children }, { value: 'two', header: 'History', body: 'None yet' }]} />;
const InScroll = ({ children }) => <ScrollBar maxHeight={160} aria-label="Session list"><div style={{ height: 40 }}>Top</div>{children}<div style={{ height: 600 }}>Bottom</div></ScrollBar>;
const InFieldset = ({ children }) => <fieldset disabled><legend>Locked group</legend>{children}</fieldset>;
const NESTS = { modal: InModal, panel: InPanel, popup: InPopup, cell: InCell, accordion: InAccordion, scroll: InScroll, fieldset: InFieldset };

const App = () => {
    const now = useBench();
    if (now.case) {
        const Case = cases[now.case];
        return <Case now={now} say={say} />;
    }
    const Part = parts[now.part];
    const nests = (now.in ?? '').split('.').filter(Boolean).reverse();
    const inner = (
        <div data-bench="inner" style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
            <Button text="Before" />
            {!now.gone && <Part now={now} say={say} />}
            <Button text="After" />
            <p data-bench="outside" style={{ margin: 0 }}>Plain text to press on</p>
        </div>
    );
    return (
        <main style={{ padding: 24, display: 'grid', gap: 24, justifyItems: 'start' }}>
            <h1 className="visually-hidden">Bench</h1>
            {nests.reduce((children, name) => React.createElement(NESTS[name], null, children), inner)}
            <Button text="Page button" onClick={() => say('page button')} />
        </main>
    );
};

createRoot(document.getElementById('root')).render(<App />);
