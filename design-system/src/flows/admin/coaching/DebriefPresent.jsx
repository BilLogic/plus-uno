import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Button, Heading, PageHeader, StepStage } from '@/components';

import FlowShell from '../../shared/FlowShell.jsx';
import { column, subtle } from '../sessions/panelPieces.jsx';
import { ActionsByLead, LastWeekList, PointChart } from './DebriefSections.jsx';
import { focusTitle } from './focusTitle.js';
import './RecordingReview.scss';

/** The patterns this screen follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation', 'Common actions'];

/** What is presented, one step each: last week, every point, then the new actions. */
export const presentSteps = ({ agenda }) => [
    { id: 'last-week', text: 'Last week’s actions' },
    ...agenda.map((point, i) => ({ id: `point-${point.id}`, text: `Point ${i + 1} of ${agenda.length}`, point })),
    { id: 'actions', text: 'New actions' },
];

/** The inner Sidebar while presenting: every step, and a tick on the ones shown. */
export const presentSidebar = (held, step) => {
    const steps = presentSteps(held);
    const at = steps.findIndex(({ id }) => id === step);
    return { areaLabel: 'Coaching', label: 'Debrief steps', rows: steps.map(({ id, text }, i) => ({ id, text, done: i < at, doneLabel: 'Shown' })) };
};

/**
 * The debrief on the shared screen, one step at a time: last week's actions,
 * each talking point with its evidence, then the new actions. It shows what the
 * leads may see, so nothing about where a point came from.
 */
const DebriefPresent = ({ held, step, onStep, onClose }) => {
    const steps = presentSteps(held);
    const at = Math.max(0, steps.findIndex(({ id }) => id === step));
    const current = steps[at];
    const titleRef = useRef(null);
    useEffect(() => { focusTitle(titleRef.current); }, [current.id]);

    const done = held.lastWeek.filter((action) => action.isDone).length;
    const title = {
        'last-week': `Last week: ${done} of ${held.lastWeek.length} actions done`,
        actions: 'New actions',
    }[current.id] ?? current.point.text;

    return (
        <FlowShell
            hasOwnFrame={false}
            className="plus-debrief-present"
            header={<PageHeader disableTitleStyles title={<Heading ref={titleRef} size="xxl" as="h1">{title}</Heading>} />}
            actionsLabel="Debrief steps"
            leadingAction={<Button appearance="link" text="Stop presenting" onClick={onClose} />}
            actions={[
                at > 0 && <Button key={`back-${at}`} appearance="default" text="Back" onClick={() => onStep(steps[at - 1].id)} />,
                at < steps.length - 1
                    ? <Button key={`next-${at}`} appearance="primary" text="Next" onClick={() => onStep(steps[at + 1].id)} />
                    : <Button key="done" appearance="primary" text="Done" onClick={onClose} />,
            ].filter(Boolean)}
        >
            <StepStage step={at} axis="down">
                <div style={column('var(--stack-xl)')}>
                    {current.id === 'last-week' && <LastWeekList actions={held.lastWeek} />}
                    {current.point?.chart && <PointChart chart={current.point.chart} />}
                    {current.point?.note && <p className="body-default" style={{ ...subtle, margin: 0 }}>{current.point.note}</p>}
                    {current.id === 'actions' && (held.actions.length > 0
                        ? <ActionsByLead actions={held.actions} leads={held.leads} headingLevel={2} />
                        : <p className="body-default" style={{ ...subtle, margin: 0 }}>No new actions this week.</p>)}
                </div>
            </StepStage>
        </FlowShell>
    );
};

DebriefPresent.propTypes = {
    /** What `useDebrief` returns. */
    held: PropTypes.object.isRequired,
    /** The step shown, by id. */
    step: PropTypes.string.isRequired,
    onStep: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
};

export default DebriefPresent;
