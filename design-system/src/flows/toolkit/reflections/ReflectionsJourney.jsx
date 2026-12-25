import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { REFLECTIONS_PAGE } from '../fixtures.js';
import NoShowFlow from '../no-show/NoShowFlow.jsx';
import ReflectionFlow from '../reflection/ReflectionFlow.jsx';
import ReportFlow from '../report/ReportFlow.jsx';
import useSessionForms from '../useSessionForms.js';
import SubmitFailedFlags from '../SubmitFailedFlags.jsx';
import ReflectionsPage, { BANNER } from './ReflectionsPage.jsx';
import useReflectionsList from './useReflectionsList.js';

/**
 * Toolkit › Reflections as one journey: the list, and the form each row
 * opens for that row's session (`row.session`; a row without one
 * opens its form's own sample session). Which screen shows is in-memory
 * state here: nothing changes the URL, and a reload starts on the list.
 *
 * A form opens with focus on its page title. Every way out of it (its
 * Sidebar back arrow, Save and exit, or its confirmation's Back to
 * reflections) returns to the list as the tutor left it, its view, sort and
 * page included, with focus on the name of the row that opened it, or on the
 * banner's Button. What the tutor wrote is kept too, for as long as this is
 * on the page: the row opens again on the same step with the same answers,
 * until they are sent. The Due banner's Write reflection opens the first owed row, in
 * list order, with that row's own action. What the list shows after a form is
 * sent is not drawn, so the list does not change.
 */
const ReflectionsJourney = ({ state = 'owed', onSubmitForm }) => {
    const rows = REFLECTIONS_PAGE[state].reflections;
    // The open form: the row and what it opens, or null for the list.
    const [open, setOpen] = useState(null);
    // What takes focus back on the list: a row's id for its name, or the banner's Button.
    const [returnTo, setReturnTo] = useState(null);
    const formRoot = useRef(null);
    const forms = useSessionForms({ onSend: onSubmitForm });
    const { listProps } = useReflectionsList();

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
        const props = { ...forms.propsOf(action, row.session?.id ?? row.id), session: row.session, onLeave: backToList };
        return (
            <div ref={formRoot} style={{ display: 'contents' }}>
                {action === 'write' || action === 'view' ? <ReflectionFlow from="reflections" {...props} /> : null}
                {action === 'explain-absence' ? <NoShowFlow {...props} /> : null}
                {action === 'report' ? <ReportFlow {...props} /> : null}
            </div>
        );
    }

    // The fixtures list rows in the table's own order, owed first.
    const firstOwed = rows.find((row) => row.owed);
    return (
        <>
            <ReflectionsPage
                state={state}
                returnFocusTo={returnTo}
                onOpen={openRow}
                onWriteReflection={() => openRow(firstOwed, firstOwed.owed, BANNER)}
                {...listProps}
            />
            <SubmitFailedFlags failures={forms.failures} />
        </>
    );
};

ReflectionsJourney.propTypes = {
    /** Which drawn state the list opens in: `owed` (board 1.1) or `caughtUp` (board 1.2), the two with reflections to open. */
    state: PropTypes.oneOf(['owed', 'caughtUp']),
    /** Sends a form: called with `reflection`, `report` or `absence`, the session's id and the answers. Return a promise and the form waits for it, and says when it fails. */
    onSubmitForm: PropTypes.func,
};

export default ReflectionsJourney;
