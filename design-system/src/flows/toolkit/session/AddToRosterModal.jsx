import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Checkbox, EmptyState, FooterActions, Heading, Modal, SearchField, SectionMessage, StatusTag, TextField, useBlockedSubmit, VisuallyHidden } from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { findStudents, LEAST, lettersIn, splitName } from './studentSearch.js';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Search', 'Errors', 'Empty'];

/** How many of a group show before Show more, and how many more each press shows. */
const SHOWN = 5;
const MORE = 10;

const column = (gap) => ({ display: 'flex', flexDirection: 'column', gap });
const LIST = { ...column('var(--stack-md)'), listStyle: 'none', margin: 0, padding: 0 };
const ROW = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-lg)' };
const WHO = { ...column('0'), minInlineSize: 0, overflowWrap: 'anywhere' };
const SUBTLE = { color: 'var(--ds-text-subtle)' };

const firstOf = (student) => student.name.split(' ')[0];

/** One student found: their name over grade and teacher, then Add, or that they are here already. */
const FoundRow = ({ student, sending, onAdd }) => {
    const { name } = student;
    const where = [student.grade, student.teacher].filter(Boolean).join(' · ');
    return (
        <li style={ROW} data-found={student.id}>
            <span style={WHO}>
                <span className="body-default" style={student.isHere ? SUBTLE : undefined}>{name}</span>
                {where && <span className="body-sm" style={SUBTLE}>{where}</span>}
            </span>
            {student.isHere ? (
                <StatusTag appearance="neutral">In session</StatusTag>
            ) : (
                <Button
                    text="Add"
                    aria-label={`Add ${name}${where ? `, ${where}` : ''}`}
                    isLoading={sending === student.id}
                    onClick={(event) => { if (!isSecondHalf(event)) onAdd(student); }}
                    data-agent-confirm={`Adds ${name} to today’s roster\nEvery tutor in the session sees them`}
                />
            )}
        </li>
    );
};

const foundShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    /** Names that only help find them, never shown: a legal first name, say. */
    otherNames: PropTypes.arrayOf(PropTypes.string),
    grade: PropTypes.string,
    teacher: PropTypes.string,
    isHere: PropTypes.bool,
});

FoundRow.propTypes = {
    student: foundShape.isRequired,
    sending: PropTypes.string,
    onAdd: PropTypes.func.isRequired,
};

/** A group of students found, under how many there are. */
const FoundGroup = ({ title, hint, students, ...row }) => {
    const [limit, setLimit] = useState(SHOWN);
    const list = useRef(null);
    const firstNew = useRef(null);
    useEffect(() => {
        // The button may be gone after its press: focus goes to the first of the ones it showed.
        if (firstNew.current === null) return;
        list.current?.children[firstNew.current]?.querySelector('button')?.focus();
        firstNew.current = null;
    }, [limit]);
    if (!students.length) return null;
    const more = Math.min(students.length - limit, MORE);
    return (
        <section style={column('var(--stack-md)')} aria-label={title}>
            <div style={column('0')}>
                <Heading size="xs" as="h2">{`${title} (${students.length})`}</Heading>
                {hint && <span className="body-sm" style={SUBTLE}>{hint}</span>}
            </div>
            <ul ref={list} style={LIST} aria-label={title}>
                {students.slice(0, limit).map((student) => <FoundRow key={student.id} student={student} {...row} />)}
            </ul>
            {more > 0 && (
                <div>
                    <Button
                        text={`Show ${more} more`}
                        appearance="subtle"
                        spacing="compact"
                        onClick={() => {
                            firstNew.current = limit;
                            setLimit(limit + MORE);
                        }}
                    />
                </div>
            )}
        </section>
    );
};

FoundGroup.propTypes = {
    title: PropTypes.string.isRequired,
    hint: PropTypes.string,
    students: PropTypes.arrayOf(foundShape).isRequired,
};

/**
 * Add a student to today's session, by looking for them first. A name as it
 * reads in Zoom finds who is already here, who is at this school, and who it
 * may be by a nickname, a typo or a last name. Add puts that student on the
 * roster. A new record is always the last choice, never the first, so the
 * same student is not added twice; a name changed on the way is looked up
 * again before it is saved.
 *
 * It shows only what a tutor may already read about a student at their
 * school: the name they go by, grade and teacher. A legal name can find them,
 * but is never shown.
 */
const AddToRosterModal = ({ open, inSession, atSchool, onAdd, onClose, inline, defaultSearch = '', defaultIsNew = false, defaultNoLast = false }) => {
    const formRef = useRef(null);
    const searchRef = useRef(null);
    const firstRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const [search, setSearch] = useState(defaultSearch);
    const [isNew, setNew] = useState(defaultIsNew);
    const [form, setForm] = useState({ ...splitName(defaultSearch), noLast: defaultNoLast });
    const [isTried, setTried] = useState(false);
    const [sending, setSending] = useState(null);
    const [failed, setFailed] = useState(null);
    const isSending = useRef(false);

    useEffect(() => {
        if (!open) return undefined;
        // After the Modal has placed focus on its first control, Close.
        const timer = setTimeout(() => (isNew ? firstRef : searchRef).current?.focus(), 0);
        return () => clearTimeout(timer);
    }, [open, isNew]);

    const query = search.trim();
    const hasSearched = lettersIn(query) >= LEAST;
    const found = findStudents(query, { inSession, atSchool });
    const total = found.here.length + found.atSchool.length + found.maybe.length;

    const first = form.first.trim();
    const last = form.noLast ? '' : form.last.trim();
    const name = `${first} ${last}`.trim();
    // The name can change on the form, so it is looked up again: only those the search did not already show.
    const offered = new Set(Object.values(found).flat().map((s) => s.id));
    const missed = isNew && first ? Object.values(findStudents(name, { inSession, atSchool })).flat().filter((s) => !offered.has(s.id)) : [];
    const errors = isTried ? {
        first: first ? undefined : 'Enter a first name',
        last: last || form.noLast ? undefined : 'Enter a last name, or tick that you couldn’t get it',
    } : {};

    const set = (next) => {
        setForm((prev) => ({ ...prev, ...next }));
        setFailed(null);
    };

    const send = async (key, who, payload) => {
        if (isSending.current) return;
        isSending.current = true;
        setSending(key);
        setFailed(null);
        try {
            await onAdd(payload);
        } catch {
            // Reported where it was sent. What was typed stays, to try again.
            setFailed(who);
        } finally {
            isSending.current = false;
            setSending(null);
        }
    };
    const addFound = (student) => send(student.id, firstOf(student), { student });
    const addNew = (event) => {
        if (isSecondHalf(event)) return;
        if (!first || (!last && !form.noLast)) {
            setTried(true);
            showFirstField();
            return;
        }
        send('new', first, { newStudent: { name, isLastNameMissing: !last } });
    };

    const row = { sending, onAdd: addFound };
    const failure = failed && (
        <SectionMessage appearance="danger" title={`${failed} wasn’t added`} dismissible={false} headingLevel={2}>
            Check your connection, then try again.
        </SectionMessage>
    );

    return (
        <Modal
            open={open}
            inline={inline}
            width="6-col"
            title={isNew ? 'New student' : 'Add student'}
            onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}
            footer={isNew ? (
                <FooterActions>
                    <Button
                        text="Back to search"
                        disabled={sending !== null}
                        onClick={() => {
                            setNew(false);
                            setTried(false);
                            setFailed(null);
                        }}
                    />
                    <Button
                        text={failed ? 'Try again' : 'Add student'}
                        appearance="primary"
                        isLoading={sending === 'new'}
                        onClick={addNew}
                        data-agent-confirm={`Creates a new student, ${name || 'with no name yet'}, and adds them to today’s roster\nCheck first that they are not in PLUS under another name`}
                    />
                </FooterActions>
            ) : undefined}
        >
            {isNew ? (
                <div ref={formRef} style={column('var(--stack-lg)')}>
                    {failure}
                    <TextField label="First name" inputRef={firstRef} autoComplete="off" value={form.first} onValueChange={(value) => set({ first: value })} invalid={Boolean(errors.first)} errorMessage={errors.first} />
                    <TextField label="Last name" autoComplete="off" disabled={form.noLast} value={form.noLast ? '' : form.last} onValueChange={(value) => set({ last: value })} invalid={Boolean(errors.last)} errorMessage={errors.last} />
                    <Checkbox label="I couldn’t get their last name" checked={form.noLast} onCheckedChange={(noLast) => set({ noLast: noLast === true })} />
                    <div role="status" style={{ display: 'contents' }}>
                        {missed.length > 0 && <FoundGroup key={name} title="Is it one of these?" hint="Already in PLUS at this school. Ask the student if you aren’t sure." students={missed} {...row} />}
                    </div>
                </div>
            ) : (
                <div style={column('var(--stack-lg)')}>
                    {failure}
                    <div style={column('var(--stack-sm)')}>
                        <SearchField
                            inputRef={searchRef}
                            placeholder="Name"
                            label="Find a student by name"
                            value={search}
                            onValueChange={(value) => {
                                setSearch(value);
                                setFailed(null);
                            }}
                        />
                        <span className="body-sm" style={SUBTLE} role="status">
                            {!hasSearched && 'Type the name you see in Zoom. A first name is enough.'}
                            {hasSearched && total > 0 && `${total} ${total === 1 ? 'student' : 'students'} found`}
                            {hasSearched && total === 0 && <VisuallyHidden>No student found</VisuallyHidden>}
                        </span>
                    </div>
                    {hasSearched && total === 0 && (
                        <EmptyState spacing="compact" header="No student found" description="Check the spelling. If their Zoom name isn’t their real name, ask them." />
                    )}
                    {hasSearched && (
                        <>
                            <FoundGroup key={`here-${query}`} title="In this session" students={found.here} {...row} />
                            <FoundGroup key={`school-${query}`} title="At this school" students={found.atSchool} {...row} />
                            <FoundGroup key={`maybe-${query}`} title="Possible matches" hint="Not sure? Ask the student if this is them." students={found.maybe} {...row} />
                            <div data-add-new>
                                <Button
                                    text={`Add “${query}” as a new student`}
                                    disabled={sending !== null}
                                    onClick={() => {
                                        set(splitName(query));
                                        setNew(true);
                                    }}
                                />
                            </div>
                        </>
                    )}
                </div>
            )}
        </Modal>
    );
};

AddToRosterModal.propTypes = {
    /** Whether it is open. */
    open: PropTypes.bool,
    /** The session's students now: `{ id, name, grade, teacher, otherNames }` each. They are found first and can't be added again. */
    inSession: PropTypes.arrayOf(foundShape).isRequired,
    /** Every active student at this session's school, those in the session included, with only what a tutor may read: `{ id, name, grade, teacher, otherNames }`. */
    atSchool: PropTypes.arrayOf(foundShape).isRequired,
    /** Called with `{ student }` for someone found, or `{ newStudent: { name, isLastNameMissing } }`. Reject to show the failure; what was typed stays. */
    onAdd: PropTypes.func.isRequired,
    /** Called when it asks to close. */
    onClose: PropTypes.func.isRequired,
    /** Draws it in its nearest positioned ancestor, for docs and stories. */
    inline: PropTypes.oneOf([true, false, 'static']),
    /** The search it opens with. */
    defaultSearch: PropTypes.string,
    /** Opens on the new student form. */
    defaultIsNew: PropTypes.bool,
    /** Opens with "I couldn't get their last name" ticked. */
    defaultNoLast: PropTypes.bool,
};

export default AddToRosterModal;
