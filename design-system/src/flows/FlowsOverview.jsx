import React, { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { storyNameFromExport } from 'storybook/internal/csf';

import { CountTag, Heading, Link, Spinner, Tabs, Toggle, ToggleGroup, Tree } from '@/components';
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

/** A step's own title, or else the name of the story that shows its screen. */
export const stepName = (screenStories, step) => {
    if (step.title) return step.title;
    const story = lookupScreen(screenStories, step.screen)?.[step.state] ?? screenStories?.[step.state];
    return story?.name ?? sentenceCase(storyNameFromExport(step.state));
};

/**
 * What the view shows: the picked Flow with its page's props once they load. Until then the last view stays, so
 * the screen frame stays mounted and can hand back the focus its story takes.
 */
const useFlowView = (flow, stepNumber) => {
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

/**
 * On a narrow page the picked Flow sits under the list, out of sight, so picking one brings it into view. Beside the
 * list it already shows, and the page stays where it is. Focus stays on the list.
 */
const revealView = (split) => {
    const view = split?.querySelector('.flows-overview__view');
    const list = split?.querySelector('.flows-overview__list');
    if (view && list && view.offsetTop > list.offsetTop) view.scrollIntoView({ block: 'start' });
};

const flowHref = (flow) => `./?path=/docs/${flow.docsId}`;

/** "Done when" is where the Flow ends, so it shows with the last step only. */
const FlowView = ({ flow: picked, stepNumber: pickedStep, onStep }) => {
    const { flow, stepNumber, page, failed } = useFlowView(picked, pickedStep);
    const index = Math.min(Math.max(stepNumber, 1), flow.steps.length) - 1;
    const step = flow.steps[index];
    const name = (s, i) => (page || s.title ? stepName(page?.screenStories, s) : `Step ${i + 1}`);
    const screenName = displayScreenName(step.screen);
    const screenDocsId = lookupScreen(page?.screenLinks, step.screen);

    return (
        <div className="flows-overview__view">
            <header className="flows-overview__header">
                <Heading as="h2" size="sm" className="skip-toc">{flow.name}</Heading>
                <Link href={flowHref(flow)}>Open the Flow</Link>
                <p className="flows-overview__meta">
                    {[flow.role, flow.kind, flow.path && `Path: ${flow.path}`].filter(Boolean).join(' · ')}
                </p>
            </header>
            <ToggleGroup
                className="flows-overview__steps"
                label="Steps"
                value={[String(index + 1)]}
                // A press on the shown step would unpress it; a step is always shown.
                onValueChange={([next], details) => (next ? onStep(Number(next)) : details.cancel())}
            >
                {flow.steps.map((s, i) => (
                    <Toggle key={i + 1} value={String(i + 1)} iconBefore={<CountTag value={i + 1} />} text={name(s, i)} />
                ))}
            </ToggleGroup>
            {failed ? <p>This Flow&apos;s screens did not load. Open the Flow instead.</p> : null}
            {!page && !failed ? <Spinner label="Loading the Flow" /> : null}
            {page ? (
                <ScaledScreenFrame
                    storyId={getScreenStoryId(lookupScreen(page.statesPrefixes, step.screen), step.state)}
                    label={`${screenName}: ${name(step, index)}`}
                    href={screenDocsId ? `./?path=/docs/${screenDocsId}` : flowHref(flow)}
                    linkText={screenDocsId ? `Open the ${screenName} screen` : 'Open the Flow'}
                />
            ) : null}
            <div className="flows-overview__text" aria-live="polite">
                <p>{step.text}</p>
                {index === flow.steps.length - 1
                    ? <p className="flows-overview__meta"><strong>Done when:</strong> {doneWhenLine(flow.doneWhen)}</p>
                    : null}
                {flow.notBuilt ? <p className="flows-overview__meta">{flow.notBuilt}</p> : null}
            </div>
        </div>
    );
};

FlowView.propTypes = {
    flow: PropTypes.object.isRequired,
    stepNumber: PropTypes.number.isRequired,
    onStep: PropTypes.func.isRequired,
};

const scenarioKey = (scenario) => `scenario:${scenario}`;
const otherKey = (scenario) => `other:${scenario}`;
const isBranch = (value) => value.startsWith('scenario:') || value.startsWith('other:');

/** Happy paths under their scenario; the scenario's variants and exceptions folded into one branch under them. */
const treeItems = (scenarios) => scenarios.map((scenario) => {
    const main = scenario.flows.filter((f) => f.kind === 'Happy path');
    const other = scenario.flows.filter((f) => f.kind !== 'Happy path');
    const leaf = (f) => ({ value: f.id, label: f.name });
    let children = main.map(leaf);
    if (!main.length) children = other.map(leaf);
    else if (other.length) children.push({ value: otherKey(scenario.name), label: 'Variants and exceptions', children: other.map(leaf) });
    return { value: scenarioKey(scenario.name), label: scenario.name, children };
});

/** The branches that have to be open for the Flow's own row to show. */
const openFor = (flow, flows) => {
    const hasHappyPath = flows.some((f) => f.phase === flow.phase && f.scenario === flow.scenario && f.kind === 'Happy path');
    return [scenarioKey(flow.scenario), ...(flow.kind !== 'Happy path' && hasHappyPath ? [otherKey(flow.scenario)] : [])];
};

/** The phase's Flows by scenario, one scenario open at a time. */
const FlowTree = ({ flow, flows, onSelect }) => {
    const [expanded, setExpanded] = useState(() => openFor(flow, flows));
    const [shown, setShown] = useState(flow.id);
    // A new Flow, from a tab or the address, opens its own branches.
    if (shown !== flow.id) {
        setShown(flow.id);
        setExpanded(openFor(flow, flows));
    }

    const onExpandedChange = (next) => {
        const opened = next.find((v) => v.startsWith('scenario:') && !expanded.includes(v));
        setExpanded(opened ? [opened] : next);
    };
    const pick = (value) => {
        if (!value) return;
        if (isBranch(value)) onExpandedChange(expanded.includes(value) ? expanded.filter((v) => v !== value) : [...expanded, value]);
        else onSelect(value);
    };

    return (
        <Tree
            label={`${flow.phase} Flows`}
            items={treeItems(scenariosOf(flow.phase, flows))}
            value={flow.id}
            onValueChange={pick}
            expanded={expanded}
            onExpandedChange={onExpandedChange}
        />
    );
};

FlowTree.propTypes = {
    flow: PropTypes.object.isRequired,
    flows: PropTypes.arrayOf(PropTypes.object).isRequired,
    onSelect: PropTypes.func.isRequired,
};

/**
 * The Flows overview: a tab per phase, the phase's Flows in a tree by scenario, and the picked Flow one step at a
 * time. Flows the Flow map lists as not built have no page, so they are named under the list as plain text.
 */
export const FlowsOverview = ({ flows = ALL_FLOWS, notBuilt = NOT_BUILT_FLOWS }) => {
    const [win] = useState(() => addressWindow());
    const [selection, setSelection] = useState(() => readSelection(win.location));

    const splitRef = useRef(null);
    const reveal = useCallback(() => requestAnimationFrame(() => revealView(splitRef.current)), []);
    // A link that names a Flow opens on it.
    const [linked] = useState(() => Boolean(selection.flowId));
    useEffect(() => {
        if (!linked) return undefined;
        const frame = reveal();
        return () => cancelAnimationFrame(frame);
    }, [linked, reveal]);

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

    return (
        <div className="flows-overview not-prose sb-unstyled">
            <Tabs
                aria-label="Phases"
                overflow="scroll"
                value={flow.phase}
                onValueChange={(name) => select(firstOf(name).id)}
            >
                {PHASES.filter((p) => inPhase(p.name).length).map((p) => (
                    <Tabs.Tab key={p.name} value={p.name}>{p.name}</Tabs.Tab>
                ))}
                {/* One panel for every phase, not keyed: the screen frame stays mounted, so focus stays where it was. */}
                <Tabs.Panel value={flow.phase}>
                    <p className="flows-overview__meta flows-overview__summary">{phase.summary}</p>
                    <div className="flows-overview__split" ref={splitRef}>
                        <div className="flows-overview__list">
                            <FlowTree flow={flow} flows={flows} onSelect={(id) => { select(id); reveal(); }} />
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
