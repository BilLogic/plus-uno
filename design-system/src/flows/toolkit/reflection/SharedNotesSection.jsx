import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { AiIcon, Button, Card, TextArea } from '@/components';

export const SHARED_NOTES_ID = 'wrap-up-shared-notes';

const LIST = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' };
const ROW = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' };
const HEAD = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--inline-md)' };
const NAME = { fontWeight: 'var(--type-weight-medium)' };
const TEXT = { margin: 0, overflowWrap: 'anywhere' };
const ACTIONS = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--inline-md)' };
const SOURCE = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', color: 'var(--ds-text-subtle)' };

const SOURCE_TEXT = { polished: 'Polished by AI, wording only', mine: 'Your words', edited: 'Edited by you' };

/** One student's note as it will be shared, with a way back to the tutor's own words and a way to edit it. */
const SharedNote = ({ note, onChoose }) => {
    const { student, mine, polished, using, text } = note;
    const [editing, setEditing] = useState(false);
    const changed = polished !== mine;
    const name = student.firstName;
    let source = SOURCE_TEXT[using];
    if (using === 'polished' && !changed) source = null;

    return (
        <li style={ROW} data-shared-note={student.id}>
            <div style={HEAD}>
                <span className="body-default" style={NAME}>{student.name}</span>
                <div style={ACTIONS}>
                    {!editing && using !== 'mine' && (changed || using === 'edited') ? (
                        <Button
                            appearance="subtle"
                            spacing="compact"
                            text="Use my words"
                            aria-label={`Use my words for ${name}`}
                            onClick={() => onChoose({ from: mine, use: 'mine' })}
                        />
                    ) : null}
                    {!editing && using !== 'polished' && changed ? (
                        <Button
                            appearance="subtle"
                            spacing="compact"
                            text="Use polished"
                            aria-label={`Use the polished note for ${name}`}
                            onClick={() => onChoose(null)}
                        />
                    ) : null}
                    <Button
                        appearance="subtle"
                        spacing="compact"
                        text={editing ? 'Done' : 'Edit'}
                        aria-label={editing ? `Done editing the note about ${name}` : `Edit the note about ${name}`}
                        onClick={() => setEditing(!editing)}
                    />
                </div>
            </div>
            {editing ? (
                <TextArea
                    id={`${SHARED_NOTES_ID}-${student.id}`}
                    aria-label={`Note about ${student.name}`}
                    rows={2}
                    value={text}
                    onChange={(event) => onChoose({ from: mine, text: event.target.value })}
                />
            ) : (
                <p className="body-default" style={TEXT}>{text.trim() ? text : 'Left empty, so nothing is shared.'}</p>
            )}
            {source ? (
                <span className="body-sm" style={SOURCE}>
                    {using === 'polished' ? <AiIcon name="generate" size={12} /> : null}
                    {source}
                </span>
            ) : null}
        </li>
    );
};

SharedNote.propTypes = {
    note: PropTypes.shape({
        student: PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, firstName: PropTypes.string }).isRequired,
        mine: PropTypes.string.isRequired,
        polished: PropTypes.string.isRequired,
        using: PropTypes.oneOf(['polished', 'mine', 'edited']).isRequired,
        text: PropTypes.string.isRequired,
    }).isRequired,
    onChoose: PropTypes.func.isRequired,
};

/** Marks the list as shown to the tutor: Submit holds once for a list that has not been. */
export const markNotesSeen = (section) => { if (section) section.dataset.seen = 'true'; };

/**
 * On Wrap-up, above Submit and never folded away: every student note as it
 * will be shared under the tutor's name. With no notes it draws nothing.
 * Its `data-seen` says whether the end of the list has been on screen.
 */
const SharedNotesSection = ({ notes, onChoose }) => {
    const section = useRef(null);
    const end = useRef(null);
    // The notes as written: a new or rewritten note has not been seen, an edit made here has.
    const written = JSON.stringify(notes.map((note) => [note.student.id, note.mine]));

    useEffect(() => {
        if (!end.current) return undefined;
        delete section.current.dataset.seen;
        const Observer = end.current.ownerDocument.defaultView.IntersectionObserver;
        // Where nothing can say what is on screen, nothing holds Submit.
        if (!Observer) {
            markNotesSeen(section.current);
            return undefined;
        }
        const observer = new Observer((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) markNotesSeen(section.current);
        });
        observer.observe(end.current);
        return () => observer.disconnect();
    }, [written]);

    if (!notes.length) return null;
    return (
        <div ref={section} id={SHARED_NOTES_ID} data-testid="shared-notes-section" role="group" aria-label="Notes you’re sharing" tabIndex={-1} style={{ borderRadius: 'var(--card-radius)' }}>
            <Card
                surface="default"
                title="Notes you’re sharing"
                description="Once sent, fellow tutors and supervisors see these with your name."
                gap="lg"
            >
                <ul style={{ ...LIST, listStyle: 'none', margin: 0, padding: 0 }}>
                    {notes.map((note) => (
                        <SharedNote key={note.student.id} note={note} onChoose={(choice) => onChoose(note.student.id, choice)} />
                    ))}
                </ul>
                <div ref={end} aria-hidden="true" />
            </Card>
        </div>
    );
};

SharedNotesSection.propTypes = {
    /** What `sharedNotesOf` returns. */
    notes: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** Called with a student's id and their choice, or null for the polished note. */
    onChoose: PropTypes.func.isRequired,
};

export default SharedNotesSection;
