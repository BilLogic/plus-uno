import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Code,
    Facts,
    Heading,
    HeadingContextProvider,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    SectionMessage,
    useBlockedSubmit,
} from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { column, PanelSteps, Person, row, subtle } from '../../admin/sessions/panelPieces.jsx';
import { compared, forecastOf, formFromRun, missingFrom, REVIEWS_A_WEEK, shortDay, standingOf, STOP_AT } from './accuracyModel.js';
import ExperimentForm, { ExperimentFacts } from './ExperimentForm.jsx';
import { Change, Figure } from './pieces.jsx';

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** What the counts can say so far, or in the end. */
const verdictOf = (run) => {
    const { change, isClear } = compared(run);
    if (run.status === 'running') {
        const forecast = forecastOf(run);
        return {
            title: 'Too early to call',
            text: `${run.decided} of ${STOP_AT} flags decided.${forecast ? ` The last ${forecast.flags} need about ${plural(forecast.recordings, 'more recording')}, about ${plural(forecast.days, 'school day')}.` : ''}`,
        };
    }
    if (isClear) return { title: change > 0 ? `${run.id} agrees more often than Live` : `${run.id} agrees less often than Live`, text: 'The gap is larger than chance would explain.' };
    return { title: 'No clear difference from Live', text: `With ${plural(run.decided, 'flag')}, a gap of ${plural(Math.abs(change), 'point')} can be chance.` };
};

const Reviewer = ({ name, reviewed, isRunning }) => (
    <li style={{ ...row, justifyContent: 'space-between' }}>
        <Person name={name} />
        {isRunning && <span className="body-sm" style={subtle}>{`${reviewed} of ${REVIEWS_A_WEEK} this week`}</span>}
    </li>
);

Reviewer.propTypes = {
    name: PropTypes.string.isRequired,
    reviewed: PropTypes.number,
    isRunning: PropTypes.bool,
};

/** The form in the Panel: a new experiment, or a draft being edited. */
export const ExperimentFormPanel = ({ title, form, baselineOf, areas, reviewers, runs, isSaving = false, saveText, onForm, onSave, onCancel, onClose }) => {
    const [isMissed, setIsMissed] = useState(false);
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const baseline = form.area ? baselineOf(form.area) : undefined;
    const save = (event) => {
        if (isSecondHalf(event) || isSaving) return;
        if (Object.keys(missingFrom(form)).length > 0) {
            setIsMissed(true);
            showFirstField();
            return;
        }
        onSave({ ...form, baseline });
    };
    return (
        <HeadingContextProvider value={2}>
            <PanelContainer data-experiment-panel="">
                <PanelHeader title={title} actions={<PanelCloseAction onClick={onClose} />} />
                <PanelBody>
                    <div ref={formRef}>
                        <ExperimentForm form={form} onChange={(change) => onForm({ ...form, ...change })} areas={areas} reviewers={reviewers} baseline={baseline} others={runs} isMissed={isMissed} />
                    </div>
                </PanelBody>
                <PanelFooter>
                    <div style={{ ...row, justifyContent: 'flex-end', inlineSize: '100%' }}>
                        <Button appearance="default" text="Cancel" disabled={isSaving} onClick={onCancel} />
                        <Button appearance="primary" text={saveText} isLoading={isSaving} onClick={save} data-agent-confirm={`${saveText} on ${form.area || 'an area'}`} />
                    </div>
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

ExperimentFormPanel.propTypes = {
    title: PropTypes.string.isRequired,
    form: PropTypes.object,
    /** Live's counts last week for an area. */
    baselineOf: PropTypes.func.isRequired,
    areas: PropTypes.arrayOf(PropTypes.string).isRequired,
    reviewers: PropTypes.arrayOf(PropTypes.string).isRequired,
    runs: PropTypes.arrayOf(PropTypes.object),
    isSaving: PropTypes.bool,
    /** "Create experiment" or "Save". */
    saveText: PropTypes.string.isRequired,
    onForm: PropTypes.func.isRequired,
    onSave: PropTypes.func.isRequired,
    onCancel: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
};

/**
 * One experiment beside Live: the two rates on the same areas and days, what
 * they can and can't say yet, who reviews it, and the setup it runs. A draft
 * can still be changed or discarded.
 */
const ExperimentPanel = ({ run, report, onOpenReport, onEdit, onDiscard, onPrevious, onNext, onClose }) => {
    const isDraft = run.status === 'draft';
    const isRunning = run.status === 'running';
    const { rate, live, change, isClear } = compared(run);
    const verdict = isDraft ? null : verdictOf(run);
    return (
        // The Panel floats outside the page's heading outline: its title opens at h2.
        <HeadingContextProvider value={2}>
            <PanelContainer data-experiment-panel="">
                <PanelHeader title={`${run.id}: ${run.change}`} actions={<PanelCloseAction onClick={onClose} />} />
                <PanelBody>
                    <div style={column('var(--stack-xl)')}>
                        <div style={{ ...column(), alignItems: 'flex-start' }}>
                            {!isDraft && <span className="body-default">{run.area}</span>}
                            <span className="body-sm" style={subtle}>{`${standingOf(run)} · by ${run.createdBy}, ${shortDay(run.createdAt)}`}</span>
                            {report && onOpenReport && (
                                <Button
                                    appearance="link"
                                    spacing="compact"
                                    text={`From ${report.from}’s report`}
                                    style={{ marginInlineStart: 'calc(-1 * var(--inline-md))' }}
                                    onClick={() => onOpenReport(report.id)}
                                />
                            )}
                        </div>
                        {isDraft ? (
                            <ExperimentFacts form={formFromRun(run)} baseline={run.baseline} />
                        ) : (
                            <>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--inline-lg)' }}>
                                    <Figure label="Live" value={`${live}%`} note={`${run.baseline.agreed} of ${run.baseline.decided} agreed`} />
                                    <Figure
                                        label={isRunning ? `${run.id} so far` : run.id}
                                        value={rate === null ? 'None' : `${rate}%`}
                                        change={change === null ? undefined : <Change value={change} isSure={!isRunning && isClear} />}
                                        note={`${run.agreed} of ${run.decided} agreed`}
                                    />
                                </div>
                                <SectionMessage title={verdict.title} headingLevel={3} dismissible={false}>{verdict.text}</SectionMessage>
                                <div style={column('var(--stack-md)')}>
                                    <Heading size="xs" as="h3">{isRunning ? 'Reviewing it' : 'Reviewed by'}</Heading>
                                    <ul style={{ ...column('var(--stack-md)'), margin: 0, padding: 0, listStyle: 'none' }}>
                                        {run.reviewers.map(({ name, reviewed }) => <Reviewer key={name} name={name} reviewed={reviewed} isRunning={isRunning} />)}
                                    </ul>
                                </div>
                                {run.setup && (
                                    <div style={column('var(--stack-md)')}>
                                        <Heading size="xs" as="h3">Configuration</Heading>
                                        <Facts
                                            items={[
                                                { label: 'Model', value: <Code>{run.setup.model}</Code> },
                                                { label: 'Temperature', value: run.setup.temperature },
                                                { label: 'Prompt', value: run.setup.prompt },
                                                { label: 'Rule set', value: run.setup.ruleSet },
                                            ]}
                                        />
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </PanelBody>
                <PanelFooter>
                    <div style={{ ...row, justifyContent: 'space-between', flexWrap: 'wrap', inlineSize: '100%' }}>
                        <PanelSteps noun="experiment" onPrevious={onPrevious} onNext={onNext} />
                        {isDraft && (
                            <div style={row}>
                                <Button appearance="default" text="Discard draft" onClick={onDiscard} data-agent-confirm={`Discards the draft ${run.id}`} />
                                <Button appearance="default" text="Edit" aria-label={`Edit ${run.id}`} data-panel-main="" onClick={onEdit} />
                            </div>
                        )}
                    </div>
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

ExperimentPanel.propTypes = {
    /** One of `EXPERIMENTS`, with what changed on it since. */
    run: PropTypes.object.isRequired,
    /** The report it came from. */
    report: PropTypes.object,
    onOpenReport: PropTypes.func,
    /** Opens a draft's form. */
    onEdit: PropTypes.func,
    onDiscard: PropTypes.func,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};

export default ExperimentPanel;
