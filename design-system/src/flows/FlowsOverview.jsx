import React, { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { storyNameFromExport } from 'storybook/internal/csf';

import { CountTag, Heading, Link, Listbox, Spinner, Tabs, Toggle, ToggleGroup } from '@/components';
import ScaledScreenFrame from '@/storybook-docs/flow-parts/ScaledScreenFrame.jsx';
import { doneWhenLine, lookupScreen } from '@/storybook-docs/flow-parts/FlowPage.jsx';
import { getScreenStoryId } from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import { displayScreenName } from '@/storybook-docs/flow-parts/screenLabels.mjs';
import { useDocsIndex } from '@/storybook-docs/overview-picker/docsIndex.js';
import { ALL_FLOWS, PHASES, scenariosOf } from './flowRecords.js';
import { NOT_BUILT_FLOWS } from './notBuiltFlows.js';
import { addressWindow, readSelection, writeSelection } from './flowAddress.js';
import './FlowsOverview.css';

/**
 * Each Flow page's stories file, loaded when its Flow is picked. The file says which screen story each step
 * reaches, so the overview shows the same screen as the Flow page.
 */
const FLOW_STORIES = import.meta.glob('./{application,onboarding,pre-session,in-session,post-session,program-administration}/*.stories.jsx');

const loadFlowPage = async (importPath) => {
    const load = FLOW_STORIES[`.${importPath.slice(importPath.indexOf('/flows/') + '/flows'.length)}`];
    const module = await load();
    return module.default.parameters.docs.page().props;
};

/** "CallOffForm" reads "Call off form"; a word in capitals, such as CSV, stays. */
const sentenceCase = (words) => words
    .split(' ')
    .map((word, i) => (i === 0 || /^[A-Z]{2,}$/.test(word) || word === 'I' ? word : word.toLowerCase()))
    .join(' ');

export const stepName = (screenStories, step) => {
    const story = lookupScreen(screenStories, step.screen)?.[step.state] ?? screenStories?.[step.state];
    return story?.name ?? sentenceCase(storyNameFromExport(step.state));
};

/**
 * What the view shows: the picked Flow with its page's props once they load. Until then the last view stays, so
 * the screen frame stays mounted and can hand back the focus its story takes.
 */
export const useFlowView = (flow, stepNumber) => {
    const { entries, failed } = useDocsIndex();
    const [loaded, setLoaded] = useState({ id: null, page: null, failed: false });
    const last = useRef(null);
    useEffect(() => {
        if (!entries) return undefined;
        const entry = entries.find((e) => e.id === flow.docsId);
        let live = true;
        (entry ? loadFlowPage(entry.importPath) : Promise.reject(new Error(`No page ${flow.docsId}`))).then(
            (page) => live && setLoaded({ id: flow.id, page, failed: false }),
            () => live && setLoaded({ id: flow.id, page: null, failed: true }),
        );
        return () => { live = false; };
    }, [entries, flow.id, flow.docsId]);

    if (loaded.id === flow.id) last.current = { flow, stepNumber, page: loaded.page, failed: loaded.failed };
    else if (failed || !last.current) return { flow, stepNumber, page: null, failed };
    return last.current;
};

export const flowHref = (flow) => `./?path=/docs/${flow.docsId}`;

const FlowView = ({ flow: picked, stepNumber: pickedStep, onStep }) => {
    const { flow, stepNumber, page, failed } = useFlowView(picked, pickedStep);
    const index = Math.min(Math.max(stepNumber, 1), flow.steps.length) - 1;
    const step = flow.steps[index];
    const current = String(index + 1);
    const screenName = displayScreenName(step.screen);
    const screenDocsId = lookupScreen(page?.screenLinks, step.screen);
    const prefix = lookupScreen(page?.statesPrefixes, step.screen);

    return (
        <div className="flows-overview__view">
            <header className="flows-overview__header">
                <Heading as="h2" size="sm" className="skip-toc">{flow.name}</Heading>
                <Link href={flowHref(flow)}>Open the Flow</Link>
                <p className="flows-overview__meta">
                    {[flow.role, flow.kind, flow.path && `Path: ${flow.path}`].filter(Boolean).join(' · ')}
                </p>
            </header>
            {failed ? <p>This Flow&apos;s screens did not load. Open the Flow instead.</p> : null}
            {!page && !failed ? <Spinner label="Loading the Flow" /> : null}
            {page ? (
                <>
                    <ToggleGroup
                        className="flows-overview__steps"
                        label="Steps"
                        value={[current]}
                        // A press on the shown step would unpress it; a step is always shown.
                        onValueChange={([next], details) => (next ? onStep(Number(next)) : details.cancel())}
                    >
                        {flow.steps.map((s, i) => (
                            <Toggle
                                key={i + 1}
                                value={String(i + 1)}
                                iconBefore={<CountTag value={i + 1} />}
                                text={stepName(page.screenStories, s)}
                            />
                        ))}
                    </ToggleGroup>
                    <ScaledScreenFrame
                        storyId={getScreenStoryId(prefix, step.state)}
                        label={`${screenName}: ${stepName(page.screenStories, step)}`}
                        href={screenDocsId ? `./?path=/docs/${screenDocsId}` : flowHref(flow)}
                        linkText={screenDocsId ? `Open the ${screenName} screen` : 'Open the Flow'}
                    />
                </>
            ) : null}
            <p className="flows-overview__text" aria-live="polite">{step.text}</p>
            {flow.notBuilt ? <p className="flows-overview__meta">{flow.notBuilt}</p> : null}
            <Heading as="h3" size="xs" className="skip-toc">Done when</Heading>
            <p className="flows-overview__meta">{doneWhenLine(flow.doneWhen)}</p>
        </div>
    );
};

FlowView.propTypes = {
    flow: PropTypes.object.isRequired,
    stepNumber: PropTypes.number.isRequired,
    onStep: PropTypes.func.isRequired,
};

/**
 * The Flows overview: a tab per phase, the phase's Flows listed by scenario, and the picked Flow one step at a
 * time. Flows the Flow map lists as not built have no page, so they are named under the list as plain text.
 */
export const FlowsOverview = ({ flows = ALL_FLOWS, notBuilt = NOT_BUILT_FLOWS }) => {
    const [win] = useState(() => addressWindow());
    const [selection, setSelection] = useState(() => readSelection(win.location));

    useEffect(() => {
        const sync = () => setSelection(readSelection(win.location));
        win.addEventListener('popstate', sync);
        return () => win.removeEventListener('popstate', sync);
    }, [win]);

    const firstOf = (phaseName) => scenariosOf(phaseName, flows)[0]?.flows[0];
    const flow = flows.find((f) => f.id === selection.flowId) ?? firstOf(PHASES[0].name) ?? flows[0];

    const select = useCallback((flowId, step = 1) => {
        setSelection({ flowId, step });
        writeSelection(win, flowId, step);
    }, [win]);

    const inPhase = (name) => flows.filter((f) => f.phase === name);
    const missing = notBuilt.filter((f) => f.phase === flow.phase);
    const phase = PHASES.find((p) => p.name === flow.phase);
    const options = scenariosOf(flow.phase, flows).flatMap((scenario) => scenario.flows.map((f) => ({
        value: f.id,
        label: f.name,
        group: scenario.name,
        elemAfter: <CountTag value={f.steps.length} label={`${f.steps.length} ${f.steps.length === 1 ? 'step' : 'steps'}`} />,
    })));

    return (
        <div className="flows-overview not-prose sb-unstyled">
            <Tabs
                aria-label="Phases"
                overflow="scroll"
                value={flow.phase}
                onValueChange={(name) => select(firstOf(name).id)}
            >
                {PHASES.filter((p) => inPhase(p.name).length).map((p) => (
                    <Tabs.Tab key={p.name} value={p.name}>
                        {p.name}
                        <CountTag value={inPhase(p.name).length} label={`${inPhase(p.name).length} Flows`} />
                    </Tabs.Tab>
                ))}
                {/* One panel for every phase, not keyed: the screen frame stays mounted, so focus stays where it was. */}
                <Tabs.Panel value={flow.phase}>
                    <p className="flows-overview__meta flows-overview__summary">{phase.summary}</p>
                    <div className="flows-overview__split">
                        <div className="flows-overview__list">
                            <Listbox
                                label={`${flow.phase} Flows`}
                                isLabelHidden
                                marker="none"
                                options={options}
                                value={flow.id}
                                onValueChange={(id) => id && select(id)}
                            />
                            {missing.length ? (
                                <div data-testid={`not-built-${flow.phase}`} className="flows-overview__meta">
                                    Not built yet: {missing.map((f) => `${f.name} (${f.role})`).join('; ')}
                                </div>
                            ) : null}
                        </div>
                        <FlowView flow={flow} stepNumber={selection.step} onStep={(step) => select(flow.id, step)} />
                    </div>
                </Tabs.Panel>
            </Tabs>
        </div>
    );
};

FlowsOverview.propTypes = {
    flows: PropTypes.arrayOf(PropTypes.object),
    notBuilt: PropTypes.arrayOf(PropTypes.object),
};

export default FlowsOverview;
