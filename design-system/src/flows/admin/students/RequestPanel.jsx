import React, { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    CheckboxGroup,
    Facts,
    HeadingContextProvider,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    RadioGroup,
    SectionMessage,
    Select,
    StaticTable,
    StatusTag,
    TextArea,
    VisuallyHidden,
    useBlockedSubmit,
} from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { dateLabel, dateOf } from '../../toolkit/sessions/slotDates.js';
import { momentOf } from '../sessions/escalationModel.js';
import { column, PanelSteps, row, subtle } from '../sessions/panelPieces.jsx';
import { GROUPS } from './studentFixtures.js';
import {
    aboutOf,
    classOf,
    classOptions,
    classWords,
    combined,
    count,
    findStudent,
    isPending,
    looksBroken,
    readUpdate,
    schoolOf,
    sentWord,
    staleOf,
    teachersClass,
    toldHow,
    TYPES,
} from './studentModel.js';

const Note = ({ children }) => <p className="body-sm" style={{ margin: 0, ...subtle }}>{children}</p>;

Note.propTypes = { children: PropTypes.node };

/** What a move, a leaving or a removal changes, before and after. */
const ChangeFacts = ({ request, student, now }) => {
    if (request.type === 'move') {
        return (
            <>
                <Facts
                    items={[
                        { label: 'Now', value: classWords(student.classId) },
                        { label: 'After', value: classWords(request.toClassId) },
                        { label: 'Starts', value: isPending(request.on, now) ? dateLabel(dateOf(request.on)) : 'As soon as you approve' },
                    ]}
                />
                <Note>{`${count(student.sessions, 'session')} and ${count(student.notes, 'note')} go with ${student.name.split(' ')[0]}. The group stays ${student.group ?? 'empty'}.`}</Note>
            </>
        );
    }
    return (
        <>
            <Facts
                items={[
                    { label: 'Class', value: classWords(student.classId) },
                    { label: 'Last session', value: student.lastSession ? sentWord(student.lastSession, now) : 'None yet' },
                    { label: 'After', value: request.type === 'left' ? 'Left the school' : 'Off the roster' },
                ]}
            />
            <Note>{`Tutors stop seeing ${student.name.split(' ')[0]} in their sessions. ${count(student.sessions, 'session')} and ${count(student.notes, 'note')} are kept.`}</Note>
        </>
    );
};

ChangeFacts.propTypes = { request: PropTypes.object.isRequired, student: PropTypes.object.isRequired, now: PropTypes.string.isRequired };

const NONE = 'None';

/** Two records side by side, then which one stays and what it ends up with. */
const Duplicate = ({ request, first, second, draft, onDraft, now }) => {
    const keepId = draft.keepId ?? first.id;
    const kept = keepId === first.id ? first : second;
    const result = combined(kept, kept === first ? second : first);
    const lines = [
        ['School ID', (s) => s.schoolId ?? NONE],
        ['Grade', (s) => s.grade ?? NONE],
        ['Teacher', (s) => classOf(s.classId)?.teacher],
        ['Group', (s) => s.group ?? NONE],
        ['Tutors', (s) => s.tutors.join(', ') || NONE],
        ['Sessions', (s) => String(s.sessions)],
        ['Notes', (s) => String(s.notes)],
        ['Last session', (s) => (s.lastSession ? sentWord(s.lastSession, now) : NONE)],
        ['Added', (s) => (s.addedBy ? `In session, ${s.addedBy}` : 'By the school')],
    ];
    const isBlocked = Boolean(first.schoolId && second.schoolId);
    return (
        <>
            <StaticTable
                headers={[{ text: <VisuallyHidden>Detail</VisuallyHidden>, width: '32%' }, first.name, second.name]}
                rows={lines.map(([label, read]) => [label, { content: read(first), overflow: 'wrap' }, { content: read(second), overflow: 'wrap' }])}
                size={32}
            />
            <Note>{request.why}</Note>
            {isBlocked ? (
                <SectionMessage appearance="warning" title="Each has its own school ID" headingLevel={3} dismissible={false}>
                    One of them is wrong, and only the data team can see which. They get both records by email.
                </SectionMessage>
            ) : (
                <>
                    <RadioGroup
                        legend="Which record stays?"
                        options={[first, second].map((s) => ({ value: s.id, label: s.name, description: s.schoolId ? `School ID ${s.schoolId}` : 'No school ID' }))}
                        value={keepId}
                        onValueChange={(next) => onDraft({ keepId: next })}
                    />
                    <div role="status" style={column('0')}>
                        <Note>
                            {`${kept.name} ends up with ${count(result.sessions, 'session')} and ${count(result.notes, 'note')}, in ${teachersClass(result.classId)}${result.group ? `, ${result.group}` : ''}, ${result.schoolId ? `school ID ${result.schoolId}` : 'no school ID'}. The other record goes away.`}
                        </Note>
                    </div>
                </>
            )}
        </>
    );
};

Duplicate.propTypes = {
    request: PropTypes.object.isRequired,
    first: PropTypes.object.isRequired,
    second: PropTypes.object.isRequired,
    draft: PropTypes.object.isRequired,
    onDraft: PropTypes.func.isRequired,
    now: PropTypes.string.isRequired,
};

const KINDS = [['joins', 'Join'], ['moves', 'Move'], ['leaves', 'Leave']];

/** The changes a school update starts with: all of them, less any that go against a decision, or every leaving when the file looks broken. */
export const startsWith = (request, items) => items
    .filter((item) => !item.against && !(looksBroken(request) && item.kind === 'leaves'))
    .map(({ id }) => id);

/** What the school sent, a change at a time: each can be left out, and one that may be someone PLUS has asks which. */
const Update = ({ request, items, include, matches, showErrors, onDraft }) => {
    if (items.length === 0) return <Note>PLUS already shows everything in this update.</Note>;
    const leaving = request.changes.filter(({ kind }) => kind === 'leaves').length;
    const optionOf = (item) => ({
        value: item.id,
        label: item.name,
        description: [
            item.line,
            item.settles && `Also approves ${item.settles.from}’s request`,
            item.against && `${item.against}, so this starts left out`,
        ].filter(Boolean).join('. '),
        reveal: item.match ? (
            <RadioGroup
                legend={`Is this the ${item.match.name} in PLUS?`}
                options={[
                    { value: 'same', label: 'Same student', description: `${classOf(item.match.classId).teacher}, ${count(item.match.sessions, 'session')}${item.match.addedInSession ? ', added in session' : ''}` },
                    { value: 'new', label: 'Someone else', description: 'Adds a new student' },
                ]}
                value={matches[item.id] ?? null}
                onValueChange={(value) => onDraft({ matches: { ...matches, [item.id]: value } })}
                error={showErrors && !matches[item.id] ? 'Say if they are the same student' : undefined}
            />
        ) : undefined,
    });
    return (
        <>
            {looksBroken(request) && (
                <SectionMessage appearance="warning" title={`This takes off ${leaving} of ${request.rosterSize} students`} headingLevel={3} dismissible={false}>
                    A school file with rows missing looks like this. They start left out: check with the school first.
                </SectionMessage>
            )}
            {KINDS.map(([kind, word], index) => {
                const group = items.filter((item) => item.kind === kind);
                if (group.length === 0) return null;
                const isFirst = KINDS.findIndex(([k]) => items.some((item) => item.kind === k)) === index;
                return (
                    <CheckboxGroup
                        key={kind}
                        legend={`${word} (${group.length})`}
                        options={group.map(optionOf)}
                        value={include.filter((id) => group.some((item) => item.id === id))}
                        onValueChange={(next) => onDraft({ include: [...include.filter((id) => !group.some((item) => item.id === id)), ...next] })}
                        error={showErrors && include.length === 0 && isFirst ? 'Pick a change to apply, or skip the update' : undefined}
                    />
                );
            })}
            <Note>What you leave out stays as it is in PLUS.</Note>
        </>
    );
};

Update.propTypes = {
    request: PropTypes.object.isRequired,
    items: PropTypes.arrayOf(PropTypes.object).isRequired,
    include: PropTypes.arrayOf(PropTypes.string).isRequired,
    matches: PropTypes.objectOf(PropTypes.string).isRequired,
    showErrors: PropTypes.bool,
    onDraft: PropTypes.func.isRequired,
};

/**
 * One roster request: who asked and why, what changes if it is approved, and
 * the two answers. Nothing is saved until one is pressed. Declining asks for a
 * reason, which the person who asked reads.
 */
const RequestPanel = ({ request, students, open = [], standing = [], asked = {}, now, draft, onDraft, onDecide, onAskTeacher, onFindOrAdd, onPrevious, onNext, onClose }) => {
    const id = useId();
    const formRef = useRef(null);
    const [missedFor, setMissedFor] = useState(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const { type } = request;
    const student = findStudent(students, request.studentId);
    const other = request.otherId ? findStudent(students, request.otherId) : null;
    const about = aboutOf(request, students);
    const stale = staleOf(request, students);
    const isMissed = missedFor === request.id;
    const canDecline = ['move', 'left', 'remove', 'missing'].includes(type) && !stale;
    const isDeclining = canDecline && draft.isDeclining;

    const items = type === 'school-update' ? readUpdate(request, students, open, standing) : [];
    const include = (draft.include ?? startsWith(request, items)).filter((itemId) => items.some((item) => item.id === itemId));
    const matches = draft.matches ?? {};
    const classId = draft.classId ?? (type === 'details' ? student?.classId : null);
    const group = draft.group ?? student?.group ?? null;
    const asksClassId = request.maybeClassId ?? student?.classId;

    // Opening the reason puts the cursor in it; going back puts it on Decline, which asked.
    const wasDeclining = useRef(isDeclining);
    useEffect(() => {
        if (wasDeclining.current === isDeclining) return;
        wasDeclining.current = isDeclining;
        document.getElementById(isDeclining ? `${id}-reason` : `${id}-decline`)?.focus();
    }, [isDeclining, id]);

    const blocked = () => {
        setMissedFor(request.id);
        showFirstField();
    };
    const guarded = (isReady, choice) => (event) => {
        if (isSecondHalf(event)) return;
        if (!isReady) blocked();
        else onDecide(choice);
    };

    const actionsFor = () => {
        if (stale) return [{ text: 'Close request', primary: true, onClick: guarded(true, { outcome: 'closed' }), says: 'Closes the request\nChanges nothing on the roster' }];
        if (isDeclining) {
            return [
                { text: 'Go back', onClick: () => onDraft({ isDeclining: false }) },
                { text: 'Decline request', primary: true, onClick: guarded(Boolean(draft.reason.trim()), { outcome: 'declined', reason: draft.reason.trim() }), says: `Declines the request for ${about}\n${request.from} reads your reason` },
            ];
        }
        switch (type) {
            case 'duplicate': {
                if (student.schoolId && other.schoolId) {
                    return [
                        { text: 'Keep separate', onClick: guarded(true, { outcome: 'kept-separate' }), says: 'Keeps both records' },
                        { text: 'Email data team', primary: true, onClick: guarded(true, { outcome: 'data-team' }), says: 'Emails both records to the data team' },
                    ];
                }
                return [
                    { text: 'Keep separate', onClick: guarded(true, { outcome: 'kept-separate' }), says: 'Keeps both records' },
                    { text: 'Combine', primary: true, onClick: guarded(true, { outcome: 'merged', keepId: draft.keepId ?? student.id }), says: `Combines two records of ${student.name}\nYou can undo this for 14 days` },
                ];
            }
            case 'details':
                return [{ text: 'Save details', primary: true, onClick: guarded(Boolean(classId && group), { outcome: 'details-added', classId, group }), says: `Saves ${student.name}’s class and group` }];
            case 'confirm':
                return [{ text: 'Confirm class', primary: true, onClick: guarded(Boolean(classId), { outcome: 'class-confirmed', classId }), says: `Puts ${student.name} in ${classId ? teachersClass(classId) : 'the class you pick'}` }];
            case 'name':
                return [
                    { text: 'Use legal name', onClick: guarded(true, { outcome: 'name-reverted' }), says: `Shows ${student.legalName} again` },
                    { text: `Keep ${student.name.split(' ')[0]}`, primary: true, onClick: guarded(true, { outcome: 'name-kept' }), says: `Keeps the name ${student.name}` },
                ];
            case 'missing':
                return [
                    { text: 'Decline', id: `${id}-decline`, onClick: () => onDraft({ isDeclining: true }) },
                    { text: 'Find or add', primary: true, onClick: () => onFindOrAdd?.() },
                ];
            case 'note':
                return [{ text: 'Mark as read', primary: true, onClick: guarded(true, { outcome: 'closed' }), says: `Closes ${request.from}’s note` }];
            case 'school-update': {
                const skip = { text: 'Skip update', onClick: guarded(true, { outcome: 'skipped' }), says: `Skips ${request.school}’s update\nThe roster stays as it is` };
                if (items.length === 0) return [{ ...skip, text: 'Close update', primary: true }];
                const isReady = include.length > 0 && items.every((item) => !item.match || !include.includes(item.id) || matches[item.id]);
                const answers = Object.fromEntries(items.filter((item) => item.match && matches[item.id] === 'same').map((item) => [item.id, { same: true, studentId: item.match.id }]));
                return [skip, {
                    text: include.length > 0 ? `Apply ${count(include.length, 'change')}` : 'Apply',
                    primary: true,
                    onClick: guarded(isReady, { outcome: 'applied', include, matches: answers }),
                    says: `Applies ${count(include.length, 'change')} to ${request.school}’s roster\nYou can undo this for 14 days`,
                }];
            }
            default:
                return [
                    { text: 'Decline', id: `${id}-decline`, onClick: () => onDraft({ isDeclining: true }) },
                    { text: 'Approve', primary: true, onClick: guarded(true, { outcome: 'approved' }), says: `Approves: ${TYPES[type]}, ${student.name}\n${toldHow(request)}` },
                ];
        }
    };

    const content = () => {
        if (stale) return <SectionMessage title={stale} headingLevel={3} dismissible={false}>Nothing is left to change here.</SectionMessage>;
        switch (type) {
            case 'duplicate': return <Duplicate request={request} first={student} second={other} draft={draft} onDraft={onDraft} now={now} />;
            case 'school-update': return <Update request={request} items={items} include={include} matches={matches} showErrors={isMissed} onDraft={onDraft} />;
            case 'note': return <Note>{`Sent with the roster check for ${classWords(request.classId)}. To answer, write to ${classOf(request.classId).email}.`}</Note>;
            case 'missing': return (
                <>
                    <Facts items={[{ label: 'Class', value: classWords(request.classId) }, { label: 'School', value: classOf(request.classId).school }]} />
                    <Note>Look for them first: they may be in PLUS with another teacher or at another school.</Note>
                </>
            );
            case 'name': return (
                <>
                    <Facts items={[{ label: 'Shows as', value: student.name }, { label: 'Legal name', value: student.legalName }, { label: 'School ID', value: student.schoolId ?? 'Not given yet' }]} />
                    <Note>The name already shows to tutors. The legal name stays on the record either way.</Note>
                </>
            );
            case 'details': return (
                <>
                    <Select
                        label="Teacher"
                        options={classOptions(schoolOf(student))}
                        value={classId}
                        onValueChange={(value) => onDraft({ classId: value })}
                        isSearchable={false}
                        clearable={false}
                        caption="The grade follows the teacher’s class"
                    />
                    <Select
                        label="Group"
                        options={GROUPS.map((value) => ({ value, label: value }))}
                        value={group}
                        placeholder="Pick a group"
                        onValueChange={(value) => onDraft({ group: value })}
                        isSearchable={false}
                        clearable={false}
                        invalid={isMissed && !group}
                        errorMessage="Pick a group for this student"
                    />
                </>
            );
            case 'confirm': return (
                <>
                    <RadioGroup
                        legend={`Which class is ${student.name.split(' ')[0]} in?`}
                        options={classOptions(schoolOf(student)).map((option) => ({
                            ...option,
                            description: { [student.classId]: 'On the roster now', [request.maybeClassId]: `What ${request.from.split(' ')[0]} heard` }[option.value],
                        }))}
                        value={classId}
                        onValueChange={(value) => onDraft({ classId: value })}
                        error={isMissed && !classId ? 'Pick the class' : undefined}
                    />
                    {asked[asksClassId] ? (
                        <Note>{`Emailed ${classOf(asksClassId).teacher} ${sentWord(asked[asksClassId], now).toLowerCase()} to check. This stays here until you pick a class.`}</Note>
                    ) : (
                        <div>
                            <Button
                                appearance="default"
                                iconBefore="envelope"
                                text={`Email ${classOf(asksClassId).teacher} to check`}
                                onClick={() => onAskTeacher?.(asksClassId)}
                                data-agent-confirm={`Emails ${classOf(asksClassId).teacher} a link to check the roster\nSends to ${classOf(asksClassId).email}`}
                            />
                        </div>
                    )}
                </>
            );
            default: return <ChangeFacts request={request} student={student} now={now} />;
        }
    };

    return (
        // The Panel floats outside the page's heading outline: its title opens at h2.
        <HeadingContextProvider value={2}>
            <PanelContainer data-request-panel="">
                <PanelHeader title={about} actions={<PanelCloseAction onClick={onClose} />} />
                <PanelBody>
                    <div ref={formRef} style={column('var(--stack-xl)')}>
                        <div style={column()}>
                            <div style={row}><StatusTag>{TYPES[type]}</StatusTag></div>
                            <span className="body-sm" style={subtle}>
                                {`From ${type === 'school-update' ? 'the school system' : `${request.from}, ${request.role}`} · ${momentOf(request.sentAt)}`}
                            </span>
                            {request.note && <p className="body-default" style={{ margin: 0 }}>{`“${request.note}”`}</p>}
                        </div>
                        <div key={request.id} style={column('var(--stack-lg)')}>{content()}</div>
                        {isDeclining && (
                            <TextArea
                                id={`${id}-reason`}
                                label="Why not?"
                                caption={toldHow(request).replace(' sees it ', ' reads this ')}
                                value={draft.reason}
                                onValueChange={(reason) => onDraft({ reason })}
                                invalid={isMissed && !draft.reason.trim()}
                                errorMessage="Write why, so they know what to do next"
                            />
                        )}
                    </div>
                </PanelBody>
                <PanelFooter>
                    <div style={{ ...row, flexWrap: 'wrap', justifyContent: 'space-between', inlineSize: '100%' }}>
                        <PanelSteps noun="request" onPrevious={onPrevious} onNext={onNext} />
                        <div style={row}>
                            {actionsFor().map(({ text, primary, onClick, says, id: buttonId }) => (
                                <Button key={text} id={buttonId} appearance={primary ? 'primary' : 'default'} text={text} onClick={onClick} data-agent-confirm={says} />
                            ))}
                        </div>
                    </div>
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

RequestPanel.propTypes = {
    /** One of `REQUESTS`. */
    request: PropTypes.object.isRequired,
    /** Every student as they are now. */
    students: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** Every request that waits: a school update can answer one. */
    open: PropTypes.arrayOf(PropTypes.object),
    /** Every decision that stands: a school update can go against one. */
    standing: PropTypes.arrayOf(PropTypes.object),
    /** The rosters emailed to their teacher, by class id, with when. */
    asked: PropTypes.objectOf(PropTypes.string),
    now: PropTypes.string.isRequired,
    /** What was picked and written so far: `isDeclining`, `reason`, and the type's own answers. */
    draft: PropTypes.object.isRequired,
    onDraft: PropTypes.func.isRequired,
    /** Called with the decision: its `outcome` and what goes with it. */
    onDecide: PropTypes.func.isRequired,
    /** Called with a class id when its roster is to be emailed to its teacher. */
    onAskTeacher: PropTypes.func,
    /** Called when a missing student is to be looked for and added. */
    onFindOrAdd: PropTypes.func,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};

export default RequestPanel;
