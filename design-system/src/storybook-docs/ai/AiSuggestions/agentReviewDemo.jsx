import React, { useState } from 'react';

import { AiChat, Page, Section, Sidebar } from '@/components';
import { useAgentReview } from '@/lib/agentReview';
import { ATTENDANCE_REVIEW } from '@/flows/toolkit/session/attendanceReview.js';
import StudentTable from '@/flows/toolkit/session/StudentTable.jsx';
import { AgentReviewStatus, ReviewList } from '@/flows/shared/agentReview/AgentReview.jsx';
import { ACCOUNT, InAppFrame } from '@/storybook-docs/lib/docs-demo-parts.jsx';

/**
 * The page's two live examples of reviewing several of an agent's changes: the
 * same eight changes to attendance, once as rows of the one table on screen and
 * once across two sessions, so beside the page. Everything on them works.
 */

const student = (id, name, goalStatus) => ({ id, name, initials: name.split(' ').map((word) => word[0]).join(''), goalStatus });
const STUDENTS = [
    student('ana', 'Ana Reyes', 'Checked'),
    student('ben', 'Ben Okafor', 'Check due'),
    student('dev', 'Dev Patel', 'Checked'),
    student('eli', 'Eli Novak', 'To set'),
    student('cleo', 'Cleo Tran', 'Update due'),
    student('fay', 'Fay Lindqvist', 'Checked'),
    student('gus', 'Gus Moreno', 'Check due'),
    student('hana', 'Hana Sato', 'Checked'),
];

const BEFORE = { cleo: { attendance: 'Present', engagement: null } };

/** What the agent hands over: a record, a field, the new value and why. */
export const CHANGES = [
    ['ana', 'Present', 'In the call from the start'],
    ['ben', 'Absent', 'Never joined the Zoom call'],
    ['dev', 'Present', 'In the call from the start'],
    ['eli', 'Present', 'In the call from the start'],
    ['cleo', 'Late', 'Joined 12 minutes late. Was marked Present'],
    ['fay', 'Present', 'Joined 1 minute in'],
    ['gus', 'Present', 'In the call from the start'],
    ['hana', 'Present', 'Joined 2 minutes in'],
].map(([record, to, why]) => ({ record, field: 'attendance', to, why }));

const useDemo = ({ answerTo, ...options }) => {
    const [records, setRecords] = useState(BEFORE);
    const save = (id, record) => { setRecords((all) => ({ ...all, [id]: record })); return answerTo?.(id); };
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

/** The changes reach a second session, so they sit in a list beside the page. A test hands the plan over itself, through `proposeRef`, and may keep a `chat` in the Panel until then. `answerTo` gives the server's answer to a save, for one that hangs. With `isAcross` off, every change is a row of the one table here, as in an app: that table while it fits, and the list on a phone. */
export const BesideThePage = ({ initialChanges = CHANGES, proposeRef, chat, answerTo, isAcross = true }) => {
    const students = isAcross ? PERIOD_3 : STUDENTS;
    const { records, save, review } = useDemo({ subjects: isAcross ? ACROSS : STUDENTS, tableIds: students.map(({ id }) => id), initialChanges, answerTo });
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
                    <StudentTable students={students} recorded={records} onRecord={save} review={review} />
                </Section>
            </Page>
        </InAppFrame>
    );
};

// A reply longer than the chat is tall.
const THIS_WEEK = STUDENTS.flatMap(({ name }) => [`${name} joined Monday’s session.`, `${name} worked on fractions.`, `${name} has a goal check next week.`]).join('\n\n');

/** The person asks in the page's own AI chat, open full screen, which covers the page the review is on. `isAcross` puts the review in the list. */
export const FromTheChat = ({ isAcross = false, proposeRef }) => {
    const { records, save, review } = useDemo({
        subjects: isAcross ? ACROSS : STUDENTS, tableIds: isAcross ? PERIOD_3.map(({ id }) => id) : ALL, initialChanges: null,
    });
    if (proposeRef) proposeRef.current = review.propose;
    const respond = async (text) => {
        if (!/attendance/i.test(text)) return THIS_WEEK;
        review.propose(CHANGES);
        return 'I read the Zoom call and suggested attendance for all 8 students. You decide what to keep.';
    };
    const list = review.view === 'list' && {
        panel: <ReviewList review={review} />,
        panelLabel: 'Changes to review',
        panelOpen: true,
        onPanelOpenChange: (isOpen) => { if (!isOpen) review.close(); },
        panelTakesFocus: review.takesFocus,
    };
    return (
        <div style={{ height: '100vh' }}>
            <AiChat
                sidebar={<Sidebar user="tutor" activeTabId="toolkit" account={ACCOUNT} />}
                defaultMode="fullscreen"
                defaultOpen
                storageKey={null}
                panelStorageKey={null}
                respond={respond}
                pageNotice={review.notice}
                {...list}
            >
                <Page title="Work with students">
                    <Section title="Period 3">
                        <AgentReviewStatus review={review} />
                        <StudentTable students={isAcross ? PERIOD_3 : STUDENTS} recorded={records} onRecord={save} review={review} />
                    </Section>
                </Page>
            </AiChat>
        </div>
    );
};
