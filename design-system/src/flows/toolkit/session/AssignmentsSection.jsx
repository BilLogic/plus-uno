import React, { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import PropTypes from 'prop-types';
import { createChange, createTransfer, definePrimitive } from '@ui-sdk/core';
import { usePrimitive } from '@ui-sdk/react/primitive';

import { Avatar, Button, ButtonItem, Card, DropdownMenu, Heading, Icon, IconButton, Popup, StatusTag } from '@/components';

import { TipTag } from '@/flows/shared/describedControls.jsx';
import { countOf, isHere, NEEDS_TUTOR, roomRangeOf, whereabouts } from './assignments.js';
import './AssignmentsSection.scss';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Empty', 'Indicators'];

/** Past this many tutors the groups fold, the first one open. */
export const FOLDS_PAST = 6;

const NONE = [];

/** Moving a student between groups: ui-sdk follows the pointer, scrolls near an edge and says where the student landed. */
const studentMoves = definePrimitive({
    name: 'plus-assignments',
    options: { value: 'value', names: 'value', disabled: 'boolean', onValueChange: 'callback' },
    state: (options) => ({ value: options.value, moving: null }),
    sync: (options) => ({ value: options.value }),
    api: (context) => {
        const change = createChange(context);
        const { options } = context;
        return createTransfer(context, {
            key: 'value',
            draft: 'moving',
            // A group keeps its own order, so a drop in the same group is no move.
            set: (value, details) => (details.from === details.to ? false : change('value', value, details)),
            accepts: (_key, list) => list !== NEEDS_TUTOR,
            disabled: () => Boolean(options().disabled),
            label: (key) => options().names[key],
            listLabel: (list) => options().names[list],
            message: ({ type, label, list }) => {
                if (type === 'grab') return `Picked up ${label}. Drop on a tutor, or press Escape to put them back.`;
                if (type === 'cancel') return `${label} stays with ${list}.`;
                return type === 'drop' ? `${label} moved to ${list}.` : `${label}, over ${list}.`;
            },
        });
    },
    slots: (slot) => ({ root: slot({}) }),
});

const useStudentMoves = ({ groups, isEditing, onMove }) => {
    // The same object until someone moves: a new one each draw would read as a change each draw.
    const said = JSON.stringify(groups.map((g) => [g.id, g.students.map((s) => s.id)]));
    const value = useMemo(() => Object.fromEntries(JSON.parse(said)), [said]);
    const names = Object.fromEntries(groups.flatMap((g) => [[g.id, g.name], ...g.students.map((s) => [s.id, s.name])]));
    const { api, state, instance } = usePrimitive(studentMoves, {
        value,
        names,
        disabled: !isEditing,
        onValueChange: (_value, { key, to }) => onMove?.(key, to),
    });
    useSyncExternalStore(instance.subscribe, instance.get, instance.get);
    return { transfer: api, state, lists: api.lists(state), moving: state.moving };
};

/** One student in a group: a fainter name and a word when they aren't here, and where they came from when they were moved. */
const StudentRow = ({ student, isEditing, isLifted, transfer, targets, onMoveTo, saysWhere, room }) => {
    const tagId = useId();
    const row = useRef(null);
    const { id } = student;
    useEffect(() => transfer.bindItem(row.current, id), [transfer, id]);
    const missing = !isHere(student.attendance);
    const where = saysWhere ? whereabouts(student.attendance) : null;
    const lift = (event) => {
        // A finger on the row scrolls the page; on the grip it lifts the student.
        if (event.target.closest('button') || (event.pointerType === 'touch' && !event.target.closest('[data-grip]'))) return;
        transfer.pointerdown(event.nativeEvent, id);
    };
    return (
        <li
            ref={row}
            className="plus-assignment-row"
            data-student={id}
            data-editing={isEditing ? '' : undefined}
            data-lifted={isLifted ? '' : undefined}
            onPointerDown={isEditing ? lift : undefined}
        >
            {isEditing ? <span className="plus-assignment-grip" data-grip><Icon name="grip-vertical" color="subtle" /></span> : null}
            <Avatar initials={student.initials} size={24} />
            <span className="plus-assignment-words">
                <span className="body-default" style={{ color: missing ? 'var(--ds-text-subtle)' : 'var(--ds-text)' }}>{student.name}</span>
                {where ? <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{where}</span> : null}
                {student.moved ? <TipTag id={tagId} tip={student.moved.tip} appearance="info">{student.moved.text}</TipTag> : null}
            </span>
            {room ? <span className="plus-assignment-room body-sm">{`Room ${room}`}</span> : null}
            {isEditing ? (
                <DropdownMenu
                    placement="bottom-end"
                    trigger={<Button text="Move" appearance="subtle" spacing="compact" aria-label={`Move ${student.name}`} data-move={id} />}
                >
                    {targets.map((target) => (
                        <ButtonItem
                            key={target.id}
                            onClick={() => onMoveTo(id, target.id)}
                            data-agent-confirm={`Moves ${student.name} to ${target.name}\nChanges both tutors’ student lists`}
                        >
                            {`${target.name} · ${countOf(target.students.length, 'student')}`}
                        </ButtonItem>
                    ))}
                </DropdownMenu>
            ) : null}
        </li>
    );
};

const studentShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    initials: PropTypes.string.isRequired,
    /** `Present`, `Late`, `Absent`, or null while nobody marked them. */
    attendance: PropTypes.string,
    /** The tag of a student who was moved: `{ text, tip }`. */
    moved: PropTypes.shape({ text: PropTypes.string.isRequired, tip: PropTypes.string.isRequired }),
});

StudentRow.propTypes = {
    student: studentShape.isRequired,
    isEditing: PropTypes.bool,
    isLifted: PropTypes.bool,
    transfer: PropTypes.object.isRequired,
    targets: PropTypes.arrayOf(PropTypes.object),
    onMoveTo: PropTypes.func,
    saysWhere: PropTypes.bool,
    room: PropTypes.number,
};

/** The list a tutor with nobody opens: every other tutor's students, the fullest tutor first, each with Move. */
const GiveStudents = ({ group, others, isOpen, onOpenChange, onGive }) => {
    const body = useRef(null);
    // The order the list opened in, so a row never jumps while the lead is picking.
    const [order] = useState(() => [...others].sort((a, b) => b.students.length - a.students.length).map((g) => g.id));
    const nextAt = useRef(null);
    useEffect(() => {
        if (nextAt.current === null) return;
        const buttons = body.current?.querySelectorAll('button') ?? [];
        (buttons[nextAt.current] ?? buttons[buttons.length - 1])?.focus();
        nextAt.current = null;
    });
    const givers = order.map((id) => others.find((g) => g.id === id)).filter((g) => g?.students.length);
    return (
        <Popup
            trigger={<Button text="Give students" aria-label={`Give students to ${group.name}`} />}
            open={isOpen}
            onOpenChange={onOpenChange}
            placement="bottom-end"
            title={`Give students to ${group.name}`}
        >
            <div ref={body} className="plus-assignment-give">
                {givers.map((giver) => (
                    <div key={giver.id} className="plus-assignment-give-group">
                        <p className="body-sm" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>{`From ${giver.name} · ${countOf(giver.students.length, 'student')}`}</p>
                        <ul className="plus-assignment-list" aria-label={`From ${giver.name}`}>
                            {giver.students.map((student) => (
                                <li key={student.id} className="plus-assignment-row">
                                    <span className="plus-assignment-words body-default" style={{ color: isHere(student.attendance) ? 'var(--ds-text)' : 'var(--ds-text-subtle)' }}>{student.name}</span>
                                    <Button
                                        text="Move"
                                        spacing="compact"
                                        aria-label={`Move ${student.name} to ${group.name}`}
                                        onClick={() => {
                                            nextAt.current = [...body.current.querySelectorAll('button')].indexOf(document.activeElement);
                                            onGive(student.id, group.id);
                                        }}
                                        data-agent-confirm={`Moves ${student.name} to ${group.name}\nChanges both tutors’ student lists`}
                                    />
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </Popup>
    );
};

const groupShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    tutor: PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        initials: PropTypes.string,
        /** `Present`, `Late`, `Absent`, or null while not marked. An absent tutor's group says so. */
        attendance: PropTypes.string,
        /** The lead's own group reads "You" beside the name. */
        isLead: PropTypes.bool,
    }).isRequired,
    students: PropTypes.arrayOf(studentShape).isRequired,
});

GiveStudents.propTypes = {
    group: PropTypes.object.isRequired,
    others: PropTypes.arrayOf(PropTypes.object).isRequired,
    isOpen: PropTypes.bool.isRequired,
    onOpenChange: PropTypes.func.isRequired,
    onGive: PropTypes.func.isRequired,
};

const NEEDS = { id: NEEDS_TUTOR, name: 'Need a tutor' };

/**
 * Who works with whom: one card per tutor with their students, those who are
 * here first. Each card counts how many of its students are here; a student
 * who isn't has a fainter name and the word for it, and a moved one a tag
 * saying where from. Students no tutor has sit in a card of their own, first.
 * Given `onMove`, a tutor with nobody offers Give students; while `isEditing`,
 * a student is moved by dragging the row to another card or from its Move
 * menu, which names every tutor and how many they have. Without it, it only
 * reads. Given `rooms`, each card says the tutor's breakout rooms and each
 * row the student's. Past six tutors the cards fold.
 */
const AssignmentsSection = ({ groups, needing = NONE, rooms = null, isEditing = false, onMove }) => {
    const root = useRef(null);
    const isReading = !onMove;
    const all = [
        ...(needing.length ? [{ ...NEEDS, tutor: null, students: needing }] : []),
        ...groups.map((g) => ({ ...g, name: g.tutor.name })),
    ];
    const isUnderway = all.some((g) => g.students.some((s) => s.attendance));
    const canFold = groups.length > FOLDS_PAST && !isEditing;
    const [unfolded, setUnfolded] = useState(() => ({ [all[0]?.id]: true }));
    const [givingTo, setGivingTo] = useState(null);
    const { transfer, state, lists, moving } = useStudentMoves({ groups: all, isEditing: isEditing && !isReading, onMove });
    const students = Object.fromEntries(all.flatMap((g) => g.students.map((s) => [s.id, s])));
    const focusAfter = useRef(null);

    useEffect(() => {
        const find = focusAfter.current;
        focusAfter.current = null;
        find?.()?.focus();
    });

    // The row lands in another card as a new row: its Move takes focus there.
    const moveTo = useCallback((studentId, groupId) => {
        focusAfter.current = () => root.current?.querySelector(`[data-move="${CSS.escape(studentId)}"]`);
        transfer.move(studentId, groupId, 0);
    }, [transfer]);

    if (!all.length) return null;
    return (
        <div ref={root} className="plus-assignment-groups">
            {all.map((group) => {
                const { id, tutor } = group;
                const shown = lists[id].map((studentId) => students[studentId]).filter(Boolean);
                const here = group.students.filter((s) => isHere(s.attendance)).length;
                const isOpen = !canFold || unfolded[id] || id === NEEDS_TUTOR;
                const isOver = Boolean(moving && moving.from !== id && lists[id].includes(moving.key));
                const isAbsent = tutor?.attendance === 'Absent';
                const about = [tutor?.isLead ? 'You' : null, rooms && tutor && group.students.length ? roomRangeOf(rooms, id) : null].filter(Boolean).join(' · ');
                const others = all.filter((g) => g.id !== id);
                const canGive = !isReading && !isEditing && tutor && !tutor.isLead && (!group.students.length || givingTo === id) && others.some((g) => g.students.length);
                return (
                    <Card
                        key={id}
                        surface="default"
                        minWidth="304"
                        className="plus-assignment-group"
                        data-group={id}
                        data-over={isOver ? '' : undefined}
                        header={(
                            <div className="plus-assignment-head">
                                {tutor ? <Avatar initials={tutor.initials} size={32} /> : <Icon name="triangle-exclamation" color="warning" />}
                                <span className="plus-assignment-who">
                                    <Heading as="h2" size="xs">{group.name}</Heading>
                                    {about ? <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{about}</span> : null}
                                </span>
                                <span className="plus-assignment-head-end">
                                    {isAbsent ? <StatusTag appearance="danger">Absent</StatusTag> : null}
                                    {tutor && group.students.length ? (
                                        <TipTag id={`${id}-here`} tip={`${here} of ${countOf(group.students.length, 'student')} here`} appearance={here ? 'success' : 'neutral'}>{`${here}/${group.students.length}`}</TipTag>
                                    ) : null}
                                    {canFold && id !== NEEDS_TUTOR && group.students.length ? (
                                        <IconButton
                                            icon={isOpen ? 'angle-up' : 'angle-down'}
                                            label={`${group.name}’s students`}
                                            aria-expanded={Boolean(isOpen)}
                                            appearance="subtle"
                                            spacing="compact"
                                            onClick={() => setUnfolded((was) => ({ ...was, [id]: !was[id] }))}
                                        />
                                    ) : null}
                                </span>
                            </div>
                        )}
                    >
                        {!shown.length || canGive ? (
                            <div className="plus-assignment-none">
                                {!shown.length ? <span className="body-default" style={{ color: 'var(--ds-text-subtle)' }}>{tutor?.isLead ? 'No students of your own' : 'No students yet'}</span> : null}
                                {canGive ? (
                                    <GiveStudents
                                        group={group}
                                        others={others}
                                        isOpen={givingTo === id}
                                        onOpenChange={(next) => setGivingTo(next ? id : null)}
                                        onGive={onMove}
                                    />
                                ) : null}
                            </div>
                        ) : null}
                        <GroupList id={id} name={group.name} transfer={transfer} isOpen={isOpen}>
                            {shown.map((student) => (
                                <StudentRow
                                    key={student.id}
                                    student={student}
                                    isEditing={isEditing && !isReading}
                                    isLifted={transfer.dragging(state, student.id)}
                                    transfer={transfer}
                                    targets={others.filter((g) => g.tutor && g.tutor.attendance !== 'Absent')}
                                    onMoveTo={moveTo}
                                    saysWhere={isUnderway}
                                    room={rooms?.spots[student.id]?.room}
                                />
                            ))}
                        </GroupList>
                    </Card>
                );
            })}
        </div>
    );
};

/** A group's students. The whole card takes a drop, so the list answers for the card around it. */
const GroupList = ({ id, name, transfer, isOpen, children }) => {
    const list = useRef(null);
    useEffect(() => transfer.bindList(list.current.closest('[data-group]'), id), [transfer, id]);
    return <ul ref={list} hidden={!isOpen || !children.length} className="plus-assignment-list" aria-label={name}>{children}</ul>;
};

GroupList.propTypes = {
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    transfer: PropTypes.object.isRequired,
    isOpen: PropTypes.bool,
    children: PropTypes.array,
};

AssignmentsSection.propTypes = {
    /** One group per tutor, in the order to draw them (`groupsOf`): `{ id, tutor, students }`. */
    groups: PropTypes.arrayOf(groupShape).isRequired,
    /** The students no tutor has: added after assigning, or left by an absent tutor. */
    needing: PropTypes.arrayOf(studentShape),
    /** The session's breakout rooms (`firstRooms`): each card says its tutor's, each row its student's. */
    rooms: PropTypes.shape({ blocks: PropTypes.object.isRequired, spots: PropTypes.object.isRequired, total: PropTypes.number.isRequired }),
    /** Shows each row's grip and Move menu. */
    isEditing: PropTypes.bool,
    /** Moves a student: called with the student's id and the tutor's. Left out, the groups only read. */
    onMove: PropTypes.func,
};

export default AssignmentsSection;
