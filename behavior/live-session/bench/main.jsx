/**
 * A throwaway page for the live-session stress test. It draws the real Screens
 * and gives a script what a story can't: saves that wait until told
 * (`window.bench.calls`), and a roster that changes under the tutor
 * (`window.bench.set`). No product file is changed.
 *
 * ?view=session (default) | app | students | fields
 */
import React, { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/main.scss';
import { askPerson } from '@/components/containers/Modal/askPerson.jsx';
import { startAgentBridge } from '@/lib/agentBridge.js';
import { TextArea, TextField } from '@/components';
import { Textarea as SdkTextarea } from '@ui-sdk/react/textarea';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import StudentsPage from '@/flows/toolkit/students/StudentsPage.jsx';
import AppFlow from '@/flows/app/AppFlow.jsx';
import { REFLECTION_SESSION, ROSTER_OUTCOMES, WALK_IN, rosterOf } from '@/flows/toolkit/fixtures.js';

const query = new URLSearchParams(window.location.search);
const calls = [];
/** A save that waits: `bench.calls[n].ok()` or `.fail()` settles it. With `bench.auto`, it settles by itself after `bench.auto` ms. */
const wait = (kind) => (...args) => new Promise((resolve, reject) => {
    const call = { kind, args: JSON.parse(JSON.stringify(args)), settled: null };
    call.ok = () => { call.settled = 'ok'; resolve(); };
    call.fail = () => { call.settled = 'failed'; reject(new Error('Network')); };
    calls.push(call);
    if (window.bench.auto != null) setTimeout(call.ok, window.bench.auto);
});
const note = (kind) => (...args) => { calls.push({ kind, args: args.map((a) => a?.id ?? null), settled: 'ok' }); };

window.bench = { calls, auto: query.has('auto') ? Number(query.get('auto')) : null, set: () => {}, rosterOf: () => rosterOf(REFLECTION_SESSION), walkIn: WALK_IN, outcomes: ROSTER_OUTCOMES, log: () => calls.map(({ kind, args, settled }) => ({ kind, args, settled })) };

const opts = JSON.parse(query.get('props') ?? '{}');

const Session = () => {
    const [props, setProps] = useState({ initialStage: 'work-with-students', ...opts });
    useEffect(() => { window.bench.set = (next) => setProps((was) => ({ ...was, ...next })); }, []);
    return (
        <div style={{ blockSize: '100vh' }}>
            <SessionFlow
                {...props}
                onSaveNote={wait('note')}
                onSavePreferredName={wait('name')}
                onSendReport={wait('report')}
                onFinishGoalCheckin={wait('goal')}
                onRequestLead={note('lead')}
                onRetryRoster={note('retry')}
                onLeave={note('leave')}
                onLearnMore={note('learn')}
                onOpenStudent={note('open')}
            />
        </div>
    );
};

const Students = () => {
    const [props, setProps] = useState(opts);
    useEffect(() => { window.bench.set = (next) => setProps((was) => ({ ...was, ...next })); }, []);
    return <div style={{ blockSize: '100vh' }}><StudentsPage {...props} onOpenStudent={note('open')} onStudentActions={note('actions')} /></div>;
};

/** The same controlled fields, told of a change through `onChange` and through `onValueChange`. */
const Fields = () => {
    const [text, setText] = useState({ a: '', b: '', c: '', d: '', e: '', f: '', g: '' });
    const set = (key) => (value) => setText((was) => ({ ...was, [key]: value }));
    return (
        <main style={{ padding: 24, display: 'grid', gap: 16 }}>
            <h1>Fields</h1>
            <TextArea label="Area onChange" value={text.a} onChange={(event) => set('a')(event.target.value)} />
            <TextArea label="Area onValueChange" value={text.b} onValueChange={set('b')} />
            <TextField label="Field onChange" value={text.c} onChange={(event) => set('c')(event.target.value)} />
            <TextField label="Field onValueChange" value={text.d} onValueChange={set('d')} />
            <SdkTextarea aria-label="ui-sdk onChange" value={text.e} onChange={(event) => set('e')(event.target.value)} />
            <SdkTextarea aria-label="ui-sdk onValueChange" value={text.f} onValueChange={set('f')} />
            <textarea aria-label="React alone" value={text.g} onChange={(event) => set('g')(event.target.value)} />
        </main>
    );
};

const view = query.get('view') ?? 'session';
startAgentBridge({ ask: askPerson, isPersonThere: () => query.get('person') !== 'away', timeout: 20000 });
createRoot(document.getElementById('root')).render(
    <StrictMode>
        {view === 'session' ? <Session /> : null}
        {view === 'students' ? <Students /> : null}
        {view === 'fields' ? <Fields /> : null}
        {view === 'app' ? <div style={{ blockSize: '100vh' }}><AppFlow {...opts} /></div> : null}
    </StrictMode>,
);
