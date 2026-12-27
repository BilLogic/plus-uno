import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Card, EmptyState, Section, Skeleton, StatusTag } from '@/components';

import { useFocusNext } from '../../shared/useFocusNext.js';
import { formatTime } from '../../shared/sessionTimes.js';
import { addDays, dateLabel, dateOf, toDate } from '../../toolkit/sessions/slotDates.js';
import { column, row, subtle } from '../sessions/panelPieces.jsx';
import { LoadFailed } from '../sessions/tableStates.jsx';
import { ActionModal, PointModal, SendDebriefModal } from './DebriefModals.jsx';
import { ActionsByLead, LastWeekList, LIST, PointCard } from './DebriefSections.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Saving', 'Loading', 'Errors', 'Empty', 'Common actions', 'Generative AI', 'Notifications'];

const dayTime = (iso) => `${dateLabel(toDate(iso))}, ${formatTime(iso)}`;

/** Whether the draft is saved, said as it changes, with a way out when a save fails. */
const SaveStatus = ({ save, onRetry }) => (
    <span style={row} role="status">
        <span className="body-sm" style={save.status === 'failed' ? { color: 'var(--ds-text-danger)' } : subtle}>
            {{ saving: 'Saving…', saved: `Saved at ${formatTime(save.at)}`, failed: 'Not saved. Your changes are still here.' }[save.status]}
        </span>
        {save.status === 'failed' && <Button appearance="link" spacing="compact" text="Try again" onClick={onRetry} />}
    </span>
);

SaveStatus.propTypes = { save: PropTypes.object.isRequired, onRetry: PropTypes.func.isRequired };

/**
 * Admin › Coaching, Debrief: the weekly meeting with the leads, prepared as a
 * draft that saves itself. Last week's actions, this week's points, what the AI
 * suggests and the new actions, then Send to the leads on Slack. After it is
 * sent it can still change, and says so until the update is sent.
 */
const DebriefView = ({ held, defaultModal = null, onPresent, presentRef, status = 'ready', onRetry }) => {
    const [host, setHost] = useState(null);
    const [modal, setModal] = useState(defaultModal && { type: defaultModal });
    const focusNext = useFocusNext(host);
    const { debrief, agenda, suggested, actions, sentAt, isChanged } = held;

    const find = (selector) => () => host?.querySelector(selector);
    const close = (selector) => {
        setModal(null);
        focusNext.current = find(selector ?? modal.back);
    };
    // What leaves a list takes its buttons with it: focus goes to the list's Add button.
    const leaving = (run, selector) => () => {
        run();
        focusNext.current = find(selector);
    };

    if (status === 'error') return <LoadFailed what="The debrief" onRetry={onRetry} />;
    if (status === 'loading') {
        return (
            <div style={column('var(--stack-2xl)')} aria-busy="true">
                {[3, 2, 3].map((lines, i) => (
                    <Section key={i} isLoading title={['Last week’s actions', 'This week’s agenda', 'New actions'][i]}>
                        <div style={column('var(--stack-md)')}>{Array.from({ length: lines }, (_, n) => <Skeleton key={n} shape="text" width={`${80 - n * 15}%`} />)}</div>
                    </Section>
                ))}
            </div>
        );
    }

    return (
        <div ref={setHost} data-testid="debrief" style={{ ...column('var(--stack-2xl)'), maxInlineSize: 'var(--content-max-width-reading)' }}>
            <div style={{ ...row, flexWrap: 'wrap', justifyContent: 'space-between' }}>
                <div style={column()}>
                    <span style={{ ...row, flexWrap: 'wrap' }}>
                        <span className="body-default" style={{ fontWeight: 'var(--type-weight-medium)' }}>{dayTime(debrief.startsAt)}</span>
                        <StatusTag appearance={sentAt && !isChanged ? 'success' : sentAt ? 'warning' : 'neutral'}>{sentAt && !isChanged ? 'Sent' : sentAt ? 'Changed since it was sent' : 'Draft'}</StatusTag>
                    </span>
                    <span className="body-sm" style={subtle}>{`${debrief.place}, ${debrief.minutes} minutes, ${held.leads.length} leads`}</span>
                    <SaveStatus save={held.save} onRetry={held.retrySave} />
                </div>
                <div style={row}>
                    <Button ref={presentRef} appearance="default" text="Present" onClick={onPresent} />
                    {(!sentAt || isChanged) && held.canSend && <Button data-send="" appearance="primary" text={sentAt ? 'Send update' : `Send to ${held.leads.length} leads`} onClick={() => setModal({ type: 'send', back: '[data-send]' })} />}
                </div>
            </div>

            <Section title="Last week’s actions" description={`From ${dateLabel(dateOf(debrief.lastOn))}`}>
                <Card surface="default">
                    <LastWeekList
                        actions={held.lastWeek}
                        isCarried={held.isCarried}
                        onCarry={(action) => {
                            held.carry(action, addDays(debrief.startsAt.slice(0, 10), 7));
                            focusNext.current = find('[data-add-action]');
                        }}
                    />
                </Card>
            </Section>

            <Section title="This week’s agenda" actions={<Button data-add-point="" appearance="default" text="Add a talking point" onClick={() => setModal({ type: 'point', back: '[data-add-point]' })} />}>
                {agenda.length === 0 ? (
                    <EmptyState spacing="compact" header="No talking points yet" description="Add your own, or take one of the suggestions below." />
                ) : (
                    <ul style={LIST}>
                        {agenda.map((point) => (
                            <li key={point.id}>
                                <PointCard
                                    point={point}
                                    onEdit={() => setModal({ type: 'point', point, back: `[data-point="${point.id}"] button` })}
                                    onRemove={leaving(() => held.removePoint(point), '[data-add-point]')}
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </Section>

            {suggested.length > 0 && (
                <Section title="Suggested talking points">
                    <ul style={LIST}>
                        {suggested.map((point) => (
                            <li key={point.id}>
                                <PointCard
                                    point={point}
                                    isSuggested
                                    onAdd={leaving(() => held.promote(point), `[data-point="${point.id}"] button`)}
                                    onDismiss={leaving(() => held.dismiss(point), '[data-add-point]')}
                                />
                            </li>
                        ))}
                    </ul>
                </Section>
            )}

            <Section title="New actions" actions={<Button data-add-action="" appearance="default" text="Add an action" onClick={() => setModal({ type: 'action', back: '[data-add-action]' })} />}>
                {actions.length === 0 ? (
                    <EmptyState spacing="compact" header="No actions yet" description="Give each lead one thing to try before the next debrief." />
                ) : (
                    <Card surface="default">
                        <ActionsByLead
                            actions={actions}
                            leads={held.leads}
                            onEdit={(action) => setModal({ type: 'action', action, back: `[data-action="${action.id}"] button` })}
                            onRemove={(action) => leaving(() => held.removeAction(action), '[data-add-action]')()}
                        />
                    </Card>
                )}
            </Section>

            {modal?.type === 'point' && (
                <PointModal
                    point={modal.point}
                    onSave={(text) => {
                        if (modal.point) held.editPoint(modal.point.id, text);
                        else held.addPoint(text);
                        close();
                    }}
                    onClose={() => close()}
                />
            )}
            {modal?.type === 'action' && (
                <ActionModal
                    action={modal.action}
                    leads={held.leads}
                    now={held.now}
                    onSave={(action) => {
                        if (modal.action) held.editAction(modal.action.id, action);
                        else held.addAction(action);
                        close();
                    }}
                    onClose={() => close()}
                />
            )}
            {modal?.type === 'send' && <SendDebriefModal held={held} onClose={() => close()} />}
        </div>
    );
};

DebriefView.propTypes = {
    /** What `useDebrief` returns, kept by the page. */
    held: PropTypes.object.isRequired,
    /** The Modal open at first. */
    defaultModal: PropTypes.oneOf(['point', 'action', 'send']),
    /** Starts presenting. */
    onPresent: PropTypes.func,
    /** The Present button, for focus to come back to. */
    presentRef: PropTypes.object,
    /** Whether it is ready, on its way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after it failed to load. */
    onRetry: PropTypes.func,
};

export default DebriefView;
