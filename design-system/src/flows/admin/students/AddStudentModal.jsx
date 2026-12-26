import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions, Modal, RadioGroup, SearchField, SectionMessage, Select, TextField, useBlockedSubmit } from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { column, subtle } from '../sessions/panelPieces.jsx';
import { classOf, classOptions, classWords, findStudent, lookUp, sameName, schoolOf, teachersClass } from './studentModel.js';
import { GROUPS } from './studentFixtures.js';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Search', 'Errors', 'Common actions'];

const NEW = 'new';
const SHOWN = 5;
const LEAST = 2;

/** Where a match is now, so two with one name can be told apart. */
const whereWords = (student) => [
    schoolOf(student),
    classWords(student.classId),
    student.schoolId && `ID ${student.schoolId}`,
    student.status === 'left' && 'left the school',
    student.status === 'removed' && 'off the roster',
].filter(Boolean).join(' · ');

/** "Luis Morales" as first and last name; one word is the first. */
const splitName = (text) => {
    const words = text.trim().split(/\s+/).filter(Boolean);
    if (words.some((word) => /\d/.test(word))) return { first: '', last: '' };
    return { first: words[0] ?? '', last: words.slice(1).join(' ') };
};

/**
 * Add a student, by looking for them first. A name or school ID finds everyone
 * PLUS has at any school, on the roster or off it; picking one puts them in a
 * class with their history. A new record is offered only after a search, so the
 * same student is not added twice.
 */
const AddStudentModal = ({ open, students, onAdd, onClose, inline, defaultSearch = '', defaultPick = null, defaultClassId = null, defaultFailed = false }) => {
    const formRef = useRef(null);
    const searchRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const [search, setSearch] = useState(defaultSearch);
    const [pick, setPick] = useState(defaultPick);
    const [form, setForm] = useState({ ...splitName(defaultSearch), schoolId: '', classId: defaultClassId, group: null });
    const [isTried, setTried] = useState(false);
    const [isSaving, setSaving] = useState(false);
    const [hasFailed, setFailed] = useState(defaultFailed);
    const sending = useRef(false);

    const query = search.trim();
    const hasSearched = query.length >= LEAST;
    const matches = lookUp(students, query);
    const shown = matches.slice(0, SHOWN);
    const isNew = hasSearched && pick === NEW;
    const chosen = hasSearched && pick && !isNew ? shown.find((s) => s.id === pick) ?? null : null;
    const set = (next) => {
        setForm((prev) => ({ ...prev, ...next }));
        setFailed(false);
    };

    useEffect(() => {
        if (!open) return undefined;
        // After the Modal has placed focus on its first control, Close.
        const timer = setTimeout(() => searchRef.current?.focus(), 0);
        return () => clearTimeout(timer);
    }, [open]);

    const pickOne = (value) => {
        setPick(value);
        setTried(false);
        setFailed(false);
        const student = findStudent(students, value);
        setForm((prev) => ({ ...prev, ...(value === NEW ? splitName(query) : {}), classId: defaultClassId ?? (value === NEW || student?.status === 'active' ? null : student?.classId ?? null) }));
    };

    const name = `${form.first.trim()} ${form.last.trim()}`.trim();
    const idTaken = isNew && form.schoolId.trim() ? students.find((s) => s.schoolId === form.schoolId.trim()) : null;
    const twin = isNew ? students.find((s) => sameName(s.name, name) && s.classId === form.classId && s.status === 'active') : null;
    const isThere = chosen && chosen.status === 'active' && chosen.classId === form.classId;
    const errors = {
        pick: !chosen && !isNew ? 'Pick a student, or add someone new' : undefined,
        first: isNew && !form.first.trim() ? 'Enter a first name' : undefined,
        last: isNew && !form.last.trim() ? 'Enter a last name' : undefined,
        classId: !form.classId ? 'Pick a teacher' : isThere ? `${chosen.name} is already in ${teachersClass(form.classId)}` : twin ? `${twin.name} is already in ${teachersClass(form.classId)}. Pick them in the list instead` : undefined,
        schoolId: idTaken ? `${idTaken.name} has this school ID` : undefined,
    };
    const shownError = (key) => (isTried || (key === 'schoolId' && idTaken) || (key === 'classId' && (isThere || twin)) ? errors[key] : undefined);

    const submit = async (event) => {
        if (isSecondHalf(event) || sending.current) return;
        if (!hasSearched) {
            setTried(true);
            searchRef.current?.focus();
            return;
        }
        if (Object.values(errors).some(Boolean)) {
            setTried(true);
            showFirstField();
            return;
        }
        sending.current = true;
        setSaving(true);
        setFailed(false);
        try {
            await onAdd(isNew
                ? { classId: form.classId, newStudent: { name, grade: classOf(form.classId).grade, group: form.group, schoolId: form.schoolId.trim() || null } }
                : { classId: form.classId, studentId: chosen.id });
            onClose();
        } catch {
            // Reported where it was sent. What was typed stays, to try again.
            setFailed(true);
        } finally {
            sending.current = false;
            setSaving(false);
        }
    };

    const isMove = chosen && chosen.status === 'active';
    const verb = isMove ? 'Move student' : 'Add student';
    const options = [
        ...shown.map((s) => ({ value: s.id, label: s.name, description: whereWords(s) })),
        { value: NEW, label: matches.length > 0 ? 'None of these' : 'Add a new student', description: matches.length > 0 ? 'Adds a new student' : undefined },
    ];

    return (
        <Modal
            open={open}
            inline={inline}
            width="6-col"
            title="Add student"
            onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}
            footer={(
                <FooterActions>
                    <Button text="Not now" appearance="default" onClick={onClose} />
                    <Button
                        text={hasFailed ? 'Try again' : verb}
                        appearance="primary"
                        isLoading={isSaving}
                        onClick={submit}
                        data-agent-confirm={`${isMove ? 'Moves' : 'Adds'} ${chosen?.name ?? (name || 'the student')}${form.classId ? ` to ${teachersClass(form.classId)}` : ''}\nYou can undo this for 14 days`}
                    />
                </FooterActions>
            )}
        >
            <div ref={formRef} style={column('var(--stack-lg)')}>
                {hasFailed && (
                    <SectionMessage appearance="danger" title="The student wasn’t added" dismissible={false}>
                        What you entered is kept. Check your connection, then try again.
                    </SectionMessage>
                )}
                <div style={column()}>
                    <SearchField
                        inputRef={searchRef}
                        placeholder="Name or school ID"
                        label="Find a student by name or school ID"
                        value={search}
                        onValueChange={(value) => {
                            setSearch(value);
                            setPick(null);
                            setTried(false);
                            setFailed(false);
                        }}
                    />
                    {!hasSearched && <span className="body-sm" style={isTried ? { color: 'var(--ds-text-danger)' } : subtle} role={isTried ? 'alert' : undefined}>Search first. They may already be in PLUS at another school.</span>}
                    {hasSearched && (
                        <span className="body-sm" style={subtle} role="status">
                            {matches.length > SHOWN ? `${matches.length} students match. Type more of the name to narrow them.` : { 0: 'No one in PLUS matches', 1: '1 student matches' }[matches.length] ?? `${matches.length} students match`}
                        </span>
                    )}
                </div>
                {hasSearched && (
                    <RadioGroup
                        legend="Who is it?"
                        options={options}
                        value={chosen?.id ?? (isNew ? NEW : null)}
                        onValueChange={pickOne}
                        error={shownError('pick')}
                    />
                )}
                {isNew && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--stack-lg) var(--grid-gutter)', alignItems: 'start' }}>
                        <TextField label="First name" value={form.first} onValueChange={(first) => set({ first })} invalid={Boolean(shownError('first'))} errorMessage={shownError('first')} />
                        <TextField label="Last name" value={form.last} onValueChange={(last) => set({ last })} invalid={Boolean(shownError('last'))} errorMessage={shownError('last')} />
                    </div>
                )}
                {(isNew || chosen) && (
                    <>
                        <Select
                            label="Teacher"
                            options={classOptions()}
                            value={form.classId}
                            placeholder="Pick a teacher"
                            onValueChange={(classId) => set({ classId })}
                            clearable={false}
                            invalid={Boolean(shownError('classId'))}
                            errorMessage={shownError('classId')}
                            caption={isMove && form.classId ? `Leaves ${teachersClass(chosen.classId)} at ${schoolOf(chosen)}. Sessions and notes come along.` : 'The school and grade follow the teacher’s class'}
                        />
                        {isNew && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--stack-lg) var(--grid-gutter)', alignItems: 'start' }}>
                                <Select
                                    label="Group"
                                    labelMarker="optional"
                                    options={GROUPS.map((value) => ({ value, label: value }))}
                                    value={form.group}
                                    placeholder="None yet"
                                    onValueChange={(group) => set({ group })}
                                    isSearchable={false}
                                />
                                <TextField label="School ID" labelMarker="optional" value={form.schoolId} onValueChange={(schoolId) => set({ schoolId })} invalid={Boolean(shownError('schoolId'))} errorMessage={shownError('schoolId')} />
                            </div>
                        )}
                    </>
                )}
            </div>
        </Modal>
    );
};

AddStudentModal.propTypes = {
    /** Whether it is open. */
    open: PropTypes.bool,
    /** Every student at every school, on the roster or off it: the search looks through all of them. */
    students: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** Called with `{ classId, studentId }` for someone found, or `{ classId, newStudent }`. The Modal closes once its promise ends, and stays with what was typed if it fails. */
    onAdd: PropTypes.func.isRequired,
    /** Called when it asks to close. */
    onClose: PropTypes.func.isRequired,
    /** Draws it in its nearest positioned ancestor, for docs and stories. */
    inline: PropTypes.oneOf([true, false, 'static']),
    /** The search it opens with. */
    defaultSearch: PropTypes.string,
    /** The student it opens on, by id, or `new`. */
    defaultPick: PropTypes.string,
    /** The class it opens on, by id. */
    defaultClassId: PropTypes.string,
    /** Opens saying the last try failed. */
    defaultFailed: PropTypes.bool,
};

export default AddStudentModal;
