import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { REFLECTIONS_PAGE } from '../fixtures.js';
import NoShowFlow from '../no-show/NoShowFlow.jsx';
import ReflectionFlow from '../reflection/ReflectionFlow.jsx';
import { SUBMITTED_REFLECTION_ANSWERS } from '../reflection/ReflectionFlow.fixtures.js';
import ReportFlow from '../report/ReportFlow.jsx';
import ReflectionsPage, { BANNER } from './ReflectionsPage.jsx';

/**
 * Toolkit › Reflections as one journey: the list, and the form each row
 * opens for that row's session (`row.session`; a row without one
 * opens its form's own sample session). Which screen shows is in-memory
 * state here: nothing changes the URL, and a reload starts on the list.
 *
 * A form opens with focus on its page title. Every way out of it (its
 * Sidebar back arrow, Save and exit, or its confirmation's Back to
 * reflections) returns to the list as drawn, with focus on the name
 * of the row that opened it, or on the banner's Button. The Due banner's Write reflection opens the first owed row, in
 * list order, with that row's own action. What the list shows after a form is
 * sent is not drawn, so the list does not change.
 */
const ReflectionsJourney = ({ state = 'owed' }) => {
    const rows = REFLECTIONS_PAGE[state].reflections;
    // The open form: the row and what it opens, or null for the list.
    const [open, setOpen] = useState(null);
    // What takes focus back on the list: a row's id for its name, or the banner's Button.
    const [returnTo, setReturnTo] = useState(null);
    const formRoot = useRef(null);

    // A form opens with focus on its page title, so a screen reader starts there.
    useEffect(() => {
        if (!open) return;
        const title = formRoot.current?.querySelector('h1');
        if (!title) return;
        title.tabIndex = -1;
        title.focus();
    }, [open]);

    const openRow = (row, action, from = row.id) => {
        setReturnTo(from);
        setOpen({ row, action });
    };
    const backToList = () => setOpen(null);

    if (open) {
        const { row, action } = open;
        const shared = { session: row.session, onLeave: backToList };
        return (
            <div ref={formRoot} style={{ display: 'contents' }}>
                {action === 'write' ? <ReflectionFlow from="reflections" {...shared} /> : null}
                {action === 'explain-absence' ? <NoShowFlow {...shared} /> : null}
                {action === 'report' ? <ReportFlow {...shared} /> : null}
                {action === 'view' ? (
                    <ReflectionFlow
                        from="reflections"
                        readOnly
                        initialScreen="students"
                        initialAnswers={SUBMITTED_REFLECTION_ANSWERS}
                        {...shared}
                    />
                ) : null}
            </div>
        );
    }

    // The fixtures list rows in the table's own order, owed first.
    const firstOwed = rows.find((row) => row.owed);
    return (
        <ReflectionsPage
            state={state}
            returnFocusTo={returnTo}
            onOpen={openRow}
            onWriteReflection={() => openRow(firstOwed, firstOwed.owed, BANNER)}
        />
    );
};

ReflectionsJourney.propTypes = {
    /** Which drawn state the list opens in: `owed` (board 1.1) or `caughtUp` (board 1.2), the two with reflections to open. */
    state: PropTypes.oneOf(['owed', 'caughtUp']),
};

export default ReflectionsJourney;
