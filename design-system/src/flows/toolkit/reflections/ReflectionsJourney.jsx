import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { REFLECTIONS_PAGE } from '../fixtures.js';
import NoShowFlow from '../no-show/NoShowFlow.jsx';
import ReflectionFlow from '../reflection/ReflectionFlow.jsx';
import ReportFlow from '../report/ReportFlow.jsx';
import ReflectionsPage from './ReflectionsPage.jsx';
import { SUBMITTED_REFLECTION_ANSWERS } from './ReflectionsJourney.fixtures.js';

/** Owed rows first, as the list orders them, then submitted ones newest first. */
const inListOrder = (rows) => [
    ...rows.filter((row) => row.owed),
    ...rows.filter((row) => !row.owed).sort((a, b) => b.sortDate.localeCompare(a.sortDate)),
];

/** A row once its form is sent: it reads as the submitted rows do, Submitted with View. */
const asSubmitted = (row) => ({ ...row, owed: null, due: null });

/**
 * Toolkit › Reflections as one journey: the list, and the form each row's
 * Button opens for that row's session (`row.session`; a row without one
 * opens its form's own sample session). Which screen shows, and the rows
 * themselves, are in-memory state here: nothing changes the URL, and a
 * reload starts on the list as the fixtures draw it.
 *
 * Every way out of a form (its Sidebar back arrow, Save and exit, or its
 * confirmation's Back to reflections) returns to the list, with focus on the
 * Button of the row it was opened from. A form sent turns its row Submitted,
 * with View, and the Due banner's count follows. The banner's Write
 * reflection opens the nearest owed reflection to write.
 */
const ReflectionsJourney = ({ state = 'owed' }) => {
    const [rows, setRows] = useState(() => REFLECTIONS_PAGE[state].reflections);
    // The open form: the row and the action its Button named, or null for the list.
    const [open, setOpen] = useState(null);
    // The row whose Button takes focus back on the list.
    const [returnTo, setReturnTo] = useState(null);

    const openRow = (row, action) => {
        setReturnTo(row.id);
        setOpen({ row, action });
    };
    const backToList = () => setOpen(null);
    const submitted = () => {
        const { id } = open.row;
        setRows((all) => inListOrder(all.map((row) => (row.id === id ? asSubmitted(row) : row))));
    };

    const shared = { onLeave: backToList, onSubmitted: submitted, ...(open?.row.session ? { session: open.row.session } : {}) };

    if (open?.action === 'write') return <ReflectionFlow from="reflections" {...shared} />;
    if (open?.action === 'explain-absence') return <NoShowFlow {...shared} />;
    if (open?.action === 'report') return <ReportFlow {...shared} />;
    if (open?.action === 'view') {
        return (
            <ReflectionFlow
                from="reflections"
                readOnly
                initialScreen="students"
                initialAnswers={SUBMITTED_REFLECTION_ANSWERS}
                {...shared}
            />
        );
    }

    const nextToWrite = rows.find((row) => row.owed === 'write');
    return (
        <ReflectionsPage
            state={state}
            reflections={rows}
            returnFocusTo={returnTo}
            onOpen={openRow}
            onWriteReflection={() => nextToWrite && openRow(nextToWrite, 'write')}
        />
    );
};

ReflectionsJourney.propTypes = {
    /** Which drawn state the list opens in: `owed` (board 1.1) or `caughtUp` (board 1.2). */
    state: PropTypes.oneOf(Object.keys(REFLECTIONS_PAGE)),
};

export default ReflectionsJourney;
