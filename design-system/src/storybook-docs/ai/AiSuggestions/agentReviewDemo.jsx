import React, { useState } from 'react';

import { Page, Section } from '@/components';
import { useAgentReview } from '@/lib/agentReview';
import { ATTENDANCE_REVIEW } from '@/flows/toolkit/session/attendanceReview.js';
import StudentTable from '@/flows/toolkit/session/StudentTable.jsx';
import { AgentReviewStatus, ReviewList } from '@/flows/shared/agentReview/AgentReview.jsx';
import { InAppFrame } from '@/storybook-docs/lib/docs-demo-parts.jsx';

/**
 * The page's two live examples of reviewing several of an agent's changes: the
 * same eight changes to attendance, once as rows of the one table on screen and
 * once across two sessions, so beside the page. Everything on them works.
 */

const student = (id, name, color, goalStatus) => ({ id, name, initials: name.split(' ').map((word) => word[0]).join(''), color, goalStatus });
const STUDENTS = [
    student('ana', 'Ana Reyes', 'blue', 'Checked'),
    student('ben', 'Ben Okafor', 'purple', 'Check due'),
    student('dev', 'Dev Patel', 'teal', 'Checked'),
    student('eli', 'Eli Novak', 'orange', 'To set'),
    student('cleo', 'Cleo Tran', 'green', 'Update due'),
    student('fay', 'Fay Lindqvist', 'magenta', 'Checked'),
    student('gus', 'Gus Moreno', 'blue', 'Check due'),
    student('hana', 'Hana Sato', 'purple', 'Checked'),
];

const BEFORE = { cleo: { attendance: 'Present', engagement: null } };

/** What the agent hands over: a record, a field, the new value and why. */
export const CHANGES = [
    ['ana', 'Present', 'In the call from the start'],
    ['ben', 'Absent', 'Never joined the Zoom call'],
    ['dev', 'Present', 'In the call from the start'],
    ['eli', 'Present', 'In the call from the start'],
    ['cleo', 'Late', 'Joined 12 minutes late. You had marked Present'],
    ['fay', 'Present', 'Joined 1 minute in'],
    ['gus', 'Present', 'In the call from the start'],
    ['hana', 'Present', 'Joined 2 minutes in'],
].map(([record, to, why]) => ({ record, field: 'attendance', to, why }));

const useDemo = (options) => {
    const [records, setRecords] = useState(BEFORE);
    const save = (id, record) => setRecords((all) => ({ ...all, [id]: record }));
    const review = useAgentReview({ fields: ATTENDANCE_REVIEW, subjects: STUDENTS, records, onSave: save, initialChanges: CHANGES, ...options });
    return { records, save, review };
};

const ALL = STUDENTS.map(({ id }) => id);

/** Every change is a row of the one table on screen. */
export const InTheTable = () => {
    const { records, save, review } = useDemo({ tableIds: ALL });
    return (
        <Section title="Period 3">
            <AgentReviewStatus review={review} />
            <StudentTable students={STUDENTS} recorded={records} onRecord={save} review={review} />
        </Section>
    );
};

const PERIOD_3 = STUDENTS.slice(0, 4);
const ACROSS = STUDENTS.map((each) => ({ ...each, where: PERIOD_3.includes(each) ? 'Period 3' : 'Period 5' }));

/** The changes reach a second session, so they sit in a list beside the page. A test hands the plan over itself, through `proposeRef`, and may keep a `chat` in the Panel until then. */
export const BesideThePage = ({ initialChanges = CHANGES, proposeRef, chat }) => {
    const { records, save, review } = useDemo({ subjects: ACROSS, tableIds: PERIOD_3.map(({ id }) => id), initialChanges });
    if (proposeRef) proposeRef.current = review.propose;
    return (
        <InAppFrame
            activeTabId="toolkit"
            height="720px" // docs-literal: room for the whole list
            panel={review.view === 'list' || !chat ? <ReviewList review={review} /> : chat}
            panelKind="ai"
            panelLabel="Changes to review"
            panelOpen={review.view === 'list' || Boolean(chat)}
            onPanelOpenChange={(isOpen) => { if (!isOpen) review.close(); }}
            panelStorageKey={null}
            panelTakesFocus={review.takesFocus}
        >
            <Page title="Work with students">
                <Section title="Period 3">
                    <AgentReviewStatus review={review} />
                    <StudentTable students={PERIOD_3} recorded={records} onRecord={save} review={review} />
                </Section>
            </Page>
        </InAppFrame>
    );
};
