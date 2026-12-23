/**
 * The throwaway page the scripts drive: the supervisor's real screens and Flows, with every callback logged on
 * `window.__log`. Stories run their `play` on load, which would race the scripts, so the same components mount here
 * with the same fixtures. `?s=<scenario>&<option>=<value>`; the scenarios are at the bottom.
 */
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../design-system/src/styles/main.scss';
import { Button as SdkButton } from '@ui-sdk/react/button';
import { Input } from '@ui-sdk/react/input';
import { AiChat, Button, Modal, Sidebar, TextField } from '@/components';
import { askPerson } from '@/components/containers/Modal/askPerson.jsx';
import { startAgentBridge } from '@/lib/agentBridge.js';
import AppFlow from '@/flows/app/AppFlow.jsx';
import TutorsFlow from '@/flows/admin/tutors/TutorsFlow.jsx';
import TutorRecordPage from '@/flows/admin/tutors/TutorRecordPage.jsx';
import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import CoachingPage from '@/flows/admin/coaching/CoachingPage.jsx';
import SupervisorHomePage from '@/flows/home/SupervisorHomePage.jsx';
import { ALL_TUTORS, BEN_CARTER_RECORD, MY_TUTORS, SUPERVISOR_ACCOUNT, SUPERVISOR_SIDEBAR_GROUPS } from '@/flows/admin/tutors/fixtures.js';
import { CALL_OFFS } from '@/flows/admin/sessions/fixtures.js';
import { COACHING_TODAY, DECIDED_RECORDINGS, ME, OPEN_RECORDINGS, SCOPES, SCOPE_OPTIONS } from '@/flows/admin/coaching/fixtures.js';

startAgentBridge({ ask: askPerson });

const q = Object.fromEntries(new URLSearchParams(window.location.search));
const log = (window.__log = []);
const plain = (v) => { try { return JSON.parse(JSON.stringify(v, (k, x) => (x instanceof Element || (x && x.nativeEvent) ? undefined : x))); } catch { return String(v); } };
const on = (name) => (...args) => { log.push({ name, args: args.map(plain), at: Math.round(performance.now()) }); };
const handlers = (...names) => Object.fromEntries(names.map((n) => [n, on(n)]));
const full = (children) => <div style={{ blockSize: '100vh' }}>{children}</div>;

const TUTOR_CALLS = ['onOpenTutor', 'onBackToList', 'onRemind', 'onRemindSelected', 'onExport', 'onSaveProfile', 'onRemoveTutor', 'onAddTutorsSuccess', 'onImportTutorsSuccess', 'onInbox'];
const outcomes = { saveProfileOutcome: q.save ?? 'success', removeOutcome: q.remove ?? 'success', remindOutcome: q.remind ?? 'sent' };

/** `n` tutors with names no two share, for real amounts. */
const LAST = ['Abara', 'Bianchi', 'Castellanos-Whitfield', 'Dvorak', 'Eriksen', 'Fontaine', 'Gutierrez', 'Hollis', 'Ivanov', 'Jankowski'];
const manyTutors = (n) => Array.from({ length: n }, (_, i) => {
    const base = MY_TUTORS[i % MY_TUTORS.length];
    const last = `${LAST[i % LAST.length]} ${String(i + 1).padStart(3, '0')}`;
    return { ...base, id: `many-${i + 1}`, name: `Robin ${last}`, surname: last, firstName: 'Robin', lastName: last };
});
const manyCallOffs = (n) => Array.from({ length: n }, (_, i) => {
    const base = CALL_OFFS[i % CALL_OFFS.length];
    return { ...base, id: `many-${i + 1}`, name: `Robin ${LAST[i % LAST.length]} ${String(i + 1).padStart(3, '0')}`, isMine: true, type: q.type ?? base.type };
});

const roster = () => (q.n !== undefined ? manyTutors(Number(q.n)) : (q.roster === 'all' ? ALL_TUTORS : MY_TUTORS));
const queue = () => (q.n !== undefined ? manyCallOffs(Number(q.n)) : CALL_OFFS);

const App = () => full(
    <AppFlow role="supervisor" initialSignedIn={q.in !== '0'} hasAccepted initialArea={q.area ?? 'home'} initialTutorsScreen={q.screen ?? 'list'}
        initialNotice={q.notice} tutors={roster()} {...outcomes} {...handlers(...TUTOR_CALLS, 'onSignOut', 'onDone', 'onAction', 'onCoaching', 'onOpenSchedule')} />,
);

const Tutors = () => full(
    <TutorsFlow tutors={roster()} initialScreen={q.screen ?? 'list'} initialView={q.view ?? 'my-tutors'} {...outcomes} {...handlers(...TUTOR_CALLS)} />,
);

/** A host that can swap the page for another, as moving to another area does; and change the queue under the person. */
const Sessions = () => {
    const [here, setHere] = useState(true);
    const [callOffs, setCallOffs] = useState(queue);
    useEffect(() => {
        window.__leave = () => setHere(false);
        window.__drop = (id) => setCallOffs((prev) => prev.filter((c) => c.id !== id));
        window.__add = (item) => setCallOffs((prev) => [{ ...prev[0], ...item }, ...prev]);
    }, []);
    return full(here
        ? <SessionsPage callOffs={callOffs} defaultScope={q.scope ?? 'mine'} {...handlers('onDecide', 'onUndo', 'onMakeLead', 'onOpenTutor', 'onViewChange', 'onLoadTerm', 'onExportView', 'onInbox')} />
        : <h1>Another area</h1>);
};

const Coaching = () => {
    const [recordings, setRecordings] = useState(OPEN_RECORDINGS);
    useEffect(() => { window.__drop = (id) => setRecordings((prev) => prev.filter((r) => r.id !== id)); }, []);
    return full(<CoachingPage recordings={recordings} decided={DECIDED_RECORDINGS} supervisor={ME} scopes={SCOPES} scopeOptions={SCOPE_OPTIONS} today={COACHING_TODAY} status={q.status ?? 'ready'}
        {...handlers('onOpenRecording', 'onReviewRecording', 'onStartReviewing', 'onExport', 'onRetry', 'onInbox')} />);
};

const Home = () => full(<SupervisorHomePage defaultCallOffsStatus={q.callOffs ?? 'ready'} {...handlers('onAction', 'onCoaching', 'onOpenSchedule', 'onSelectSidebar', 'onRetry')} />);

/** The record page saving against a network: each reply waits `ms`, or until `__reply(ok)`. The states are the page's own. */
const Saving = () => {
    const [profileStatus, setProfileStatus] = useState('view');
    const [removeStatus, setRemoveStatus] = useState('idle');
    const [tutor, setTutor] = useState(BEN_CARTER_RECORD);
    useEffect(() => {
        window.__reply = (ok, values) => { if (ok && values) setTutor((t) => ({ ...t, ...values })); setProfileStatus(ok ? 'saved' : 'failed'); };
        window.__replyRemove = (ok) => setRemoveStatus(ok ? 'idle' : 'failed');
        window.__serverChange = (values) => setTutor((t) => ({ ...t, ...values }));
    }, []);
    const calls = handlers('onSaveProfile', 'onConfirmRemove', 'onBack', 'onCancelEdit', 'onKeepTutor');
    return full(<TutorRecordPage tutor={tutor} profileStatus={profileStatus} removeStatus={removeStatus}
        onEditProfile={() => setProfileStatus('editing')}
        onCancelEdit={() => { calls.onCancelEdit(); setProfileStatus('view'); }}
        onSaveProfile={(v) => { calls.onSaveProfile(v); setProfileStatus('saving'); }}
        onRemove={() => setRemoveStatus('confirming')}
        onKeepTutor={() => { calls.onKeepTutor(); setRemoveStatus('idle'); }}
        onConfirmRemove={(id) => { calls.onConfirmRemove(id); setRemoveStatus('removing'); }}
        onBack={calls.onBack} />);
};

/** AI chat over a supervisor's page: the Sidebar, a page control that opens a Modal, and replies the script answers by hand. */
const Chat = () => {
    const [modal, setModal] = useState(false);
    return full(
        <AiChat defaultMode={q.mode ?? 'popup'} storageKey={q.keep ? 'bench-chat' : null}
            sidebar={<Sidebar storageKey={null} groups={SUPERVISOR_SIDEBAR_GROUPS} activeId="tutors" account={SUPERVISOR_ACCOUNT} inboxCount={4} onInbox={on('onInbox')} onSelect={on('onSelect')} />}
            respond={(text) => { on('respond')(text); return new Promise((ok, no) => { (window.__replies ??= []).push({ text, ok, no }); }); }}>
            <h1>Tutors</h1>
            <Button text="Page settings" onClick={() => setModal(true)} />
            <Button text="Count me" onClick={on('count')} />
            {modal && <Modal open title="Page settings" primaryButton={{ text: 'Done', onClick: () => setModal(false) }} onOpenChange={(open) => !open && setModal(false)}>Settings</Modal>}
        </AiChat>,
    );
};

/** The same words into a plain input, ui-sdk's own Input and our TextField, on a page that takes `busy` ms to draw. */
const Typing = () => {
    const [text, setText] = useState({ plain: '', sdk: '', sdkChange: '', plus: '', plusChange: '' });
    const set = (key) => (value) => setText((prev) => ({ ...prev, [key]: value }));
    for (const end = performance.now() + Number(q.busy ?? 8); performance.now() < end;);
    return (
        <main>
            <h1>Typing</h1>
            <input aria-label="Plain" value={text.plain} onChange={(e) => set('plain')(e.target.value)} />
            <Input aria-label="ui-sdk" value={text.sdk} onValueChange={set('sdk')} />
            <Input aria-label="ui-sdk with onChange" value={text.sdkChange} onChange={(e) => set('sdkChange')(e.target.value)} />
            <TextField label="PLUS" value={text.plus} onValueChange={set('plus')} />
            <TextField label="PLUS with onChange" value={text.plusChange} onChange={(e) => set('plusChange')(e.target.value)} />
        </main>
    );
};

/** ui-sdk alone: a marked button that leaves the page while the person is still being asked about it. */
const Gone = () => {
    const [here, setHere] = useState(true);
    useEffect(() => { window.__drop = () => setHere(false); }, []);
    return <main><h1>Gone</h1>{here && <SdkButton data-agent-confirm="Excuses the call-off" onClick={on('excuse')}>Excuse</SdkButton>}</main>;
};

const SCENARIOS = { gone: Gone, typing: Typing, app: App, tutors: Tutors, sessions: Sessions, coaching: Coaching, home: Home, saving: Saving, chat: Chat };
const Scenario = SCENARIOS[q.s ?? 'app'];
createRoot(document.getElementById('root')).render(<Scenario />);
