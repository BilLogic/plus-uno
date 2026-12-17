import React from 'react';
import PropTypes from 'prop-types';

import { PageHeader, Sidebar } from '@/components';
import { Frame, Page } from '@/templates';

import { TUTOR } from '../fixtures.js';
import { REFLECTIONS_SIDEBAR_GROUPS, REFLECTIONS_SIDEBAR_TABS } from '../reflections/ReflectionsPage.jsx';
import { LEAD_STUDENTS, LEAD_TUTOR, STUDENTS_SUBTITLES, TUTOR_STUDENTS } from './fixtures.js';
import StudentsTable, { VIEWS } from './StudentsTable.jsx';

export { StudentsTable, StudentsTable as StudentsList, VIEWS };

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation', 'Search', 'Loading', 'Empty', 'Overflow', 'Indicators'];

/**
 * The drawn states of the page: whose students it lists, and what the list is
 * doing. `noMatch` opens on a search that finds no one.
 */
export const STUDENTS_STATES = {
    default: { role: 'tutor', students: TUTOR_STUDENTS },
    noMatch: { role: 'tutor', students: TUTOR_STUDENTS, search: 'Jaylen' },
    loading: { role: 'tutor', students: TUTOR_STUDENTS, isLoading: true },
    lead: { role: 'lead', students: LEAD_STUDENTS },
};

// A lead tutor's Sidebar has no lessons left to count and no unseen feedback.
const LEAD_SIDEBAR_GROUPS = REFLECTIONS_SIDEBAR_GROUPS.map((group) => ({
    ...group,
    items: group.items.map(({ count, countLabel, ...item }) => item),
}));

/** The Sidebar the boards draw on Students, by who is signed in. */
const SIDEBARS = {
    tutor: { account: TUTOR, inboxCount: 3, lessonsLeft: 2, groups: REFLECTIONS_SIDEBAR_GROUPS },
    lead: { account: LEAD_TUTOR, inboxCount: 1, groups: LEAD_SIDEBAR_GROUPS },
};

/**
 * The Sidebar on Students: the same rows as on Reflections, with the
 * Students row selected and today's session open as a tab under Sessions.
 */
const StudentsSidebar = ({ role, onInbox }) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="toolkit-students"
        onInbox={onInbox}
        tabs={REFLECTIONS_SIDEBAR_TABS}
        {...SIDEBARS[role]}
    />
);

StudentsSidebar.propTypes = {
    role: PropTypes.oneOf(Object.keys(SIDEBARS)).isRequired,
    onInbox: PropTypes.func.isRequired,
};

/**
 * The body of the Students page (everything inside the Frame): the title,
 * whose students these are, and the Students list.
 */
export const StudentsPageBody = ({ state = 'default', ...listProps }) => {
    const { role, students, search, isLoading } = STUDENTS_STATES[state];
    return (
        <Page
            header={(
                <PageHeader
                    title="Students"
                    bottomBar={<p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>{STUDENTS_SUBTITLES[role]}</p>}
                />
            )}
        >
            <StudentsTable
                // A drawn state starts the list afresh: its view, search, sort and page.
                key={state}
                students={students}
                isLoading={Boolean(isLoading)}
                {...(search ? { defaultSearch: search } : {})}
                {...listProps}
            />
        </Page>
    );
};

StudentsPageBody.propTypes = {
    /** Which drawn state the page opens in: `default` (a tutor's 27), `noMatch` (a search for "Jaylen"), `loading` or `lead` (a lead tutor's 189, paged at 50). */
    state: PropTypes.oneOf(Object.keys(STUDENTS_STATES)),
    /** The view, `all`, `support` or `reward`. When omitted, the list manages its own. */
    view: PropTypes.oneOf(VIEWS.map((v) => v.key)),
    /** Called with the view's key when the tutor picks another. */
    onViewChange: PropTypes.func,
    /** The search by name. When omitted, the list manages its own. */
    search: PropTypes.string,
    /** Called with the search text on every edit. */
    onSearchChange: PropTypes.func,
    /** The page shown, from 1. When omitted, the list manages its own. */
    page: PropTypes.number,
    /** Called with the page the pager asks for. */
    onPageChange: PropTypes.func,
    /** A row or a student's name: called with the student. */
    onOpenStudent: PropTypes.func,
    /** A row's Actions button: called with the student. */
    onStudentActions: PropTypes.func,
};

/**
 * Toolkit › Students: everyone a tutor has tutored this semester, in the
 * Frame with the PLUS Sidebar. Views and a search narrow the list, which
 * pages past 50 students. Everything is read from the Students fixtures in
 * memory; a row reports its student through a callback, and nothing opens
 * yet.
 */
const StudentsPage = ({ onInbox = () => {}, ...bodyProps }) => (
    <Frame sidebarDocked sidebar={<StudentsSidebar role={STUDENTS_STATES[bodyProps.state ?? 'default'].role} onInbox={onInbox} />}>
        <StudentsPageBody {...bodyProps} />
    </Frame>
);

StudentsPage.propTypes = {
    ...StudentsPageBody.propTypes,
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default StudentsPage;
