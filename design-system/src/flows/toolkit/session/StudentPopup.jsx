import React, { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Accordion,
    AiIcon,
    Button,
    CloseButton,
    Comment,
    EmptyState,
    Heading,
    Icon,
    IconButton,
    StatusTag,
    Tag,
    TextArea,
    VisuallyHidden,
} from '@/components';
import { Modal, Section } from '@/templates';

import { GOAL_STATUSES, TIPS_UPDATED } from '../fixtures.js';
import InPlaceModalLayer from '../../shared/InPlaceModalLayer.jsx';
import { DescribedText } from '../sessions/describedControls.jsx';
import { goalTone } from './StudentRows.jsx';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Empty', 'Errors', 'Forms'];

/** How long after typing stops Today's note saves. */
export const NOTE_SAVE_AFTER_MS = 800;
/** How long "Saved" stays under the note once it saves. */
export const NOTE_SAVED_FOR_MS = 2000;
/** The longest note that saves. */
export const NOTE_MAX = 500;

/** The tip kinds, in the order the pop-up lists them, each with its icon and the icon's color role. */
export const TIP_KINDS = ['Try', 'Watch', 'Avoid'];
const KIND_ICON = {
    Try: { name: 'lightbulb', color: 'success' },
    Watch: { name: 'eye', color: 'warning' },
    Avoid: { name: 'ban', color: 'subtle' },
};

/** Who sees tips and notes, as the info button's tooltip says it. */
export const VISIBILITY = 'Tutors and supervisors see tips and notes.';

/** A tip's confidence, read from its evidence: High at 3+ tutors and 5+ sessions, Medium at 2+ and 3+, else Low. */
export const confidenceOf = ({ tutors, sessions }) => {
    if (tutors >= 3 && sessions >= 5) return 'High';
    if (tutors >= 2 && sessions >= 3) return 'Medium';
    return 'Low';
};

const HEADER_ROW = { display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minWidth: 0 };
const TAGS = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', flexWrap: 'wrap' };
const CLOSE = { marginInlineStart: 'auto' };
const PANEL = { display: 'flex', flexDirection: 'column', gap: 'var(--section-stack-lg)' };
const STACK = { display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' };
const AI_LINE = { display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' };
// The kind takes a fixed column so the three tips' lines start together.
const TIP_HEAD = { display: 'grid', gridTemplateColumns: 'calc(var(--width-500) * 3 / 4) minmax(0, 1fr)', columnGap: 'var(--inline-md)', alignItems: 'center', minWidth: 0 };
const TRUNCATE = { minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };
const TIP_BODY = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--stack-md)' };
const PARAGRAPH = { margin: 0 };
const INLINE = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', flexWrap: 'wrap' };
const NOTES = { display: 'flex', flexDirection: 'column' };

/**
 * Today's note saving as the tutor types: `NOTE_SAVE_AFTER_MS` after typing
 * stops it goes to `onSaveNote`, then "Saved" holds `NOTE_SAVED_FOR_MS`.
 * Saves go one at a time, in order: text typed while one is on its way is
 * sent once it settles, and only the newest text's result shows. A failed
 * save waits for Try again, still keeping what is typed after it; a note
 * over `NOTE_MAX` waits until it is shortened. Text still waiting when the
 * pop-up closes is sent at once.
 */
const useNoteSave = ({ studentId, note, show, onSaveNote, initialStatus }) => {
    const [status, setStatus] = useState(initialStatus ?? 'idle');
    const timer = useRef(null);
    // The newest text not yet sent, or null.
    const waiting = useRef(null);
    // Counts each change of the note, so a save's result shows only while it still speaks for the note.
    const run = useRef(0);
    const inFlight = useRef(false);
    // The wait ran out while a save was on its way: send the newest text once it settles.
    const queued = useRef(false);
    const alive = useRef(true);
    const latest = useRef({ studentId, onSaveNote });
    latest.current = { studentId, onSaveNote };

    const clear = () => {
        clearTimeout(timer.current);
        timer.current = null;
    };

    const call = (text) => {
        try {
            return Promise.resolve(latest.current.onSaveNote(latest.current.studentId, text));
        } catch (error) {
            return Promise.reject(error);
        }
    };

    const send = (text) => {
        clear();
        waiting.current = null;
        queued.current = false;
        inFlight.current = true;
        const thisRun = run.current;
        setStatus('saving');
        const settle = (ok) => {
            inFlight.current = false;
            if (!alive.current) return;
            if (thisRun !== run.current) {
                // Newer text came in meanwhile: it goes next, if its wait already ran out.
                if (queued.current && waiting.current !== null) send(waiting.current);
                return;
            }
            if (!ok) {
                setStatus('failed');
                return;
            }
            setStatus('saved');
            timer.current = setTimeout(() => setStatus('idle'), NOTE_SAVED_FOR_MS);
        };
        call(text).then(() => settle(true), () => settle(false));
    };

    const flush = () => {
        if (waiting.current === null) return;
        const text = waiting.current;
        clear();
        waiting.current = null;
        queued.current = false;
        call(text).catch(() => {});
    };

    const change = (text) => {
        run.current += 1;
        const saveable = text.length <= NOTE_MAX;
        waiting.current = saveable ? text : null;
        // A failed note keeps its message and waits for Try again; what is typed is still kept to send on close.
        if (status === 'failed') return;
        clear();
        queued.current = false;
        if (!saveable) {
            setStatus('idle');
            return;
        }
        setStatus('typing');
        timer.current = setTimeout(() => {
            timer.current = null;
            if (inFlight.current) queued.current = true;
            else send(waiting.current);
        }, NOTE_SAVE_AFTER_MS);
    };

    // Closing with text still waiting sends it now: the note is never left behind.
    useEffect(() => {
        if (!show) flush();
    });

    useEffect(() => {
        alive.current = true;
        return () => {
            alive.current = false;
            flush();
            clear();
        };
    }, []);

    const retry = () => {
        run.current += 1;
        send(note);
    };

    return { status, change, retry };
};

/** The info button beside Tips: its tooltip, also its description, says who sees tips and notes. */
const Visibility = ({ id }) => (
    <>
        <IconButton
            icon="circle-info"
            label="Who sees this"
            tooltip={VISIBILITY}
            appearance="subtle"
            spacing="compact"
            aria-describedby={id}
        />
        <VisuallyHidden id={id}>{VISIBILITY}</VisuallyHidden>
    </>
);

Visibility.propTypes = { id: PropTypes.string.isRequired };

/** A tip as an Accordion row: its kind and one line, opening to why it works and its confidence. */
const tipItem = (tip, index, idPrefix) => {
    const icon = KIND_ICON[tip.kind];
    const level = confidenceOf(tip);
    return {
        eventKey: String(index),
        // The icon sits in the Accordion's own leading slot, so its room and its gap to the text are the system's.
        elemBefore: <Icon name={icon.name} color={icon.color} />,
        header: (
            <span style={TIP_HEAD} data-tip={tip.kind}>
                <span>{tip.kind}</span>
                <span style={TRUNCATE}>{tip.text}</span>
            </span>
        ),
        body: (
            <div style={TIP_BODY}>
                <p className="body-default" style={PARAGRAPH}>{tip.why}</p>
                <DescribedText
                    id={`${idPrefix}-tip-${index}`}
                    tip={`${tip.tutors} tutors, ${tip.sessions} sessions · last seen ${tip.lastSeen}`}
                    data-confidence={level}
                >
                    <Tag text={`${level} confidence`} />
                </DescribedText>
            </div>
        ),
    };
};

/**
 * The student pop-up: one 8-column Modal for a student in Work with
 * students, opened from the row's Notes and goals. Its header holds the
 * student's full name, their goal status as the row words it, the sessions
 * left this period and Close; under it, the tabs Tips and notes and Goals.
 *
 * - **Tips and notes** (open first): Tips, an AI summary of every tutor's
 *   notes, grouped Try, Watch and Avoid, each row opening to why it works and
 *   a confidence tag whose tooltip names the evidence; an info button says
 *   who sees tips and notes. Then Notes: See all notes, and Today's note,
 *   which saves on its own as the tutor types.
 * - **Goals**: the empty state, until the student's first goal check-in.
 *
 * See all notes turns the same Modal into All notes, every tutor's notes,
 * newest first, with Back; it never opens a second Modal.
 *
 * It draws in place (`inline`) on the flows' in-place Modal layer, covering
 * its positioned container; the host makes what is behind it inert and puts
 * focus back when it closes. Open, it focuses Today's note. The note itself
 * is the host's (`note`, `onNoteChange`), so it outlives the pop-up;
 * `onSaveNote` is where each save goes.
 */
const StudentPopup = ({
    student,
    show = false,
    sessionsLeft,
    tips = [],
    notes = [],
    updated = TIPS_UPDATED,
    note = '',
    initialTab = 'tips',
    initialView = 'main',
    initialOpenTips = [],
    initialSaveStatus,
    onNoteChange,
    onSaveNote = () => Promise.resolve(),
    onClose,
}) => {
    const [tab, setTab] = useState(initialTab);
    const [view, setView] = useState(initialView);
    const idPrefix = useId();
    const tipsPanel = useRef(null);
    const notesView = useRef(null);
    const focusNext = useRef(null);
    const { status, change, retry } = useNoteSave({
        studentId: student.id,
        note,
        show,
        onSaveNote,
        initialStatus: initialSaveStatus,
    });

    const first = student.firstName ?? student.name.split(' ')[0];

    // Open, focus goes to Today's note, the first field.
    useEffect(() => {
        if (show) tipsPanel.current?.querySelector('textarea')?.focus();
    }, [show]);

    // Focus follows a move between Tips and notes and All notes once the view it names is drawn.
    useEffect(() => {
        const focus = focusNext.current;
        focusNext.current = null;
        focus?.();
    });

    const seeAll = () => {
        focusNext.current = () => notesView.current?.querySelector('button')?.focus();
        setView('notes');
    };
    const back = () => {
        focusNext.current = () => [...(tipsPanel.current?.querySelectorAll('button') ?? [])]
            .find((button) => button.textContent === 'See all notes')?.focus();
        setTab('tips');
        setView('main');
    };

    const long = note.length > NOTE_MAX;
    const failed = status === 'failed';
    const saved = !long && status === 'saved';
    let errorMessage;
    if (long) errorMessage = `Shorten to ${NOTE_MAX} characters to save`;
    else if (failed) {
        errorMessage = (
            <span style={INLINE}>
                Didn’t save. Your note is safe here.
                <Button text="Try again" appearance="subtle" spacing="compact" onClick={retry} />
            </span>
        );
    }
    let caption;
    if (saved) caption = <span style={INLINE}><Icon name="check" size={12} color="success" />Saved</span>;
    else if (!note) caption = 'Notes save as you type';

    const authors = new Set(notes.map((n) => n.author)).size;
    const hasTips = tips.length > 0;
    const ordered = TIP_KINDS.flatMap((kind) => tips.filter((tip) => tip.kind === kind));

    const header = (
        <div style={HEADER_ROW}>
            <Heading size="md">{student.name}</Heading>
            <span style={TAGS}>
                {student.goalStatus ? <StatusTag appearance={goalTone(student.goalStatus)}>{student.goalStatus}</StatusTag> : null}
                {sessionsLeft != null ? <Tag text={`${sessionsLeft} sessions left`} /> : null}
            </span>
            <span style={CLOSE}>
                <CloseButton label="Close" onClick={onClose} />
            </span>
        </div>
    );

    const tipsAndNotes = (
        <div ref={tipsPanel} style={PANEL} data-panel="tips-and-notes">
            <Section
                data-testid="student-popup-tips"
                title="Tips"
                description={hasTips ? (
                    <span style={AI_LINE} data-ai-summary>
                        <AiIcon name="generate" size={12} />
                        {`AI summary of ${notes.length} notes from ${authors} tutors · Updated ${updated}`}
                    </span>
                ) : undefined}
                actions={<Visibility id={`${idPrefix}-visibility`} />}
            >
                {hasTips ? (
                    <Accordion
                        alwaysOpen
                        defaultActiveKey={initialOpenTips}
                        items={ordered.map((tip, index) => tipItem(tip, index, idPrefix))}
                    />
                ) : (
                    <EmptyState
                        spacing="compact"
                        header="No tips yet"
                        description={`Tips show up here once tutors reflect on ${first}.`}
                    />
                )}
            </Section>
            <Section
                data-testid="student-popup-notes"
                title="Notes"
                actions={notes.length ? <Button text="See all notes" appearance="subtle" spacing="compact" onClick={seeAll} /> : undefined}
            >
                <TextArea
                    label="Today’s note"
                    isLabelHidden
                    placeholder={`What did ${first} do well, or find hard?`}
                    rows={3}
                    value={note}
                    onChange={(event) => {
                        onNoteChange?.(event.target.value);
                        change(event.target.value);
                    }}
                    caption={caption}
                    isInvalid={long || failed}
                    errorMessage={errorMessage}
                />
                <VisuallyHidden role="status">{saved ? 'Note saved' : ''}</VisuallyHidden>
            </Section>
        </div>
    );

    const goals = (
        <EmptyState
            spacing="compact"
            header="No goals yet"
            description={`Goals show up here after ${first}’s first goal check-in.`}
        />
    );

    const allNotes = (
        <div ref={notesView} style={STACK} data-panel="all-notes">
            <div>
                <Button text="Back" iconBefore="arrow-left" appearance="subtle" spacing="compact" onClick={back} />
            </div>
            <Section title="All notes" description={`All notes about ${first} from every tutor, newest first.`}>
                <div style={NOTES}>
                    {notes.map((n, index) => (
                        <Comment key={`${n.when}-${index}`} author={n.author} time={n.when} content={n.text} />
                    ))}
                </div>
            </Section>
        </div>
    );

    const tabs = view === 'main' ? [
        { key: 'tips', label: 'Tips and notes', content: tipsAndNotes },
        { key: 'goals', label: 'Goals', content: goals },
    ] : undefined;

    return (
        <InPlaceModalLayer show={show} onClose={onClose}>
            <Modal
                show={show}
                inline
                screenWidth="100%"
                screenHeight="100%"
                width="8-col"
                height="fill"
                header={header}
                ariaLabel={student.name}
                tabs={tabs}
                activeTab={tab}
                onTabChange={setTab}
                onClose={onClose}
            >
                {view === 'notes' ? allNotes : null}
            </Modal>
        </InPlaceModalLayer>
    );
};

const tipShape = PropTypes.shape({
    kind: PropTypes.oneOf(TIP_KINDS).isRequired,
    text: PropTypes.string.isRequired,
    why: PropTypes.string.isRequired,
    tutors: PropTypes.number.isRequired,
    sessions: PropTypes.number.isRequired,
    lastSeen: PropTypes.string.isRequired,
});

const noteShape = PropTypes.shape({
    when: PropTypes.string.isRequired,
    author: PropTypes.string.isRequired,
    text: PropTypes.string.isRequired,
});

StudentPopup.propTypes = {
    /** The student, as Work with students lists them: `{ id, name, firstName, goalStatus }`. */
    student: PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        firstName: PropTypes.string,
        goalStatus: PropTypes.oneOf(GOAL_STATUSES),
    }).isRequired,
    /** Whether the pop-up is open. */
    show: PropTypes.bool,
    /** Sessions left this period, for the header tag; none shows no tag. */
    sessionsLeft: PropTypes.number,
    /** The student's tips (`STUDENT_TIPS`): `{ kind, text, why, tutors, sessions, lastSeen }` each; none shows the empty state. */
    tips: PropTypes.arrayOf(tipShape),
    /** Every tutor's notes about the student, newest first (`STUDENT_NOTES`): `{ when, author, text }` each. */
    notes: PropTypes.arrayOf(noteShape),
    /** When the AI summary was last updated, as the Tips line writes it. */
    updated: PropTypes.string,
    /** Today's note as the host keeps it. */
    note: PropTypes.string,
    /** The tab it opens on: `tips` (Tips and notes) or `goals`: a drawn state's story. */
    initialTab: PropTypes.oneOf(['tips', 'goals']),
    /** The view it opens on: `main` (the tabs) or `notes` (All notes): a drawn state's story. */
    initialView: PropTypes.oneOf(['main', 'notes']),
    /** The tip rows open when it first shows, by index (`'0'`, `'1'`, `'2'`): a drawn state's story. */
    initialOpenTips: PropTypes.arrayOf(PropTypes.string),
    /** The note's save state when it first shows, `saved` or `failed`: a drawn state's story. */
    initialSaveStatus: PropTypes.oneOf(['saved', 'failed']),
    /** Called with the note's text on every change. */
    onNoteChange: PropTypes.func,
    /** Saves the note: called with the student's id and the text; reject to show the failure. Resolves by default. */
    onSaveNote: PropTypes.func,
    /** Close, Escape or a press on the Blanket. */
    onClose: PropTypes.func,
};

export { StudentPopup };
export default StudentPopup;
