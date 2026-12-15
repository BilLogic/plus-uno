import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { Accordion, Button, Comment } from '@/components';

/** How many past notes the section opens to; the rest wait behind Show all. */
export const PAST_NOTES_SHOWN = 3;
/** The author a note carries when the signed-in tutor wrote it. */
export const OWN_NOTES_AUTHOR = 'You';

const LIST = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', alignItems: 'flex-start' };
// Under Today's note, with its caption between.
const SECTION = { marginBlockStart: 'var(--stack-md)' };
const NOTES = { display: 'flex', flexDirection: 'column', alignSelf: 'stretch' };

/**
 * The signed-in tutor's own earlier notes about a student, newest first, as
 * the notes arrive: every tutor's, so the others' and the blank ones drop.
 * Today's note is the host's `note`, never one of these, so it is not here.
 */
export const pastNotesOf = (notes) => notes.filter((note) => note.author === OWN_NOTES_AUTHOR && note.text.trim() !== '');

/**
 * Your past notes ({count}): a collapsed section under Today's note that
 * opens to the latest 3 of the tutor's own earlier notes, each dated and
 * read-only. With more than 3, Show all {count} notes opens the rest in
 * place and Show fewer notes folds them back. With none, nothing shows.
 */
const PastNotes = ({ notes }) => {
    const [all, setAll] = useState(false);
    const past = pastNotesOf(notes);
    if (!past.length) return null;

    const more = past.length > PAST_NOTES_SHOWN;
    const shown = all ? past : past.slice(0, PAST_NOTES_SHOWN);
    return (
        <div style={SECTION}>
            <Accordion
                appearance="grouped"
                flush
                items={[{
                    eventKey: 'past-notes',
                    header: `Your past notes (${past.length})`,
                    body: (
                        <div style={LIST} data-testid="student-popup-past-notes">
                            <div style={NOTES}>
                                {shown.map((note, index) => (
                                    <Comment key={`${note.when}-${index}`} time={note.when} content={note.text} />
                                ))}
                            </div>
                            {more ? (
                                <Button
                                    text={all ? 'Show fewer notes' : `Show all ${past.length} notes`}
                                    appearance="subtle"
                                    spacing="compact"
                                    aria-expanded={all}
                                    onClick={() => setAll(!all)}
                                />
                            ) : null}
                        </div>
                    ),
                }]}
            />
        </div>
    );
};

PastNotes.propTypes = {
    /** Every tutor's notes about the student, newest first: `{ when, author, text }` each. */
    notes: PropTypes.arrayOf(PropTypes.shape({
        when: PropTypes.string.isRequired,
        author: PropTypes.string.isRequired,
        text: PropTypes.string.isRequired,
    })).isRequired,
};

export default PastNotes;
