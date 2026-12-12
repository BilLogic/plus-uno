import React from 'react';
import PropTypes from 'prop-types';

import { Flag, FlagGroup, Icon } from '@/components';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Notifications'];

/** The stack's test id, so the page can find the Flags' buttons and tell when focus is inside one. */
export const TAKE_FILL_IN_FLAGS = 'take-fill-in-flags';

/** "Fri, Nov 20" as a Flag writes it: "Fri Nov 20". */
const flagDate = (date) => date.replace(',', '');

/**
 * The result of taking a fill-in, top right on the Sessions page: a Flag that
 * says the tutor is on the session with Undo, or, when another tutor took it
 * first, a warning Flag that sends them back to Open to you. Taking goes
 * straight through, so this Flag is the only confirmation.
 */
const TakeFillInFlag = ({ result = null, session, onUndo, onDismiss, containerPosition = 'absolute' }) => {
    const where = session ? `${session.school}, ${flagDate(session.date)}` : '';
    return (
        <FlagGroup position="top-end" containerPosition={containerPosition} data-testid={TAKE_FILL_IN_FLAGS}>
            <Flag
                show={result === 'taken'}
                icon={<Icon name="circle-check" color="success" />}
                title={`You're on ${where}`}
                actions={[{ text: 'Undo', onClick: () => onUndo?.() }]}
                onDismiss={() => onDismiss?.()}
            >
                Added to your schedule.
            </Flag>
            <Flag
                show={result === 'takenFirst'}
                icon={<Icon name="triangle-exclamation" color="warning" />}
                title="That fill-in was just taken"
                // It names what to do next, so it waits for its × rather than leaving on its own.
                autohide={false}
                onDismiss={() => onDismiss?.()}
            >
                {`Another tutor took ${where} first. Pick another one from Open to you.`}
            </Flag>
        </FlagGroup>
    );
};

TakeFillInFlag.propTypes = {
    /** Which result shows: `taken` (the tutor is on it, with Undo), `takenFirst` (another tutor took it first), or none. */
    result: PropTypes.oneOf(['taken', 'takenFirst', null]),
    /** The fill-in the result is about: its `school` and `date`. Kept while the Flag leaves. */
    session: PropTypes.shape({
        school: PropTypes.string.isRequired,
        date: PropTypes.string.isRequired,
    }),
    /** Undo on the taken Flag: gives the fill-in back. */
    onUndo: PropTypes.func,
    /** The Flag's ×, or its timeout on the taken Flag. */
    onDismiss: PropTypes.func,
    /** Where the stack sits: `absolute` to the page (default) or `static` in its place. */
    containerPosition: PropTypes.oneOf(['absolute', 'static', 'fixed']),
};

export { TakeFillInFlag };
export default TakeFillInFlag;
