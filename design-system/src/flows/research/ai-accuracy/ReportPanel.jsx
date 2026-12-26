import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    ButtonItem,
    DropdownMenu,
    Heading,
    HeadingContextProvider,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    PanelMoreAction,
    StatusTag,
    useBlockedSubmit,
} from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { column, PanelSteps, row, subtle } from '../../admin/sessions/panelPieces.jsx';
import { formFromReport, missingFrom, momentOf, reportStatus, shortDay, topReason } from './accuracyModel.js';
import ExperimentForm, { ExperimentFacts } from './ExperimentForm.jsx';
import { Quote } from './pieces.jsx';

/** What the report's flags show: last week's counts for its area while it is new, its own count once it is older. */
const evidenceOf = (report, week) => {
    const area = report.area;
    if (report.kind === 'missed') return `Supervisors added ${report.flags} ${area} flags that the AI missed.`;
    const notViolation = week ? week.decided - week.agreed : 0;
    if (report.status !== 'new' || notViolation !== report.flags) return `Supervisors marked ${report.flags} ${area} flags as not a violation.`;
    const top = topReason(week.reasons);
    return `Supervisors marked ${notViolation} of ${week.decided} ${area} flags as not a violation last week.${top ? ` ${top[1]} say ${top[0]}.` : ''}`;
};

/**
 * One report from a supervisor: what they saw, then the experiment that would
 * test a fix, filled in from the report. Once it led to an experiment or was
 * closed, the same facts to read.
 */
const ReportPanel = ({
    report, run, week, form: kept, baselineOf, areas, reviewers, runs, isSaving = false,
    onForm, onCreate, onSettle, onOpenRun, onPrevious, onNext, onClose,
}) => {
    const form = kept ?? formFromReport(report);
    const [editing, setEditing] = useState(Boolean(kept) || !form.change);
    const [isMissed, setIsMissed] = useState(false);
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const status = reportStatus(report, run);
    const isClosed = report.status === 'closed';
    const canTest = !isClosed && !run;
    const isWatching = report.status === 'watching';
    const baseline = form.area ? baselineOf(form.area) : undefined;

    const create = (event) => {
        if (isSecondHalf(event) || isSaving) return;
        if (Object.keys(missingFrom(form)).length > 0) {
            setEditing(true);
            setIsMissed(true);
            showFirstField();
            return;
        }
        onCreate({ ...form, baseline });
    };

    return (
        // The Panel floats outside the page's heading outline: its title opens at h2.
        <HeadingContextProvider value={2}>
            <PanelContainer data-report-panel="">
                <PanelHeader
                    title={report.title}
                    actions={(
                        <>
                            {canTest && !isSaving && (
                                <DropdownMenu placement="bottom-end" trigger={<PanelMoreAction />}>
                                    <ButtonItem onClick={() => onSettle(isWatching ? 'unwatch' : 'watch')}>{isWatching ? 'Stop watching' : 'Watch for now'}</ButtonItem>
                                </DropdownMenu>
                            )}
                            <PanelCloseAction onClick={onClose} />
                        </>
                    )}
                />
                <PanelBody>
                    <div ref={formRef} style={column('var(--stack-xl)')}>
                        <div style={{ ...row, flexWrap: 'wrap' }}>
                            <StatusTag appearance={status.appearance}>{status.label}</StatusTag>
                            <span className="body-sm" style={subtle}>{`From ${report.from}, ${momentOf(report.at)}`}</span>
                        </div>
                        <p className="body-default" style={{ margin: 0 }}>{evidenceOf(report, week)}</p>
                        <Quote from={report.from} text={report.quote} source={`Sent from ${report.source}`} />
                        {canTest && (
                            <div style={column('var(--stack-md)')}>
                                <div style={{ ...row, justifyContent: 'space-between' }}>
                                    <Heading size="xs" as="h3">Experiment</Heading>
                                    {!editing && <Button text="Edit" aria-label="Edit the experiment" appearance="subtle" spacing="compact" style={{ marginInlineEnd: 'calc(-1 * var(--pad-x-sm))' }} onClick={() => setEditing(true)} />}
                                </div>
                                {editing ? (
                                    <ExperimentForm
                                        form={form}
                                        onChange={(change) => onForm({ ...form, ...change })}
                                        areas={areas}
                                        reviewers={reviewers}
                                        baseline={baseline}
                                        others={runs}
                                        isMissed={isMissed}
                                    />
                                ) : <ExperimentFacts form={form} baseline={baseline} />}
                            </div>
                        )}
                        {isClosed && (
                            <span className="body-sm" style={subtle}>{`Closed by ${report.closed.by}, ${shortDay(report.closed.at)}`}</span>
                        )}
                    </div>
                </PanelBody>
                <PanelFooter>
                    <div style={{ ...row, justifyContent: 'space-between', flexWrap: 'wrap', inlineSize: '100%' }}>
                        <PanelSteps noun="report" onPrevious={onPrevious} onNext={onNext} />
                        <div style={row}>
                            {canTest && (
                                <>
                                    <Button appearance="default" text="Not an AI issue" disabled={isSaving} onClick={() => onSettle('close')} data-agent-confirm={`Closes “${report.title}” without an experiment`} />
                                    <Button appearance="primary" text="Create experiment" isLoading={isSaving} onClick={create} data-agent-confirm={`Creates a draft experiment on ${form.area || 'an area'}`} />
                                </>
                            )}
                            {run && <Button appearance="default" text={`Open ${run.id}`} data-panel-main="" onClick={() => onOpenRun(run.id)} />}
                            {isClosed && !run && <Button appearance="default" text="Open again" data-panel-main="" onClick={() => onSettle('reopen')} data-agent-confirm={`Opens “${report.title}” again`} />}
                        </div>
                    </div>
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

ReportPanel.propTypes = {
    /** One of `REPORTS`, with what changed on it since. */
    report: PropTypes.object.isRequired,
    /** The experiment it led to. */
    run: PropTypes.object,
    /** Live's counts on its area last week. */
    week: PropTypes.object,
    /** What was typed into its experiment so far. */
    form: PropTypes.object,
    /** Live's counts last week for an area. */
    baselineOf: PropTypes.func.isRequired,
    areas: PropTypes.arrayOf(PropTypes.string).isRequired,
    reviewers: PropTypes.arrayOf(PropTypes.string).isRequired,
    /** Every experiment, to say when one runs on the same area. */
    runs: PropTypes.arrayOf(PropTypes.object),
    /** Its experiment is being saved. */
    isSaving: PropTypes.bool,
    onForm: PropTypes.func.isRequired,
    onCreate: PropTypes.func.isRequired,
    /** Called with `close`, `watch`, `unwatch` or `reopen`. */
    onSettle: PropTypes.func.isRequired,
    onOpenRun: PropTypes.func.isRequired,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};

export default ReportPanel;
