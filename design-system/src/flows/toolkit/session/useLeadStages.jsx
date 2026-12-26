import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Card, Facts, PageHeader, PanelOverlay, Popup, Section, SectionMessage, Skeleton, TextArea } from '@/components';

import { LEAD_ZOOM_STEPS } from '../fixtures.js';
import { OverFrame } from '../../shared/FrameOverlay.jsx';
import AddTutorModalLeadTutor from './AddTutorModalLeadTutor.jsx';
import AssignmentsSection from './AssignmentsSection.jsx';
import ChecklistRow from './ChecklistRow.jsx';
import RosterSectionLeadTutor from './RosterSectionLeadTutor.jsx';
import RequestTutorsPanelLeadTutor from './RequestTutorsPanelLeadTutor.jsx';
import { assignmentsText, countOf, firstRooms, groupsOf, isHere, listOf, overLimit, settleRooms, shareOut, shortNameOf, takersOf } from './assignments.js';
import { closingTimes, isOpenRequest, REQUEST_CHANNEL } from './requestTutors.js';

const NONE = [];
const stack = (gap) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gap})` });

/**
 * What the lead changed, over what the session says. A change is kept with
 * the value it was made over (`base`), and holds only while the session still
 * says that: once someone else changes the same thing, theirs is the later
 * one, and it shows.
 */
const holds = (change, said) => Boolean(change) && JSON.stringify(change.base ?? null) === JSON.stringify(said ?? null);
const over = (change, said) => (holds(change, said) ? change.value : said);

/** A save that fails is kept in `store.saves`, and its Flag tells it, with Try again. */
const toldByFlag = () => null;

/** What a lead needs to open the room, behind View session info. */
const SessionInfo = ({ session, hostKey }) => (
    <Popup trigger={<Button text="View session info" />} placement="bottom-end" title="Session info">
        <Facts
            items={[
                { label: 'School', value: session.school },
                { label: 'Teacher', value: session.teacher },
                { label: 'Time', value: session.time },
                { label: 'Host key', value: hostKey ?? 'Not set. Ask your supervisor.' },
            ]}
        />
    </Popup>
);

SessionInfo.propTypes = {
    session: PropTypes.shape({ school: PropTypes.string, teacher: PropTypes.string, time: PropTypes.string }).isRequired,
    hostKey: PropTypes.string,
};

/** A lead's stage title row: the title, and the stage's own actions beside it, or under it where two don't fit (`isStacked`). */
const LeadHeader = ({ title, isStacked = false, children }) => {
    const actions = children ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--inline-md)' }}>{children}</div> : undefined;
    return <PageHeader title={title} actions={isStacked ? undefined : actions} bottomBar={isStacked ? actions : undefined} />;
};

LeadHeader.propTypes = { title: PropTypes.string.isRequired, isStacked: PropTypes.bool, children: PropTypes.node };

const copyText = async (text) => {
    if (!navigator.clipboard?.writeText) throw new Error('No clipboard');
    await navigator.clipboard.writeText(text);
};

/**
 * Then in Zoom: what the lead does with the breakout rooms, once it is set
 * who works with whom. Copy assignments puts each tutor's rooms and students
 * on the clipboard for the Zoom chat; a browser that refuses gets the text to
 * select by hand.
 */
const ZoomSteps = ({ rooms, spare, checked, onCheck, text, isStale, onCopied }) => {
    const ids = useId();
    const byHand = useRef(null);
    const [isRefused, setRefused] = useState(false);
    const copy = async () => {
        try {
            await copyText(text);
        } catch {
            setRefused(true);
            return;
        }
        setRefused(false);
        onCopied();
    };
    useEffect(() => {
        const field = isRefused ? byHand.current?.querySelector('textarea') : null;
        field?.focus();
        field?.select();
    }, [isRefused]);
    const subs = {
        'zoom-rooms': rooms === null ? 'The number of rooms shows once a tutor is here' : `${rooms} rooms: one for each student, and ${spare} spare`,
        'zoom-ranges': isStale ? 'Assignments changed since you copied them. Copy and send them again.' : undefined,
    };
    return (
        <Section title="Then in Zoom" named actions={text ? <Button text="Copy assignments" onClick={copy} /> : undefined}>
            <div style={stack('--stack-lg')}>
                {isRefused ? (
                    <div ref={byHand} style={stack('--stack-md')}>
                        <SectionMessage appearance="warning" title="Your browser didn’t allow copying" onDismiss={() => setRefused(false)}>
                            Copy the text below yourself, then paste it in the Zoom chat.
                        </SectionMessage>
                        <TextArea id={`${ids}-text`} label="Assignments to copy" value={text} readOnly rows={8} />
                    </div>
                ) : null}
                <div style={stack('--stack-sm')}>
                    {LEAD_ZOOM_STEPS.map((step) => (
                        <ChecklistRow
                            key={step.id}
                            id={`${ids}-${step.id}`}
                            text={step.text}
                            sub={subs[step.id]}
                            checked={Boolean(checked[step.id])}
                            onChange={(next) => onCheck(step.id, next)}
                        />
                    ))}
                </div>
            </div>
        </Section>
    );
};

ZoomSteps.propTypes = {
    /** How many to create; null while no tutor is here, since spare rooms go by how many come. */
    rooms: PropTypes.number,
    spare: PropTypes.number.isRequired,
    checked: PropTypes.objectOf(PropTypes.bool).isRequired,
    onCheck: PropTypes.func.isRequired,
    /** What Copy assignments copies; null while no student has a tutor, and then there is no button. */
    text: PropTypes.string,
    /** Whether assignments changed since they were last copied. */
    isStale: PropTypes.bool,
    onCopied: PropTypes.func.isRequired,
};

/** Placeholder cards while the session's people load. */
const LoadingPeople = () => (
    <div role="status" aria-label="Loading tutors and students…" style={stack('--stack-lg')}>
        {[0, 1].map((n) => (
            <Card key={n} surface="default">
                <div style={stack('--stack-md')}>
                    <Skeleton shape="text" width="var(--width-1400)" />
                    <Skeleton shape="text" />
                    <Skeleton shape="text" />
                </div>
            </Card>
        ))}
    </div>
);

/**
 * What only the tutor who leads a session has: Roster, where they mark the
 * tutors, and Assignments, where they set who works with whom, with Request
 * tutors reachable from both. It draws those stages' title row, footer action
 * and content, and keeps the lead's changes with the session (`updateLead`),
 * so leaving and coming back finds them. Every change shows at once, saves on
 * its own, and one that fails says so with Try again.
 *
 * Add tutor puts one who joined but isn't in the list on the session, marked
 * Present and with nobody yet; the lead gives them students in Assignments.
 *
 * Marking a tutor Absent moves nobody: their students are counted, and
 * Reassign shares them out in one press, with Undo.
 */
const useLeadStages = ({ lead, session, state, store, now, isPhone, stageId, go, addFlag, focusLater, root }) => {
    const kept = state.lead;
    const { leadTutor, status = 'ready' } = lead ?? {};
    const [isEditing, setEditing] = useState(false);
    const [requesting, setRequesting] = useState(false);
    const [layer, setLayer] = useState(null);
    const [addTutor, setAddTutor] = useState({ open: false, key: 0 });
    const requestTrigger = useRef(null);
    const update = (next) => store.updateLead(session.id, next);

    // An edit doesn't outlive its stage.
    useEffect(() => { setEditing(false); }, [stageId, session.id]);

    const people = useMemo(() => {
        const known = lead?.tutors ?? NONE;
        // One the lead added shows until the session itself lists them.
        const listed = lead ? [...known, ...(kept.addedTutors ?? NONE).filter((t) => !known.some((k) => k.id === t.id))] : NONE;
        const tutors = listed.map((t) => ({ ...t, attendance: over(kept.tutorAttendance?.[t.id], t.attendance) ?? null }));
        const everyone = leadTutor ? [...tutors, leadTutor] : tutors;
        const nameOf = (id) => {
            const tutor = everyone.find((t) => t.id === id);
            return tutor ? shortNameOf(tutor, everyone) : null;
        };
        const assigned = {};
        // A student the lead added is theirs until they move them.
        const added = lead ? state.added.map((a) => a.student).filter((s) => !lead.students.some((known) => known.id === s.id)) : NONE;
        const said = { ...Object.fromEntries(added.map((s) => [s.id, leadTutor?.id ?? null])), ...lead?.assigned };
        const students = [...(lead?.students ?? NONE), ...added].map((student) => {
            const saidNow = said[student.id] ?? null;
            const move = kept.moves?.[student.id];
            assigned[student.id] = over(move, saidNow);
            const moved = {};
            const theirs = lead.moves?.[student.id];
            const from = move && assigned[student.id] === move.value && move.from !== move.value ? nameOf(move.from) : null;
            if (from) moved.moved = { text: `Moved from ${from}`, tip: `You moved ${student.name} here from ${from}.` };
            else if (theirs && !holds(move, saidNow)) moved.moved = { text: `Moved by ${theirs.by} · ${theirs.at}`, tip: `${theirs.by} moved ${student.name} here at ${theirs.at}.` };
            // The lead marks their own students in Work with students; what they mark there counts here.
            return { ...student, attendance: state.recorded[student.id]?.attendance ?? student.attendance ?? null, ...moved };
        });
        const own = leadTutor ? students.filter((s) => assigned[s.id] === leadTutor.id) : NONE;
        return { tutors, students, said, assigned, nameOf, own, ...groupsOf({ tutors, lead: leadTutor, students, assigned }) };
    }, [kept.addedTutors, kept.moves, kept.tutorAttendance, lead, leadTutor, state.added, state.recorded]);
    const { tutors, students, said: saidTutors, assigned, nameOf, own, groups, needing } = people;

    const here = {
        tutors: tutors.filter((t) => isHere(t.attendance)).length,
        allTutors: tutors.length,
        students: students.filter((s) => isHere(s.attendance)).length,
        allStudents: students.length,
    };
    const canReassign = needing.length > 0 && takersOf(groups).length > 0;

    const saveLead = (kind, title, run) => store.saves.save(`${session.id}/lead/${kind}`, run, { sessionId: session.id, kind, title });

    const markTutor = (tutorId, value) => {
        const said = [...lead.tutors, ...(kept.addedTutors ?? NONE)].find((t) => t.id === tutorId);
        update((was) => ({ tutorAttendance: { ...was.tutorAttendance, [tutorId]: { value, base: said.attendance ?? null } } }));
        saveLead(`attendance-${tutorId}`, `${said.name}’s attendance didn’t save`, () => lead.onMarkTutor?.(tutorId, value)).catch(toldByFlag);
    };

    const closeAddTutor = () => setAddTutor((was) => ({ ...was, open: false }));
    const isAddingTutor = useRef(false);
    isAddingTutor.current = addTutor.open;

    /** Takes an added tutor off again. Students given to them since need a tutor. */
    const undoAddTutor = (tutor) => {
        const first = tutor.name.split(' ')[0];
        update((was) => {
            const { [tutor.id]: _marked, ...tutorAttendance } = was.tutorAttendance ?? {};
            return { addedTutors: (was.addedTutors ?? NONE).filter((t) => t.id !== tutor.id), tutorAttendance };
        });
        saveLead(`tutor-${tutor.id}`, `Taking ${first} off this session didn’t save`, () => lead.onRemoveTutor?.(tutor.id)).catch(toldByFlag);
    };

    // They join the end of the list once it is saved. A failure is said in the Modal, and by its Flag once that closes.
    const addOne = ({ id, name, initials, university, email }) => {
        const tutor = { id, name, initials, university, email, attendance: 'Present', isFillIn: true };
        const first = name.split(' ')[0];
        return saveLead(`tutor-${id}`, `${first} wasn’t added to this session`, async () => {
            await lead.onAddTutor?.(id);
            update((was) => ({ addedTutors: [...(was.addedTutors ?? NONE).filter((t) => t.id !== id), tutor] }));
            // Closed while it was being sent: focus is somewhere else by now, and stays there.
            if (isAddingTutor.current) focusLater(() => root.current?.querySelector(`[data-person="${id}"] button`));
            closeAddTutor();
            addFlag({
                key: `tutor-${id}`,
                title: `${first} added`,
                children: `${first} is marked Present, with no students yet. Give them some in Assignments.`,
                undo: () => undoAddTutor(tutor),
                confirm: `Takes ${name} off this session\nIt leaves their schedule`,
            });
        });
    };

    /** Moves students, shows it, and sends every move not yet saved, so a failed one goes with the next. */
    const move = (list) => {
        const made = Object.fromEntries(list.map(({ studentId, tutorId }) => {
            const said = saidTutors[studentId] ?? null;
            const before = kept.moves?.[studentId];
            return [studentId, { value: tutorId, base: said, from: holds(before, said) ? before.from : said, sent: false }];
        }));
        const all = { ...kept.moves, ...made };
        const next = { ...assigned, ...Object.fromEntries(list.map(({ studentId, tutorId }) => [studentId, tutorId])) };
        update((was) => ({ moves: { ...was.moves, ...made }, ...(was.rooms ? { rooms: settleRooms(was.rooms, students, next, needing.filter((s) => !made[s.id])) } : null) }));
        const unsent = Object.entries(all)
            .filter(([studentId, m]) => !m.sent && holds(m, saidTutors[studentId]))
            .map(([studentId, m]) => ({ studentId, tutorId: m.value }));
        saveLead('assignments', 'Assignments didn’t save', async () => {
            await lead.onAssign?.(unsent);
            update((was) => ({
                moves: Object.fromEntries(Object.entries(was.moves).map(([id, m]) => (
                    [id, unsent.some((u) => u.studentId === id && u.tutorId === m.value) ? { ...m, sent: true } : m]
                ))),
            }));
        }).catch(toldByFlag);
    };

    // Undo is pressed after later moves: it reads what stands then, not what stood when it was drawn.
    const latest = useRef(null);
    latest.current = { assigned, move };

    const reassign = () => {
        const shares = shareOut(groups, needing);
        const before = Object.fromEntries(shares.map(({ studentId }) => [studentId, assigned[studentId]]));
        const takers = [...new Set(shares.map((s) => s.tutorId))].map(nameOf);
        move(shares);
        if (stageId !== 'assignments') go('assignments');
        else focusLater(() => root.current?.querySelector('h1'));
        addFlag({
            key: 'reassigned',
            title: `${countOf(shares.length, 'student')} reassigned`,
            children: `Tell ${listOf(takers)} in Zoom that ${takers.length === 1 ? 'their list has' : 'their lists have'} changed.`,
            undo: () => {
                // Only students still where Reassign put them: one moved since stays.
                const back = shares.filter((s) => latest.current.assigned[s.studentId] === s.tutorId);
                if (back.length) latest.current.move(back.map((s) => ({ studentId: s.studentId, tutorId: before[s.studentId] ?? null })));
            },
            confirm: `Moves ${countOf(shares.length, 'student')} back\nChanges ${listOf(takers)}’s student lists`,
        });
    };

    // Rooms are numbered from the lists as they stand until the lead shares them or makes them in Zoom.
    // From then on a room holds, and only a student who is moved gets another.
    const rooms = kept.rooms ? settleRooms(kept.rooms, students, assigned, needing) : firstRooms({ groups, students, assigned });
    // With no tutor here there are no blocks, so there is no number to give and nothing to hold.
    const hasRooms = Object.keys(rooms.blocks).length > 0;
    const checkZoom = (stepId, value) => update((was) => {
        const zoom = { ...was.zoom, [stepId]: value };
        if (stepId !== LEAD_ZOOM_STEPS[0].id) return { zoom };
        return { zoom, rooms: hasRooms && (value || was.confirmed || was.copied) ? rooms : null };
    });
    // A preferred name saved in this session is the one the chat shows.
    const called = groups.map((g) => ({ ...g, students: g.students.map((s) => (state.names[s.id] ? { ...s, name: s.name.replace(/^\S+/, state.names[s.id].name) } : s)) }));
    const text = groups.some((g) => g.students.length) ? assignmentsText({ groups: called, rooms }) : null;
    const copied = () => {
        update(() => ({ copied: text, rooms }));
        addFlag({
            key: 'copied',
            title: 'Assignments copied',
            children: needing.length
                ? `Paste them in the Zoom chat. ${countOf(needing.length, 'student')} without a tutor ${needing.length === 1 ? 'isn’t' : 'aren’t'} in them.`
                : 'Paste them in the Zoom chat.',
        });
    };

    const confirm = () => {
        update(() => ({ confirmed: true, rooms: hasRooms ? rooms : null }));
        saveLead('confirmed', 'Tutors weren’t told assignments are set', () => lead.onConfirmAssignments?.(rooms)).catch(toldByFlag);
        go('work-with-students');
    };

    // Request tutors.
    const request = over(kept.request, lead?.request ?? null);
    const isOpen = isOpenRequest(request, now);
    const times = lead ? closingTimes(session, now) : NONE;
    const canRequest = times.some((t) => !t.disabled);
    const requestKey = `${session.id}/lead/request`;
    const sendRequest = (values) => saveLead('request', 'Your tutor request wasn’t sent', async () => {
        await lead.onRequestTutors?.(values);
        update(() => ({ request: { value: { ...values, filled: isOpen ? request.filled : 0 }, base: lead.request ?? null }, requestDraft: null }));
        setRequesting(false);
        addFlag({
            key: 'requested',
            title: isOpen ? 'Tutor request updated' : 'Tutors requested',
            children: `Posted to ${REQUEST_CHANNEL} in Slack. Tutors who sign up show in Roster.`,
            sound: 'done.sent',
        });
    });
    const openRequest = (event) => {
        requestTrigger.current = event?.currentTarget ?? document.activeElement;
        setRequesting(true);
    };
    const closeRequest = () => {
        setRequesting(false);
        focusLater(() => requestTrigger.current?.isConnected && requestTrigger.current);
    };
    const requestText = isOpen ? `${request.filled} / ${request.count} spots filled` : 'Request tutors';
    const requestButton = canRequest && status === 'ready' ? (
        <Button
            text={requestText}
            aria-expanded={requesting}
            onClick={openRequest}
        />
    ) : null;

    const startEditing = () => {
        setEditing(true);
        focusLater(() => root.current?.querySelector('[data-move]'));
    };
    const stopEditing = () => {
        setEditing(false);
        focusLater(() => root.current?.querySelector('[data-edit-assignments]'));
    };

    if (!lead) return { isLed: false, own: NONE, everyone: NONE };

    let count = null;
    if (status === 'ready') {
        count = (
            <p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                {`${here.students} of ${countOf(here.allStudents, 'student')} here · ${here.tutors} of ${countOf(here.allTutors, 'tutor')} here`}
            </p>
        );
    }

    let needs = null;
    if (needing.length) {
        const without = tutors.filter((t) => t.attendance === 'Absent' && needing.some((s) => assigned[s.id] === t.id)).map((t) => t.name);
        let next = 'Reassign shares them between the tutors who are here, or move them yourself in Assignments.';
        if (!canReassign) next = canRequest ? 'No other tutor is here yet. Request tutors, or take the students yourself in Assignments.' : 'No other tutor is here. Take the students yourself in Assignments.';
        needs = (
            <SectionMessage appearance="warning" title={`${countOf(needing.length, 'student')} ${needing.length === 1 ? 'needs' : 'need'} a tutor`} dismissible={false}>
                {without.length ? `${listOf(without)} ${without.length === 1 ? 'is' : 'are'} absent. ${next}` : next}
            </SectionMessage>
        );
    }

    const limit = lead.studentsPerTutor;
    const full = needing.length ? NONE : overLimit(groups, limit);
    let tooMany = null;
    if (full.length) {
        const everyone = leadTutor ? [...tutors, leadTutor] : tutors;
        const names = full.map((g) => shortNameOf(g.tutor, everyone));
        const isSame = full.length > 1 && full.every((g) => g.count === full[0].count);
        const counts = isSame ? `${listOf(names)} have ${full[0].count} each` : listOf(full.map((g, at) => `${names[at]} has ${g.count}`));
        tooMany = (
            <SectionMessage appearance="warning" title={`More than ${countOf(limit, 'student')} for ${full.length === 1 ? full[0].tutor.name : countOf(full.length, 'tutor')}`} dismissible={false}>
                {`${counts}. ${session.school} plans ${limit} for each tutor. You can go on${canRequest ? ', move a student, or request tutors' : ' or move a student'}.`}
            </SectionMessage>
        );
    }

    let blocked = null;
    if (status === 'loading') blocked = <LoadingPeople />;
    if (status === 'error') {
        blocked = (
            <SectionMessage appearance="danger" title="We couldn’t load this session’s tutors and students" dismissible={false} actions={[{ text: 'Try again', onClick: () => lead.onRetry?.() }]}>
                Check your connection, then Try again.
            </SectionMessage>
        );
    }

    const reassignButton = (
        <Button
            key="reassign"
            text={isPhone ? 'Reassign' : `Reassign ${countOf(needing.length, 'student')}`}
            aria-label={`Reassign ${countOf(needing.length, 'student')}`}
            appearance="primary"
            spacing="default"
            onClick={reassign}
            data-agent-confirm={`Shares ${countOf(needing.length, 'student')} between the tutors who are here\nChanges those tutors’ student lists`}
        />
    );

    const stages = {
        'get-ready': { header: <LeadHeader title="Get ready"><SessionInfo session={session} hostKey={lead.hostKey} /></LeadHeader> },
        roster: {
            header: <LeadHeader title="Roster">{requestButton}</LeadHeader>,
            primary: status === 'ready' && canReassign ? reassignButton : undefined,
            content: (
                <div style={stack('--stack-xl')}>
                    {count}
                    {blocked ?? (
                        <>
                            {needs}
                            <RosterSectionLeadTutor
                                tutors={tutors}
                                students={students}
                                onMarkTutor={markTutor}
                                onAddTutor={lead.everyTutor ? () => setAddTutor((was) => ({ open: true, key: was.key + 1 })) : undefined}
                            />
                        </>
                    )}
                </div>
            ),
        },
        assignments: {
            header: (
                <LeadHeader title="Assignments" isStacked={isPhone}>
                    {requestButton}
                    {status === 'ready' && students.length && !isEditing ? <Button text="Edit assignments" onClick={startEditing} data-edit-assignments="" /> : null}
                </LeadHeader>
            ),
            primary: (() => {
                if (status !== 'ready') return undefined;
                if (isEditing) return <Button key="done" text="Done" appearance="primary" spacing="default" onClick={stopEditing} />;
                if (canReassign) return reassignButton;
                if (kept.confirmed || !students.length) return undefined;
                return (
                    <Button
                        key="looks-good"
                        text="Looks good"
                        appearance="primary"
                        spacing="default"
                        onClick={confirm}
                        data-agent-confirm={'Sets who works with whom\nEach tutor sees their students and room range'}
                    />
                );
            })(),
            content: (
                <div style={stack('--stack-xl')}>
                    {count}
                    {blocked ?? (
                        <>
                            {needs}
                            {tooMany}
                            {students.length ? (
                                <AssignmentsSection groups={groups} needing={needing} rooms={rooms} isEditing={isEditing} onMove={(studentId, tutorId) => move([{ studentId, tutorId }])} />
                            ) : (
                                <SectionMessage appearance="info" title="No students on this roster" dismissible={false}>
                                    Students show here to assign once they are on the class roster.
                                </SectionMessage>
                            )}
                            {students.length && !isEditing ? (
                                <ZoomSteps
                                    rooms={hasRooms ? rooms.total : null}
                                    spare={Math.max(0, rooms.total - students.length)}
                                    checked={kept.zoom ?? {}}
                                    onCheck={checkZoom}
                                    text={text}
                                    isStale={Boolean(kept.copied) && kept.copied !== text}
                                    onCopied={copied}
                                />
                            ) : null}
                        </>
                    )}
                </div>
            ),
        },
    };

    const overlay = (
        <OverFrame>
            <div ref={setLayer} style={{ display: 'contents' }} />
            {lead.everyTutor ? (
                <AddTutorModalLeadTutor
                    key={`add-tutor-${addTutor.key}`}
                    inline
                    open={addTutor.open}
                    inSession={leadTutor ? [...tutors, leadTutor] : tutors}
                    everyTutor={lead.everyTutor}
                    onAdd={addOne}
                    onClose={closeAddTutor}
                />
            ) : null}
            {layer ? (
                <PanelOverlay
                    open={requesting}
                    onOpenChange={(next) => { if (!next) setRequesting(false); }}
                    placement="end"
                    label="Request tutors"
                    container={layer}
                    triggerRef={requestTrigger}
                >
                    {requesting ? (
                        <RequestTutorsPanelLeadTutor
                            session={session}
                            times={times}
                            max={lead.maxTutors ?? 5}
                            here={here}
                            absent={tutors.filter((t) => t.attendance === 'Absent').length}
                            sent={isOpen ? request : null}
                            draft={kept.requestDraft ?? undefined}
                            onDraftChange={(requestDraft) => update(() => ({ requestDraft }))}
                            hasFailed={store.saves.entries[requestKey]?.status === 'failed'}
                            onSend={sendRequest}
                            onClose={closeRequest}
                        />
                    ) : null}
                </PanelOverlay>
            ) : null}
        </OverFrame>
    );

    return {
        isLed: true,
        ...stages[stageId],
        overlay,
        here,
        own,
        // Everyone on the roster, so Add student knows who is here with any tutor.
        everyone: students,
        ownStatus: status,
        // Flags wait for the Modal to close: a failed add is said inside it.
        isModalOpen: addTutor.open,
        // Said inside the Panel while it is open.
        hiddenFailure: requesting ? requestKey : null,
    };
};

export const leadShape = PropTypes.shape({
    /** Who leads the session: the tutor signed in. */
    leadTutor: PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string.isRequired, initials: PropTypes.string }).isRequired,
    /** The session's other tutors with their attendance; `isFillIn` for one who took an open spot. */
    tutors: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string.isRequired, initials: PropTypes.string, attendance: PropTypes.string, isFillIn: PropTypes.bool })).isRequired,
    /** Every active tutor, for Add tutor: `{ id, name, initials, university, email }` each. Without it there is no Add tutor. */
    everyTutor: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string.isRequired, initials: PropTypes.string, university: PropTypes.string, email: PropTypes.string })),
    /** Everyone on the class roster, with the attendance their tutor marked. */
    students: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string.isRequired, initials: PropTypes.string.isRequired, attendance: PropTypes.string })).isRequired,
    /** Each student's tutor, by student id. */
    assigned: PropTypes.objectOf(PropTypes.string).isRequired,
    /** The school's planned students per tutor. A longer list says so and blocks nothing; without it, nothing is said. */
    studentsPerTutor: PropTypes.number,
    /** Moves another lead made, by student id: `{ by, at }`. */
    moves: PropTypes.objectOf(PropTypes.shape({ by: PropTypes.string.isRequired, at: PropTypes.string.isRequired })),
    /** The request for more tutors already out: `{ count, filled, closes }`. */
    request: PropTypes.object,
    /** The most tutors one request can ask for. */
    maxTutors: PropTypes.number,
    /** Zoom's host key, in View session info. */
    hostKey: PropTypes.string,
    /** Whether the tutors and students are `ready`, `loading`, or failed to load (`error`). */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Marks a tutor: called with the tutor's id and the attendance; reject to show the failure. */
    onMarkTutor: PropTypes.func,
    /** Adds a tutor who joined but isn't on the session, marked Present: called with the tutor's id; reject to show the failure. Refuse one who is already on it. */
    onAddTutor: PropTypes.func,
    /** Takes a tutor added here off the session again: called with the tutor's id. Their account stays as it is. */
    onRemoveTutor: PropTypes.func,
    /** Saves who works with whom: called with every move not yet saved, `[{ studentId, tutorId }]`. */
    onAssign: PropTypes.func,
    /** Looks good: assignments are set, so each tutor's room range step checks itself. Called with the breakout rooms (`firstRooms` in assignments.js). */
    onConfirmAssignments: PropTypes.func,
    /** Sends the request: called with `{ count, closes, reasons, message }`. */
    onRequestTutors: PropTypes.func,
    /** Try again, when the tutors and students didn't load. */
    onRetry: PropTypes.func,
});

export default useLeadStages;
