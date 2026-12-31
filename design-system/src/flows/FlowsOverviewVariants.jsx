/*
 * TEMPORARY. Three refined layouts of the Flows overview, to compare in the real page with
 * `&variant=tree`, `&variant=pickers` or `&variant=rail`. With no `variant` the page is FlowsOverview.
 */
import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, CountTag, Heading, Link, PopupSelect, ProgressTracker, Section, Spinner, Tabs, Toggle, ToggleGroup, Tree } from '@/components';
import ScaledScreenFrame from '@/storybook-docs/flow-parts/ScaledScreenFrame.jsx';
import { doneWhenLine, lookupScreen } from '@/storybook-docs/flow-parts/FlowPage.jsx';
import { getScreenStoryId } from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import { displayScreenName } from '@/storybook-docs/flow-parts/screenLabels.mjs';
import CurrentOverview, { flowHref, stepName, useFlowView } from './FlowsOverview.jsx';
import { ALL_FLOWS, PHASES, scenariosOf } from './flowRecords.js';
import { NOT_BUILT_FLOWS } from './notBuiltFlows.js';
import { addressWindow, readSelection, writeSelection } from './flowAddress.js';
import './FlowsOverviewVariants.css';

const readVariant = ({ search, hash }) => new URLSearchParams(search).get('variant')
    ?? new URLSearchParams(hash.slice(1).split('&').slice(1).join('&')).get('variant');

/** The picked step of the picked Flow, and what each layout needs to draw it. */
const useStep = (picked, pickedStep) => {
    const { flow, stepNumber, page, failed } = useFlowView(picked, pickedStep);
    const index = Math.min(Math.max(stepNumber, 1), flow.steps.length) - 1;
    const step = flow.steps[index];
    const name = (s) => (page ? stepName(page.screenStories, s) : `Step ${s.number}`);
    const screenDocsId = lookupScreen(page?.screenLinks, step.screen);
    const screenName = displayScreenName(step.screen);
    const screen = page ? (
        <ScaledScreenFrame
            storyId={getScreenStoryId(lookupScreen(page.statesPrefixes, step.screen), step.state)}
            label={`${screenName}: ${name(step)}`}
            href={screenDocsId ? `./?path=/docs/${screenDocsId}` : flowHref(flow)}
            linkText={screenDocsId ? `Open the ${screenName} screen` : 'Open the Flow'}
        />
    ) : (failed ? <p>This Flow&apos;s screens did not load. Open the Flow instead.</p> : <Spinner label="Loading the Flow" />);
    return { flow, index, step, name, screen, isLast: index === flow.steps.length - 1 };
};

const viewProps = { flow: PropTypes.object.isRequired, stepNumber: PropTypes.number.isRequired, onStep: PropTypes.func.isRequired };

const meta = (flow) => [flow.role, flow.kind, flow.path && `Path: ${flow.path}`].filter(Boolean).join(' · ');

/** "Done when" is where the Flow ends, so it shows with the last step only. */
const StepText = ({ flow, step, isLast }) => (
    <div className="flows-variant__text" aria-live="polite">
        <p>{step.text}</p>
        {isLast ? <p className="flows-overview__meta"><strong>Done when:</strong> {doneWhenLine(flow.doneWhen)}</p> : null}
        {flow.notBuilt ? <p className="flows-overview__meta">{flow.notBuilt}</p> : null}
    </div>
);
StepText.propTypes = { flow: PropTypes.object.isRequired, step: PropTypes.object.isRequired, isLast: PropTypes.bool.isRequired };

/* ---- tree ---- */

const otherKey = (scenario) => `other:${scenario}`;

/** Happy paths under their scenario; the scenario's variants and exceptions folded into one branch under them. */
const treeItems = (scenarios) => scenarios.map((scenario) => {
    const main = scenario.flows.filter((f) => f.kind === 'Happy path');
    const other = scenario.flows.filter((f) => f.kind !== 'Happy path');
    const leaf = (f) => ({ value: f.id, label: f.name });
    let children = main.map(leaf);
    if (!main.length) children = other.map(leaf);
    else if (other.length) children.push({ value: otherKey(scenario.name), label: 'Variants and exceptions', children: other.map(leaf) });
    return { value: `scenario:${scenario.name}`, label: scenario.name, children };
});

const openFor = (flow) => [`scenario:${flow.scenario}`, ...(flow.kind === 'Happy path' ? [] : [otherKey(flow.scenario)])];

const TreeLayout = ({ flow: picked, stepNumber, onStep, onSelect, missing }) => {
    const { flow, index, step, name, screen, isLast } = useStep(picked, stepNumber);
    const [expanded, setExpanded] = useState(() => openFor(picked));
    useEffect(() => setExpanded(openFor(picked)), [picked.id]); // eslint-disable-line react-hooks/exhaustive-deps

    // One scenario open at a time.
    const onExpandedChange = (next) => {
        const opened = next.find((v) => v.startsWith('scenario:') && !expanded.includes(v));
        setExpanded(opened ? [opened] : next);
    };
    const pick = (value) => {
        if (!value) return;
        if (value.startsWith('scenario:') || value.startsWith('other:')) {
            onExpandedChange(expanded.includes(value) ? expanded.filter((v) => v !== value) : [...expanded, value]);
        } else onSelect(value);
    };

    return (
        <div className="flows-variant__split">
            <div className="flows-overview__list">
                <Tree
                    label={`${picked.phase} Flows`}
                    items={treeItems(scenariosOf(picked.phase))}
                    value={picked.id}
                    onValueChange={pick}
                    expanded={expanded}
                    onExpandedChange={onExpandedChange}
                />
                {missing}
            </div>
            <div className="flows-overview__view">
                <header className="flows-overview__header">
                    <Heading as="h2" size="sm" className="skip-toc">{flow.name}</Heading>
                    <Link href={flowHref(flow)}>Open the Flow</Link>
                    <p className="flows-overview__meta">{meta(flow)}</p>
                </header>
                <ToggleGroup
                    className="flows-overview__steps"
                    label="Steps"
                    value={[String(index + 1)]}
                    onValueChange={([next], details) => (next ? onStep(Number(next)) : details.cancel())}
                >
                    {flow.steps.map((s, i) => (
                        <Toggle key={i + 1} value={String(i + 1)} iconBefore={<CountTag value={i + 1} />} text={name(s)} />
                    ))}
                </ToggleGroup>
                {screen}
                <StepText flow={flow} step={step} isLast={isLast} />
            </div>
        </div>
    );
};
TreeLayout.propTypes = { ...viewProps, onSelect: PropTypes.func.isRequired, missing: PropTypes.node };

/* ---- pickers and rail share the two pickers ---- */

const pickers = (picked, onSelect) => {
    const scenarios = scenariosOf(picked.phase);
    const own = scenarios.find((s) => s.name === picked.scenario);
    return [
        {
            key: 'scenario',
            label: 'Scenario',
            text: picked.scenario,
            menu: (trigger) => (
                <PopupSelect
                    label="Scenario"
                    trigger={trigger}
                    isSearchable={false}
                    options={scenarios.map((s) => s.name)}
                    value={picked.scenario}
                    onValueChange={(name) => onSelect(scenarios.find((s) => s.name === name).flows[0].id)}
                />
            ),
        },
        {
            key: 'flow',
            label: 'Flow',
            text: picked.name,
            menu: (trigger) => (
                <PopupSelect
                    label="Flow"
                    trigger={trigger}
                    options={[...own.flows]
                        .sort((a, b) => Number(a.kind !== 'Happy path') - Number(b.kind !== 'Happy path'))
                        .map((f) => ({ value: f.id, label: f.name, group: f.kind === 'Happy path' ? 'Happy paths' : 'Variants and exceptions' }))}
                    value={picked.id}
                    onValueChange={onSelect}
                />
            ),
        },
    ];
};

const PickersLayout = ({ flow: picked, stepNumber, onStep, onSelect, missing }) => {
    const { flow, index, step, name, screen, isLast } = useStep(picked, stepNumber);
    return (
        <Section
            title={flow.name}
            description={meta(flow)}
            actions={<Link href={flowHref(flow)}>Open the Flow</Link>}
            filters={pickers(picked, onSelect)}
        >
            <div className="flows-overview__view">
                <div className="flows-variant__stepper">
                    <Button appearance="default" text="Back" disabled={index === 0} onClick={() => onStep(index)} />
                    <Button appearance="default" text="Next" disabled={isLast} onClick={() => onStep(index + 2)} />
                    <strong>Step {index + 1} of {flow.steps.length}: {name(step)}</strong>
                </div>
                <StepText flow={flow} step={step} isLast={isLast} />
                {screen}
                {missing}
            </div>
        </Section>
    );
};
PickersLayout.propTypes = TreeLayout.propTypes;

const RailLayout = ({ flow: picked, stepNumber, onStep, onSelect, missing }) => {
    const { flow, index, step, name, screen, isLast } = useStep(picked, stepNumber);
    return (
        <Section
            title={flow.name}
            description={meta(flow)}
            actions={<Link href={flowHref(flow)}>Open the Flow</Link>}
            filters={pickers(picked, onSelect)}
        >
            <div className="flows-variant__split">
                <div className="flows-overview__view">
                    <ProgressTracker
                        label="Steps"
                        orientation="vertical"
                        items={flow.steps.map((s, i) => ({ id: String(i + 1), label: `${i + 1}. ${name(s)}`, status: i === index ? 'current' : 'unvisited' }))}
                        onValueChange={(id) => onStep(Number(id))}
                    />
                    <StepText flow={flow} step={step} isLast={isLast} />
                    {missing}
                </div>
                <div className="flows-overview__view">{screen}</div>
            </div>
        </Section>
    );
};
RailLayout.propTypes = TreeLayout.propTypes;

const LAYOUTS = { tree: TreeLayout, pickers: PickersLayout, rail: RailLayout };

const Refined = ({ Layout, win }) => {
    const [selection, setSelection] = useState(() => readSelection(win.location));
    const firstOf = (phaseName) => scenariosOf(phaseName)[0].flows[0];
    const flow = ALL_FLOWS.find((f) => f.id === selection.flowId) ?? firstOf(PHASES[0].name);
    const select = (flowId, step = 1) => {
        setSelection({ flowId, step });
        writeSelection(win, flowId, step);
    };
    const notBuilt = NOT_BUILT_FLOWS.filter((f) => f.phase === flow.phase);
    const phase = PHASES.find((p) => p.name === flow.phase);

    return (
        <div className="flows-overview not-prose sb-unstyled">
            <Tabs aria-label="Phases" overflow="scroll" value={flow.phase} onValueChange={(name) => select(firstOf(name).id)}>
                {PHASES.map((p) => <Tabs.Tab key={p.name} value={p.name}>{p.name}</Tabs.Tab>)}
                <Tabs.Panel value={flow.phase}>
                    <p className="flows-overview__meta flows-overview__summary">{phase.summary}</p>
                    <Layout
                        flow={flow}
                        stepNumber={selection.step}
                        onStep={(step) => select(flow.id, step)}
                        onSelect={(id) => select(id)}
                        missing={notBuilt.length ? (
                            <p className="flows-overview__meta">Not built yet: {notBuilt.map((f) => `${f.name} (${f.role})`).join('; ')}</p>
                        ) : null}
                    />
                </Tabs.Panel>
            </Tabs>
        </div>
    );
};
Refined.propTypes = { Layout: PropTypes.elementType.isRequired, win: PropTypes.object.isRequired };

const FlowsOverviewVariants = () => {
    const [win] = useState(() => addressWindow());
    const Layout = LAYOUTS[readVariant(win.location)];
    return Layout ? <Refined Layout={Layout} win={win} /> : <CurrentOverview />;
};

export default FlowsOverviewVariants;
