import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { EmptyState, Modal, SearchField, SectionMessage, VisuallyHidden } from '@/components';

import FoundGroup, { foundShape } from './FoundGroup.jsx';
import { findStudents, LEAST, lettersIn } from './studentSearch.js';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Search', 'Errors', 'Empty'];

const column = (gap) => ({ display: 'flex', flexDirection: 'column', gap });
const SUBTLE = { color: 'var(--ds-text-subtle)' };

const confirmOf = (tutor) => `Adds ${tutor.name} to this session, marked Present\nThe session goes on their schedule`;

/**
 * Add a tutor who joined but isn't on the session, by looking for them. It is
 * Add student's search, over tutors: whoever is already in the session shows
 * first with no Add, so nobody is added twice, and an account email tells two
 * with one name apart. Every tutor has an account, so none is ever created here.
 */
const AddTutorModalLeadTutor = ({ open, inSession, everyTutor, onAdd, onClose, inline, defaultSearch = '' }) => {
    const searchRef = useRef(null);
    const [search, setSearch] = useState(defaultSearch);
    const [sending, setSending] = useState(null);
    const [failed, setFailed] = useState(null);
    const isSending = useRef(false);

    useEffect(() => {
        if (!open) return undefined;
        // After the Modal has placed focus on its first control, Close.
        const timer = setTimeout(() => searchRef.current?.focus(), 0);
        return () => clearTimeout(timer);
    }, [open]);

    const query = search.trim();
    const hasSearched = lettersIn(query) >= LEAST;
    const found = findStudents(query, { inSession, atSchool: everyTutor });
    const total = found.here.length + found.atSchool.length + found.maybe.length;

    const add = async (tutor) => {
        if (isSending.current) return;
        isSending.current = true;
        setSending(tutor.id);
        setFailed(null);
        try {
            await onAdd(tutor);
        } catch {
            // The search stays, to try again.
            setFailed(tutor.name.split(' ')[0]);
        } finally {
            isSending.current = false;
            setSending(null);
        }
    };
    const row = { sending, onAdd: add, confirmOf };

    return (
        <Modal open={open} inline={inline} width="6-col" title="Add tutor" onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
            <div style={column('var(--stack-lg)')}>
                {failed && (
                    <SectionMessage appearance="danger" title={`${failed} wasn’t added`} dismissible={false} headingLevel={2}>
                        Check your connection, then try again.
                    </SectionMessage>
                )}
                <div style={column('var(--stack-sm)')}>
                    <SearchField
                        inputRef={searchRef}
                        placeholder="Name"
                        label="Find a tutor by name"
                        value={search}
                        onValueChange={(value) => {
                            setSearch(value);
                            setFailed(null);
                        }}
                    />
                    <span className="body-sm" style={SUBTLE} role="status">
                        {!hasSearched && 'Type the name you see in Zoom. A first name is enough.'}
                        {hasSearched && total > 0 && `${total} ${total === 1 ? 'tutor' : 'tutors'} found`}
                        {hasSearched && total === 0 && <VisuallyHidden>No tutor found</VisuallyHidden>}
                    </span>
                </div>
                {hasSearched && total === 0 && (
                    <EmptyState spacing="compact" header="No tutor found" description="Every tutor has an account. Check the spelling, or ask them which name is on theirs." />
                )}
                {hasSearched && (
                    <>
                        <FoundGroup key={`here-${query}`} title="In this session" people={found.here} {...row} />
                        <FoundGroup key={`others-${query}`} title="Not in this session" people={found.atSchool} {...row} />
                        <FoundGroup key={`maybe-${query}`} title="Possible matches" hint="Not sure? Ask the tutor if this is them." people={found.maybe} {...row} />
                    </>
                )}
            </div>
        </Modal>
    );
};

AddTutorModalLeadTutor.propTypes = {
    /** Whether it is open. */
    open: PropTypes.bool,
    /** The session's tutors now, the lead included: `{ id, name, email }` each. They are found first and can't be added again. */
    inSession: PropTypes.arrayOf(foundShape).isRequired,
    /** Every active tutor, those in the session included: `{ id, name, email }` each. Leave inactive accounts out. */
    everyTutor: PropTypes.arrayOf(foundShape).isRequired,
    /** Called with the tutor picked. Reject to show the failure; the search stays. */
    onAdd: PropTypes.func.isRequired,
    /** Called when it asks to close. */
    onClose: PropTypes.func.isRequired,
    /** Draws it in its nearest positioned ancestor, for docs and stories. */
    inline: PropTypes.oneOf([true, false, 'static']),
    /** The search it opens with. */
    defaultSearch: PropTypes.string,
};

export default AddTutorModalLeadTutor;
