import React from 'react';
import PropTypes from 'prop-types';

import { Frame, Heading, Page, PageHeader } from '@/components';

import { SUPERVISOR_ACCOUNT } from '../tutors/fixtures.js';
import RosterCheckForm from './RosterCheckForm.jsx';
import { STUDENTS } from './studentFixtures.js';
import { classOf } from './studentModel.js';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Empty', 'Loading', 'Errors', 'Common actions'];

/**
 * The page a teacher lands on from the email: no Sidebar and no log-in, since teachers have no PLUS account.
 *
 * Needs a privacy check before it goes live: whoever has the link sees the students' names until it stops working.
 */
const RosterCheckPage = ({ classId = 'whitaker-7', students = STUDENTS, supervisor = SUPERVISOR_ACCOUNT.name, ...form }) => {
    const roster = classOf(classId);
    // Only what the page shows: a legal name, school ID or anything else on the record must not travel with an open link.
    const onRoster = students.filter((s) => s.classId === classId && s.status === 'active').map(({ id, name }) => ({ id, name }));
    return (
        <Frame surfaceDirect>
            <Page
                header={(
                    <PageHeader
                        disableTitleStyles
                        title={(
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                <Heading size="xxl">Check your PLUS roster</Heading>
                                <p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                                    {`${roster.teacher}, Grade ${roster.grade} math · ${roster.school}`}
                                </p>
                            </div>
                        )}
                    />
                )}
            >
                <RosterCheckForm roster={roster} students={onRoster} supervisor={supervisor} {...form} />
            </Page>
        </Frame>
    );
};

RosterCheckPage.propTypes = {
    /** The class the link is for. */
    classId: PropTypes.string,
    /** Every student; the page shows the ones on this roster. */
    students: PropTypes.arrayOf(PropTypes.object),
    /** Who reads what is sent. */
    supervisor: PropTypes.string,
};

export default RosterCheckPage;
