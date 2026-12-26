import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { Accordion, Button, Comment, useShowMore } from '@/components';

/** How many past notes the section opens to; the rest wait behind Show all. */
const PAST_NOTES_SHOWN = 3;
/** The sample data marks the signed-in tutor's notes with this author; a server would filter by tutor. */
const OWN_NOTES_AUTHOR = 'You';

const LIST = { display: 'flex', flexDirection: 'column' };
// Under Today's note, with its caption between.
const SECTION = { marginBlockStart: 'var(--stack-md)' };

/**
 * The signed-in tutor's own earlier notes about a student, newest first, as
 * the notes arrive: every tutor's, so the others' and the blank ones drop.
 * Today's note is the host's `note`, never one of these, so it is not here.
 */
export const pastNotesOf = (notes) => notes.filter((note) => note.author === OWN_NOTES_AUTHOR && !note.current && note.text.trim() !== '');

/**
 * Your past notes ({count}): a collapsed section under Today's note that
 * opens to the latest 3 of the tutor's own earlier notes, each dated and
 * read-only. With more than 3, Show all {count} notes opens the rest in
 * place and Show fewer notes folds them back. With none, nothing shows.
 * The pop-up gets every note here; a server would send the count and the
 * latest 3 and load the rest on Show all.
 */
const PastNotes = ({ notes = [], defaultOpen = false, defaultShowAll = false }) => {
    const [all, setAll] = useState(defaultShowAll);
    const past = pastNotesOf(notes);
    const more = past.length > PAST_NOTES_SHOWN;
    const shown = all ? past : past.slice(0, PAST_NOTES_SHOWN);
    const { buttonRef, press } = useShowMore({ shown: shown.length, total: past.length, noun: 'notes' });
    if (!past.length) return null;

    return (
        <Accordion
            flush
            defaultValue={defaultOpen ? 'past-notes' : undefined}
            style={SECTION}
            items={[{
                value: 'past-notes',
                header: `Your past notes (${past.length})`,
                body: (
                    <div style={LIST} data-testid="student-popup-past-notes">
                        {shown.map((note, index) => (
                            // Rows show the date and the text and no author: the section's title already says whose they are.
                            <Comment key={`${note.when}-${index}`} time={note.when} content={note.text} />
                        ))}
                        {more ? (
                            // In a row of its own so the Button hugs its label, not the column's width.
                            <div><Button
                                ref={buttonRef}
                                text={all ? 'Show fewer notes' : `Show all ${past.length} notes`}
                                appearance="subtle"
                                spacing="compact"
                                aria-expanded={all}
                                onClick={press(() => setAll(!all))}
                            /></div>
                        ) : null}
                    </div>
                ),
            }]}
        />
    );
};

PastNotes.propTypes = {
    /** Notes from earlier sessions only: the current session's note is the editable field and is never in this list. */
    notes: PropTypes.arrayOf(PropTypes.shape({
        when: PropTypes.string.isRequired,
        author: PropTypes.string.isRequired,
        text: PropTypes.string.isRequired,
    })),
    /** Whether the section starts opened: a drawn state's story. */
    defaultOpen: PropTypes.bool,
    /** Whether all notes start shown: a drawn state's story. */
    defaultShowAll: PropTypes.bool,
};

export default PastNotes;
