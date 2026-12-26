import React from 'react';
import PropTypes from 'prop-types';

import { DynamicTable, LinkButton, StatusTag, Table } from '@/components';
import { usePageNarrow } from '@/lib/pageWidth';

import { ATTENDANCE_TONE } from '../../toolkit/session/StudentTable.jsx';
import { PersonAvatar } from '../sessions/panelPieces.jsx';
import { comingTo, leadOf } from '../sessions/scheduleModel.js';
import { loadingTable, LoadFailed } from '../sessions/tableStates.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Read-only', 'Loading', 'Errors'];

// Column widths, in steps of the smallest width token: a name with its avatar, the longest tag of each column, and "Email".
const WIDTH = {
    tutor: 'calc(var(--width-500) * 2)',
    role: 'calc(var(--width-500) * 2)',
    attendance: 'calc(var(--width-500) * 1.5)',
    contact: 'calc(var(--width-500) * 1.25)',
};

// On a phone the last column is pinned, so Role goes there: who called off stays in view.
// Contact takes the spare width, so the names stay in view too.
const inOrder = (cells, isNarrow) => (isNarrow ? [...cells.filter(({ key }) => key !== 'role'), cells.find(({ key }) => key === 'role')] : cells);

const headFor = (isMarked, isNarrow) => ({
    cells: inOrder([
        { key: 'tutor', content: 'Tutor', width: WIDTH.tutor },
        { key: 'role', content: 'Role', width: WIDTH.role },
        ...(isMarked ? [{ key: 'attendance', content: 'Attendance', width: WIDTH.attendance }] : []),
        { key: 'contact', content: 'Contact', ...(!isNarrow && { width: WIDTH.contact }) },
    ], isNarrow),
});

/** A tutor's part in the session: who leads, who called off and, while nobody leads, who could. */
const roleOf = (tutor, lead, needsLead) => {
    if (tutor.hasCalledOff) return <StatusTag appearance="warning">{tutor.isLead ? 'Lead · called off' : 'Called off'}</StatusTag>;
    if (tutor === lead) return <StatusTag>Lead</StatusTag>;
    return needsLead && tutor.canLead ? <StatusTag>Can lead</StatusTag> : 'Tutor';
};

const attendanceOf = (tutor, attendance) => {
    if (tutor.hasCalledOff) return '—';
    const value = attendance[tutor.id];
    return <StatusTag appearance={ATTENDANCE_TONE[value] ?? 'neutral'}>{value ?? 'Not marked'}</StatusTag>;
};

/**
 * The tutors on one session, for its supervisor: who leads, who called off, who
 * could step in and, once it starts, who the lead has marked. Each has an email
 * link, since contact stays outside the app.
 */
const TutorRosterTable = ({ session, leadName, attendance, needsLead = false, emailOf, status = 'ready', onRetry }) => {
    const isNarrow = usePageNarrow();
    const lead = leadOf(session, leadName);
    const isMarked = Boolean(attendance);
    const head = headFor(isMarked, isNarrow);
    const coming = comingTo(session).length;
    const calledOff = session.tutors.length - coming;
    const about = [
        `${coming} of ${session.seats} tutors`,
        ...(calledOff > 0 ? [`${calledOff} called off`] : []),
        ...(lead ? [`${lead.name} leads`] : []),
    ].join(' · ');
    return (
        <Table data-testid="tutor-roster" title="Roster" description={status === 'ready' && !session.canceled ? about : undefined} isLoading={status === 'loading'}>
            <DynamicTable
                label="Tutors on this session"
                noun="tutors"
                isEndFrozen
                {...(status === 'loading' ? loadingTable(head) : {
                    head,
                    rows: session.tutors.map((tutor) => {
                        const email = emailOf?.(tutor);
                        return {
                            key: tutor.id,
                            cells: inOrder([
                                { key: 'tutor', elemBefore: <PersonAvatar name={tutor.name} />, content: tutor.name },
                                { key: 'role', content: roleOf(tutor, lead, needsLead) },
                                ...(isMarked ? [{ key: 'attendance', content: attendanceOf(tutor, attendance) }] : []),
                                {
                                    key: 'contact',
                                    content: email ? (
                                        <LinkButton appearance="link" spacing="compact" href={`mailto:${email}`} text="Email" aria-label={`Email ${tutor.name}`} />
                                    ) : '—',
                                },
                            ], isNarrow),
                        };
                    }),
                })}
                state={status === 'error' ? 'error' : undefined}
                errorView={<LoadFailed what="The roster" onRetry={onRetry} />}
            />
        </Table>
    );
};

TutorRosterTable.propTypes = {
    /** One of `SESSIONS`. */
    session: PropTypes.object.isRequired,
    /** The tutor made lead since the lead called off. */
    leadName: PropTypes.string,
    /** Each tutor's attendance by id, as the lead marks it: `Present`, `Late` or `Absent`. Left out before the session starts, and the column with it. */
    attendance: PropTypes.objectOf(PropTypes.oneOf(['Present', 'Late', 'Absent'])),
    /** Marks who could lead, while nobody does. */
    needsLead: PropTypes.bool,
    /** A tutor's email, or null. */
    emailOf: PropTypes.func,
    /** Whether the roster is ready, on its way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after it failed to load. */
    onRetry: PropTypes.func,
};

export default TutorRosterTable;
