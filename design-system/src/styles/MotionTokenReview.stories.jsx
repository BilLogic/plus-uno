import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Select } from '@/components';
import { MotionComponentStage, COMPONENT_SUBJECTS } from '@/storybook-docs/motion-library-subjects.jsx';
import { modeForEvent } from '@/storybook-docs/motion-library.jsx';
import { springFor } from '@/storybook-docs/illustrations/motion.jsx';
import { motionLibraryOf } from '../../../scripts/lib/tokens/motion-docs.mjs';
import { createDialKit, createDialRoot } from '@/storybook-docs/vendor/dialkit/index.js';
import '@/storybook-docs/vendor/dialkit/styles.css';

/** A review story, not a replacement for the Motion Library or a token change. */
export default {
    title: 'Foundations/Expression/Motion/Token Review',
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen' },
};

const ROWS = motionLibraryOf().filter((row) =>
    row.tier === 'component' &&
    ['Accordion', 'Checkbox', 'Flag', 'SegmentedControl', 'Tabs', 'Toggle'].includes(row.name) &&
    COMPONENT_SUBJECTS[row.name]
);
const EVENTS = ROWS.flatMap((row) => row.events.filter((event) =>
    event.tokens.some((token) => token.startsWith('spatial.') || token.startsWith('appearance.')) &&
    !event.tokens.includes('spatial.exit')
).map((event) => ({
    key: `${row.tier}:${row.name}:${event.event}`,
    row,
    event,
})));
const INITIAL = EVENTS.find((item) => item.row.name === 'Toggle' && item.event.event === 'change') ?? EVENTS[0];
const DEFAULTS = Object.freeze({ stiffness: 880, dampingRatio: 1 });

const tokenFor = (event) => event.tokens.find((token) => token.startsWith('spatial.')) ??
    event.tokens.find((token) => token.startsWith('appearance.')) ?? null;

function Review() {
    const [selectedKey, setSelectedKey] = useState(INITIAL.key);
    const [draft, setDraft] = useState(DEFAULTS);
    const [candidate, setCandidate] = useState(DEFAULTS);
    const [currentReplay, setCurrentReplay] = useState(0);
    const [candidateReplay, setCandidateReplay] = useState(0);
    const [undoStack, setUndoStack] = useState([]);
    const dialHost = useRef(null);
    const kitRef = useRef(null);
    const committed = useRef(DEFAULTS);
    const pending = useRef(null);
    const timer = useRef(null);
    const changingFromCode = useRef(false);
    const selected = EVENTS.find((item) => item.key === selectedKey) ?? INITIAL;
    const token = tokenFor(selected.event);
    const mode = modeForEvent(selected.event);
    const original = token ? springFor(token, mode) : null;
    const originalRatio = original ? original.damping / (2 * Math.sqrt(original.stiffness * (original.mass ?? 1))) : 1;
    const candidateConfig = useMemo(() => ({
        type: 'spring',
        stiffness: candidate.stiffness,
        damping: 2 * (token?.startsWith('appearance.') ? Math.max(1, candidate.dampingRatio) : candidate.dampingRatio) * Math.sqrt(candidate.stiffness),
        mass: 1,
    }), [candidate, token]);

    useEffect(() => {
        const root = createDialRoot({ mode: 'inline', target: dialHost.current, theme: 'light', versions: 'menu' });
        const kit = createDialKit('Candidate motion token', {
            stiffness: [DEFAULTS.stiffness, 100, 1600, 10],
            dampingRatio: [DEFAULTS.dampingRatio, 0.45, 1.3, 0.01],
        }, { id: 'plus-storybook-motion-review', persist: true });
        kitRef.current = kit;
        const unsubscribe = kit.subscribe((values) => {
            const next = { stiffness: values.stiffness, dampingRatio: values.dampingRatio };
            if (!changingFromCode.current && (next.stiffness !== committed.current.stiffness || next.dampingRatio !== committed.current.dampingRatio)) {
                pending.current ??= { ...committed.current };
                clearTimeout(timer.current);
                timer.current = setTimeout(() => {
                    setUndoStack((stack) => [...stack, pending.current]);
                    committed.current = next;
                    pending.current = null;
                }, 350);
            }
            setDraft(next);
        });
        return () => {
            clearTimeout(timer.current);
            unsubscribe?.();
            kit.destroy();
            root.destroy();
            kitRef.current = null;
        };
    }, []);

    const setControls = (next) => {
        changingFromCode.current = true;
        kitRef.current?.setValues(next);
        setDraft(next);
        committed.current = next;
        changingFromCode.current = false;
    };
    const undo = () => {
        clearTimeout(timer.current);
        const previous = pending.current ?? undoStack.at(-1);
        if (!previous) return;
        if (!pending.current) setUndoStack((stack) => stack.slice(0, -1));
        pending.current = null;
        setControls(previous);
    };
    const restore = (next) => {
        clearTimeout(timer.current);
        pending.current = null;
        setUndoStack((stack) => [...stack, { ...draft }]);
        setControls(next);
    };
    const playCandidate = () => {
        setCandidate({ ...draft });
        setCandidateReplay((value) => value + 1);
    };
    const playBoth = () => {
        setCurrentReplay((value) => value + 1);
        playCandidate();
    };

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) min(320px, 30vw)', minHeight: '100vh', background: 'var(--ds-surface)' }}>
            <main style={{ padding: 'var(--page-pad)', minWidth: 0 }}>
                <p style={{ color: 'var(--ds-text-subtle)' }}>PLUS / FOUNDATIONS / MOTION / TOKEN REVIEW</p>
                <h1 style={{ color: 'var(--ds-text)' }}>Compare real library components</h1>
                <p style={{ color: 'var(--ds-text-subtle)' }}>Both sides render the same PLUS component and registry event. Current reads the generated token; Candidate overrides that token only inside its stage.</p>
                <div style={{ display: 'flex', gap: 'var(--inline-md)', flexWrap: 'wrap', alignItems: 'center', marginBlock: 'var(--stack-lg)' }}>
                    <Select
                        label="Component and event"
                        value={selectedKey}
                        options={EVENTS.map((item) => ({ value: item.key, label: `${item.row.name} · ${item.event.event}` }))}
                        isSearchable={false}
                        onChange={setSelectedKey}
                    />
                    <Button onClick={playBoth}>Replay both</Button>
                </div>
                <p style={{ color: 'var(--ds-text-subtle)' }}>{selected.event.transition} · {token ?? 'linear'} · {mode}</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--grid-gutter)' }}>
                    <section aria-label="Current PLUS motion">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2>Current PLUS</h2><Button appearance="subtle" onClick={() => setCurrentReplay((value) => value + 1)}>Play current</Button></div>
                        <div data-motion={mode}><MotionComponentStage key={`current:${selected.key}`} row={selected.row} event={selected.event} renderSubject={COMPONENT_SUBJECTS[selected.row.name]} mode={mode} reduced={false} playOnInView={false} replayKey={currentReplay} /></div>
                        <p>{token} · stiffness {original?.stiffness} · ratio {originalRatio.toFixed(2)}</p>
                    </section>
                    <section aria-label="Candidate PLUS motion">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2>Candidate</h2><Button appearance="subtle" onClick={playCandidate}>Play candidate</Button></div>
                        <div data-motion={mode}><MotionComponentStage key={`candidate:${selected.key}`} row={selected.row} event={selected.event} renderSubject={COMPONENT_SUBJECTS[selected.row.name]} mode={mode} reduced={false} playOnInView={false} replayKey={candidateReplay} springOverride={candidateConfig} /></div>
                        <p>{token} · stiffness {candidate.stiffness} · ratio {candidate.dampingRatio.toFixed(2)}</p>
                    </section>
                </div>
                <p style={{ color: 'var(--ds-text-subtle)' }}>Appearance tokens stay at ratio 1 or above. A Productive spatial overshoot is an experiment and would require a principle change before adoption.</p>
            </main>
            <aside style={{ position: 'sticky', top: 0, height: '100vh', overflowY: 'auto', borderLeft: 'var(--border-width-default) solid var(--ds-border)', background: 'var(--ds-surface-raised)' }}>
                <div style={{ display: 'flex', gap: 'var(--inline-sm)', flexWrap: 'wrap', padding: 'var(--card-pad)' }}>
                    <Button appearance="subtle" onClick={undo} disabled={!undoStack.length && !pending.current}>Undo</Button>
                    <Button appearance="subtle" onClick={() => restore(DEFAULTS)}>Reset DialKit</Button>
                    {original && <Button appearance="subtle" onClick={() => restore({ stiffness: original.stiffness, dampingRatio: +originalRatio.toFixed(2) })}>Match PLUS</Button>}
                </div>
                <div ref={dialHost} />
            </aside>
        </div>
    );
}

export const RealComponents = { render: () => <Review /> };
