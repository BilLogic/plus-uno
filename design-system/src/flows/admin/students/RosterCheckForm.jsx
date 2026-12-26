import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, EmptyState, Illustration, Section, SectionMessage, Select, Skeleton, TextArea } from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { column, subtle } from '../sessions/panelPieces.jsx';
import { LoadFailed } from '../sessions/tableStates.jsx';
import { count } from './studentModel.js';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Empty', 'Loading', 'Errors', 'Common actions'];

const FINE = 'fine';

export const ISSUES = [
    { value: FINE, label: 'No issue' },
    { value: 'other-class', label: 'In a different class' },
    { value: 'left', label: 'Left the school' },
    { value: 'twice', label: 'Listed twice' },
    { value: 'name', label: 'Name is wrong' },
    { value: 'unknown', label: 'I don’t know this student' },
];

const namesIn = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);

/**
 * What a teacher gets from the link in their email: their roster as PLUS has
 * it, every student starting at No issue, so a right roster takes one press.
 * It changes nothing by itself. What they mark becomes a roster request for a
 * supervisor, and the form says who decides and where the teacher hears.
 */
const RosterCheckForm = ({ roster, students = [], supervisor, status = 'ready', onSend, onRetry, defaultAnswers = {}, defaultMissing = '', defaultFailed = false, defaultSent = false }) => {
    const [answers, setAnswers] = useState(defaultAnswers);
    const [missing, setMissing] = useState(defaultMissing);
    const [more, setMore] = useState('');
    const [isSending, setSending] = useState(false);
    const [hasFailed, setFailed] = useState(defaultFailed);
    const [sent, setSent] = useState(defaultSent ? { reported: 2 } : null);
    const sending = useRef(false);
    const doneRef = useRef(null);
    useEffect(() => {
        if (sent && !defaultSent) doneRef.current?.focus();
    }, [sent, defaultSent]);

    const marked = students.filter((s) => (answers[s.id] ?? FINE) !== FINE);
    const added = namesIn(missing);
    const reported = marked.length + added.length + (more.trim() ? 1 : 0);

    const send = async (event) => {
        if (isSecondHalf(event) || sending.current) return;
        sending.current = true;
        setSending(true);
        setFailed(false);
        try {
            await onSend?.({
                classId: roster.id,
                issues: marked.map((s) => ({ studentId: s.id, issue: answers[s.id] })),
                missing: added,
                more: more.trim(),
            });
            setSent({ reported });
        } catch (error) {
            setFailed(true);
            reportError(error);
        } finally {
            sending.current = false;
            setSending(false);
        }
    };

    if (sent) {
        return (
            <div data-testid="roster-check-form" ref={doneRef} tabIndex={-1} style={{ outline: 'none' }}>
                <EmptyState
                    image={<Illustration scene="all-caught-up" size={160} />}
                    header={sent.reported > 0 ? 'Thanks, we have it' : 'Thanks for checking'}
                    description={sent.reported > 0
                        ? `${supervisor} reviews ${count(sent.reported, 'note')} this week. Changes show in your Weekly Class Report.`
                        : 'Your roster is marked as right. Nothing changes.'}
                    secondaryAction={<Button appearance="default" text="Change my answers" onClick={() => setSent(null)} />}
                />
            </div>
        );
    }

    if (status === 'expired') {
        return (
            <div data-testid="roster-check-form">
                <EmptyState
                    icon="link-slash"
                    header="This link no longer works"
                    description={`Links to a roster stop working after 14 days, to keep students’ names private. Ask ${supervisor} for a new one.`}
                />
            </div>
        );
    }

    if (status === 'error') return <div data-testid="roster-check-form"><LoadFailed what="Your roster" onRetry={onRetry} /></div>;

    return (
        <div data-testid="roster-check-form" style={{ ...column('var(--page-stack-md)'), maxInlineSize: 'calc(var(--width-500) * 8)' }}>
            <Section title={status === 'loading' ? 'Your students' : `Your students (${students.length})`} description="Leave anyone who is right at No issue.">
                {status === 'loading' ? (
                    <div role="status" aria-label="Loading your roster" style={column('var(--stack-lg)')}>
                        {[0, 1, 2, 3].map((n) => <Skeleton key={n} shape="text" width="80%" />)}
                    </div>
                ) : students.length === 0 ? (
                    <EmptyState spacing="compact" header="No one is on your roster yet" description="List your students below, and we add them." />
                ) : (
                    <ul style={{ ...column('var(--stack-md)'), margin: 0, padding: 0, listStyle: 'none' }}>
                        {students.map((s) => (
                            <li key={s.id} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--inline-lg)', alignItems: 'center' }}>
                                <span style={column('0')}>
                                    <span className="body-default">{s.name}</span>
                                    {s.legalName && <span className="body-sm" style={subtle}>{`Legal name ${s.legalName}`}</span>}
                                </span>
                                <Select
                                    aria-label={`${s.name}: anything wrong?`}
                                    options={ISSUES}
                                    value={answers[s.id] ?? FINE}
                                    onValueChange={(value) => setAnswers((prev) => ({ ...prev, [s.id]: value }))}
                                    isSearchable={false}
                                    clearable={false}
                                    spacing="compact"
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </Section>
            {status === 'ready' && (
                <>
                    <Section title="Anything missing?">
                        <div style={column('var(--stack-lg)')}>
                            <TextArea
                                label="Students in your class who are not listed"
                                labelMarker="optional"
                                caption="One name on each line"
                                value={missing}
                                onValueChange={setMissing}
                            />
                            <TextArea label="Anything else?" labelMarker="optional" value={more} onValueChange={setMore} />
                        </div>
                    </Section>
                    {hasFailed && (
                        <SectionMessage appearance="danger" title="Your answers didn’t send" dismissible={false}>
                            They are still here. Check your connection, then try again.
                        </SectionMessage>
                    )}
                    <div style={column()}>
                        <div>
                            <Button
                                appearance="primary"
                                text={hasFailed ? 'Try again' : reported > 0 ? `Send ${count(reported, 'note')}` : 'Roster is right'}
                                isLoading={isSending}
                                onClick={send}
                                data-agent-confirm={reported > 0 ? `Sends ${count(reported, 'note')} to ${supervisor}` : 'Tells PLUS the roster is right'}
                            />
                        </div>
                        <span className="body-sm" style={subtle}>{`${supervisor} reads what you send. Nothing changes on the roster until then.`}</span>
                    </div>
                </>
            )}
        </div>
    );
};

RosterCheckForm.propTypes = {
    /** The class, one of `CLASSES`. */
    roster: PropTypes.object.isRequired,
    /** The students PLUS has in it. */
    students: PropTypes.arrayOf(PropTypes.object),
    /** Who reads what is sent. */
    supervisor: PropTypes.string.isRequired,
    /** Whether the roster is ready, on its way, failed to load, or its link ran out. */
    status: PropTypes.oneOf(['ready', 'loading', 'error', 'expired']),
    /** Called with `{ classId, issues, missing, more }`. A promise that fails keeps the answers and says so. */
    onSend: PropTypes.func,
    /** Called when Try again is pressed after the roster failed to load. */
    onRetry: PropTypes.func,
    /** The issue each student starts at, by id. */
    defaultAnswers: PropTypes.objectOf(PropTypes.string),
    /** Names listed as missing at first, one on each line. */
    defaultMissing: PropTypes.string,
    /** Opens saying the last send failed. */
    defaultFailed: PropTypes.bool,
    /** Opens on what a teacher sees once it is sent. */
    defaultSent: PropTypes.bool,
};

export default RosterCheckForm;
