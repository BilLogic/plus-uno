import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { REFLECTIONS_PAGE } from '../fixtures.js';
import NoShowFlow from '../no-show/NoShowFlow.jsx';
import ReflectionFlow from '../reflection/ReflectionFlow.jsx';
import ReportFlow from '../report/ReportFlow.jsx';
import ReflectionsPage from './ReflectionsPage.jsx';
import { SUBMITTED_REFLECTION_ANSWERS } from './ReflectionsJourney.fixtures.js';

/**
 * Toolkit › Reflections as one journey: the list, and the form each row's
 * Button opens. Which screen shows is in-memory state here; nothing changes
 * the URL, and a reload starts on the list again. Every way out of a form
 * (its Sidebar back arrow, Save and exit, or its confirmation's Back to
 * reflections) returns to the list.
 */
const ReflectionsJourney = ({ state = 'owed' }) => {
    // The open form: the action a row's Button (or the Due banner) named, or null for the list.
    const [open, setOpen] = useState(null);
    const backToList = () => setOpen(null);

    if (open === 'write') return <ReflectionFlow from="reflections" onLeave={backToList} />;
    if (open === 'explain-absence') return <NoShowFlow onLeave={backToList} />;
    if (open === 'report') return <ReportFlow onLeave={backToList} />;
    if (open === 'view') {
        return (
            <ReflectionFlow
                from="reflections"
                readOnly
                initialScreen="students"
                initialAnswers={SUBMITTED_REFLECTION_ANSWERS}
                onLeave={backToList}
            />
        );
    }

    return (
        <ReflectionsPage
            state={state}
            onOpen={(row, action) => setOpen(action)}
            onWriteReflection={() => setOpen('write')}
        />
    );
};

ReflectionsJourney.propTypes = {
    /** Which drawn state the list opens in: `owed` (board 1.1) or `caughtUp` (board 1.2). */
    state: PropTypes.oneOf(Object.keys(REFLECTIONS_PAGE)),
};

export default ReflectionsJourney;
