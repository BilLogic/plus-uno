import React from 'react';
import PropTypes from 'prop-types';
import { expect, fn, waitFor, within } from 'storybook/test';

import { Flag, FlagGroup } from '@/components';
import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import RosterChangesSection, { RosterOutcomes, rosterTagOf, shownAs, WalkInPrompt } from '@/flows/toolkit/session/RosterChangesSection.jsx';
import StudentModal from '@/flows/toolkit/session/StudentModal.jsx';
import StudentTable from '@/flows/toolkit/session/StudentTable.jsx';
import {
    MATCH_RECORDS,
    PRE_SESSION_ROSTER,
    REFLECTION_SESSION,
    REPORT_SENT_TIME,
    ROSTER_OUTCOMES,
    SESSIONS_LEFT,
    STUDENT_NOTES,
    STUDENT_TIPS,
    SUPERVISOR,
    WALK_IN,
    WORKING_RECORDED,
} from '@/flows/toolkit/fixtures.js';
import * as stories from './RosterChangesSection.stories.jsx';

const studentOf = (id) => {
    const { name, firstName, goalStatus } = PRE_SESSION_ROSTER.find((s) => s.id === id);
    return { id, name, firstName, goalStatus };
};
const IRIS = studentOf('iris-calloway');
const LENA = studentOf('lena-duarte');
const MOVE = { change: 'moved', detail: "Mr. Osei's class", match: null, note: 'Her schedule changed this week.' };
const SAME = { change: 'same', detail: '', match: MATCH_RECORDS[0].id, note: '' };

const DIALOG = '[role="dialog"]';
const REPORT = `${DIALOG} [data-roster-report]`;

/** In the anatomy, a part that shows in other states only; the default state has no such element, so its number has no marker there. */
const OTHER_STATES = 'Appears in other states: ';

export const ANATOMY = [
    { label: 'Modal', selector: `${DIALOG}`, component: 'Modal, 8 columns', description: 'The student pop-up, switched to the report from Report a roster change in its More menu', side: 'start', at: 'start' },
    { label: 'Title', selector: `${DIALOG} h1`, component: 'Heading', description: '"Report a roster change: {student}"', side: 'top', at: 'start' },
    { label: 'Subline', selector: `${DIALOG} [id$="-report-subline"]`, component: 'Text, small, subtle', description: 'Who approves, and that the student stays on the roster until then; with the matcher, which students it lists', side: 'top', at: 'middle' },
    { label: 'Close', selector: `${DIALOG} .plus-close-btn`, component: 'CloseButton', description: 'Closes the pop-up; nothing is sent', side: 'top', at: 'end' },
    { label: 'What changed?', selector: `${REPORT} [role="radiogroup"]`, component: 'RadioGroup', description: 'Moved to another class, Left the school, Same student as another record, Something else', side: 'start', at: 'start' },
    { label: 'Which class now?', selector: `${REPORT} [data-report-detail]`, component: 'TextField, in the option\'s reveal', description: 'Under Moved to another class, once it is picked', side: 'end', at: 'middle' },
    { label: 'Anything to add?', selector: `${REPORT} textarea`, component: 'TextArea, optional', description: 'A note sent with the request', side: 'end', at: 'end' },
    { label: 'Not now', selector: `${DIALOG} .plus-dialog-footer button:first-child`, component: 'Button, default', description: 'Back to the pop-up, nothing sent', side: 'start', at: 'end' },
    { label: 'Send', selector: `${DIALOG} .plus-dialog-footer button:last-child`, component: 'Button, primary', description: '"Send to {supervisor}"; with something missing, marks the field to fix', side: 'end', at: 'end' },
    { label: 'Pop-up More menu', selector: '[role="menu"]', component: 'DropdownMenu', description: `${OTHER_STATES}from More in the student pop-up's header: Edit preferred name and Report a roster change`, side: 'end', at: 'start' },
    { label: 'Preferred name editor', selector: `${DIALOG} [data-name-edit]`, component: 'Flow-local form: TextField and Buttons', description: `${OTHER_STATES}in place of the pop-up's title: Preferred name, Save and Cancel`, side: 'end', at: 'start' },
    { label: 'Record matcher', selector: `${REPORT} [data-record-matcher]`, component: 'Flow-local: RadioGroup, card, in the option\'s reveal', description: `${OTHER_STATES}under Same student as another record: the school's other records, each with initials, then name over grade, teacher and when last seen; the picked one tagged Selected`, side: 'end', at: 'middle' },
    { label: 'Walk-in prompt', selector: '[data-walk-in]', component: 'SectionMessage, info, with ButtonGroup', description: `${OTHER_STATES}under the list for a student added today: is this their usual class? Each answer is a button`, side: 'end', at: 'end' },
    { label: 'Roster tag', selector: '[data-roster-tag]', component: 'StatusTag with Tooltip', description: `${OTHER_STATES}beside the name, or under it when the column is narrow: Added today (info) or Move pending (warning), its tooltip saying who and when`, side: 'end', at: 'middle' },
    { label: 'Result Flag', selector: '.plus-flag', component: 'Flag', description: `${OTHER_STATES}top right: the name saved, with Undo, or the request sent`, side: 'end', at: 'start' },
    { label: 'Outcome message', selector: '[data-roster-outcome]', component: 'SectionMessage, success or warning', description: `${OTHER_STATES}above Students at the next session, when the supervisor approves or declines`, side: 'end', at: 'start' },
    { label: 'Dismiss', selector: '[data-roster-outcome] button', component: 'SectionMessage close button', description: `${OTHER_STATES}on each outcome message; focus goes to the next message, or the page's title`, side: 'end', at: 'end' },
];

export const RULES = [
    'Report a roster change switches the open student pop-up to the report; it never opens a second Modal. Not now goes back to the pop-up. What was filled in is kept, through Not now and through closing the pop-up, until it is sent or the session ends. Close closes it with nothing sent. A send on its way takes no Not now; Close still works, and a send that then fails raises a danger Flag with Try again.',
    'Single choices use RadioGroup, never a row of custom chips. A choice that needs more asks under itself: Moved to another class asks which class now, and Same student as another record asks which record, from the school\'s own students only. Left the school and Something else ask nothing more.',
    'Optional fields are marked (optional), as Anything to add? is.',
    'Send goes to the session\'s supervisor with only the answers for the change picked. Sent with something missing, the report stays, marks the field to fix and moves focus to it.',
    'Nothing changes on the roster until the supervisor approves: the student stays, tagged Move pending, and the tooltip says who it went to and when. While a report waits, the student\'s More menu offers no second one.',
    'Edit preferred name puts the Preferred name field in place of the pop-up\'s title, with Save and Cancel beside it. The line under it says the legal name doesn’t change, and never what it is; neither does the Flag or Reflect. Enter saves and Escape cancels. Saved, the name shows everywhere in the session view, and a Flag offers Undo; Undo puts the old name back and focus goes to the student\'s row. Saving the name emptied or unchanged is a Cancel.',
    'A student added during the session is tagged Added today and stays on the roster. Under the list, a prompt asks whether this is their usual class; each answer is a button, and pressing one sends it and the prompt goes.',
    'The next session shows the supervisor\'s decisions above Students: approved in success, declined in warning with the reason. Each has a corner Dismiss, and a double press on it dismisses one.',
    'Reflect\'s wrap-up lists the session\'s roster changes: each change sent, pending, then each preferred name saved.',
];

/** Today's roster as the list draws it, with each student's tag. */
const rowsOf = (students, { reports = {}, walkIn } = {}) => students.map((student) => {
    const tag = rosterTagOf(student, { report: reports[student.id], walkIn: walkIn?.student.id === student.id ? walkIn : null, supervisor: SUPERVISOR.name });
    return tag ? { ...student, tag } : student;
});

const FRAME = { position: 'relative', blockSize: 'calc(var(--height-2000) * 2.7)', width: '100%' };
const LIST = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' };

/**
 * Each state as the session view draws it, over a stand-in screen and still
 * (inert): the student pop-up (`report`, the default, or `popup`, with its
 * More menu or name editor open) or Work with students' list (`list`), with
 * its walk-in prompt, outcome messages or Flag.
 */
const Framed = ({
    scene = 'report',
    student = LENA,
    initialReport = MOVE,
    initialNameEdit = false,
    initialMoreOpen = false,
    students = PRE_SESSION_ROSTER,
    recorded = WORKING_RECORDED,
    walkIn,
    outcomes = [],
    flag,
    onSendReport,
    onSavePreferredName,
}) => {
    if (scene === 'list') {
        return (
            <div inert style={FRAME}>
                <div style={LIST}>
                    <RosterOutcomes outcomes={outcomes} supervisor={SUPERVISOR.name} />
                    <StudentTable students={students} recorded={recorded} />
                    {walkIn ? <WalkInPrompt student={walkIn.student} teacher={REFLECTION_SESSION.teacher} /> : null}
                </div>
                {flag ? (
                    <FlagGroup position="top-end" containerPosition="absolute">
                        <Flag {...flag} autohide={false} />
                    </FlagGroup>
                ) : null}
            </div>
        );
    }
    return (
        <div inert style={FRAME}>
            <StudentModal
                show
                student={shownAs(student)}
                sessionsLeft={SESSIONS_LEFT[student.id]}
                tips={STUDENT_TIPS[student.id] ?? []}
                notes={STUDENT_NOTES[student.id] ?? []}
                initialView={scene === 'report' ? 'report' : 'main'}
                initialReport={initialReport}
                initialNameEdit={initialNameEdit}
                initialMoreOpen={initialMoreOpen}
                supervisor={SUPERVISOR.name}
                school={REFLECTION_SESSION.school}
                records={MATCH_RECORDS}
                onSendReport={onSendReport}
                onSavePreferredName={onSavePreferredName}
                onClose={() => {}}
            />
        </div>
    );
};
Framed.propTypes = {
    /** What the state draws: the pop-up on the report (`report`), on its tabs (`popup`), or the list (`list`). */
    scene: PropTypes.oneOf(['report', 'popup', 'list']),
    /** The student the pop-up is for: id, name, first name and goal status. */
    student: StudentModal.propTypes.student,
    /** How the report is filled: `{ change, detail, match, note }`. */
    initialReport: StudentModal.propTypes.initialReport,
    /** Opens with the name editor open. */
    initialNameEdit: PropTypes.bool,
    /** Opens with the More menu open. */
    initialMoreOpen: PropTypes.bool,
    /** The list's students, each with any tag. */
    students: StudentTable.propTypes.students,
    /** What the list has recorded, by student id. */
    recorded: StudentTable.propTypes.recorded,
    /** A walk-in whose prompt shows under the list (`WALK_IN`). */
    walkIn: PropTypes.shape({ student: PropTypes.object.isRequired }),
    /** The supervisor's decisions above the list (`ROSTER_OUTCOMES`). */
    outcomes: RosterOutcomes.propTypes.outcomes,
    /** A Flag at the top right: `{ title, children, actions, timer }`. */
    flag: PropTypes.shape({ title: PropTypes.string.isRequired }),
    /** Send to the supervisor. */
    onSendReport: PropTypes.func,
    /** Save on the name editor. */
    onSavePreferredName: PropTypes.func,
};

const DEFAULT_PROPS = {
    scene: 'report',
    student: LENA,
    initialReport: MOVE,
    onSendReport: fn(),
    onSavePreferredName: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16377:18616"
        part="RosterChangesSection"
        flow="Toolkit"
        component={Framed}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

const dialogOf = (canvasElement) => within(canvasElement.querySelector(DIALOG));
const page = (canvasElement) => within(canvasElement.ownerDocument.body);

/**
 * Toolkit › Parts › Roster changes: a student's preferred name and roster
 * changes in the session view, from the student pop-up's More menu, with the
 * walk-in prompt and the supervisor's decisions around them.
 */
export default {
    title: 'Screens/Toolkit/Sessions/Roster changes section',
    component: RosterChangesSection,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
    render: (args) => <Framed {...args} />,
};

/** The full Part page. */
export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Roster changes section',
    render: renderPage,
    play: async ({ canvasElement }) => {
        // The part opens on its first state; the anatomy draws the default the numbers describe.
        const live = canvasElement.querySelector(`section[aria-labelledby="heading-anatomy"] ${DIALOG}`);
        await expect(live).not.toBeNull();
        await expect(live).toHaveTextContent('Report a roster change: Lena Duarte');
        for (const { label, selector } of ANATOMY.filter((a) => !a.description.startsWith(OTHER_STATES))) {
            await expect(live.ownerDocument.querySelector(`section[aria-labelledby="heading-anatomy"] ${selector}`), `anatomy "${label}" resolves`).not.toBeNull();
        }
    },
};

/* ---------- One state per drawn board ---------- */

/** Walk-in: Ana, added today, tagged Added today; under the list, is this her usual class? */
export const WalkIn = {
    tags: ['!dev'],
    name: 'Walk-in: is this their usual class?',
    args: {
        scene: 'list',
        students: rowsOf([...PRE_SESSION_ROSTER, WALK_IN.student], { walkIn: WALK_IN }),
        recorded: { ...WORKING_RECORDED, [WALK_IN.student.id]: WALK_IN.recorded },
        walkIn: WALK_IN,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(within(canvas.getByRole('row', { name: /Ana Silva/ })).getByText('Added today')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { name: "Is this Ana's usual class?" })).toBeInTheDocument();
        await expect(canvas.getByText("Helps your supervisor keep Ms. Whitaker's roster right.")).toBeInTheDocument();
        await expect(within(canvas.getByRole('group', { name: "Is this Ana's usual class?" })).getAllByRole('button')).toHaveLength(3);
    },
};

/** Test: on a phone the three answers stack, each read whole and inside its card; with room they keep one row. */
export const WalkInOnAPhone = {
    tags: ['!dev'],
    name: 'Test: on a phone the walk-in answers stack',
    args: WalkIn.args,
    play: async ({ canvasElement }) => {
        // The composed jsdom run lays nothing out and cannot resize.
        if (!window.__vitest_browser__) return;
        const canvas = within(canvasElement);
        const group = canvas.getByRole('group', { name: "Is this Ana's usual class?" });
        const card = group.closest('[data-walk-in]');
        const answers = within(group).getAllByRole('button');
        const rows = () => new Set(answers.map((answer) => Math.round(answer.getBoundingClientRect().top))).size;
        const cut = () => answers.filter((answer) => {
            const label = answer.querySelector('.plus-btn-text');
            return label.scrollWidth > label.clientWidth;
        }).map((answer) => answer.textContent);
        await withTestViewport(375, 812, async () => {
            await waitFor(() => expect(rows()).toBe(3));
            await expect(cut()).toEqual([]);
            for (const answer of answers) {
                await expect(answer.getBoundingClientRect().right).toBeLessThanOrEqual(card.getBoundingClientRect().right);
            }
        });
        await withTestViewport(1024, 768, async () => {
            await waitFor(() => expect(rows()).toBe(1));
            await expect(cut()).toEqual([]);
        });
    },
};

/** Pop-up More: the menu in Iris's pop-up header. */
export const PopupMore = {
    tags: ['!dev'],
    name: 'Pop-up More: name and roster',
    args: { scene: 'popup', student: IRIS, initialMoreOpen: true },
    play: async ({ canvasElement }) => {
        const items = await page(canvasElement).findAllByRole('menuitem');
        await expect(items.map((i) => i.textContent)).toEqual(['Edit preferred name', 'Report a roster change']);
    },
};

/** Edit preferred name: the field in place of Iris's name, Save and Cancel, and under it that her legal name doesn’t change. */
export const EditName = {
    tags: ['!dev'],
    name: 'Edit preferred name',
    args: { scene: 'popup', student: IRIS, initialNameEdit: true },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const field = dialog.getByRole('textbox', { name: 'Preferred name' });
        await expect(field).toHaveValue('Iris');
        await expect(field).toHaveAccessibleDescription('Their legal name doesn’t change.');
        await expect(dialog.getByRole('button', { name: 'Save' })).toBeInTheDocument();
        await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    },
};

/** Name saved, with Undo: the row reads Izzy Calloway, and the Flag offers Undo. */
export const NameSaved = {
    tags: ['!dev'],
    name: 'Name saved, with Undo',
    args: {
        scene: 'list',
        students: PRE_SESSION_ROSTER.map((s) => (s.id === IRIS.id ? shownAs(s, { name: 'Izzy' }) : s)),
        flag: { title: 'Preferred name saved', children: 'Iris shows as Izzy everywhere tutors see them.', actions: [{ text: 'Undo' }], timer: true },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('row', { name: /Izzy Calloway/ })).toBeInTheDocument();
        await expect(canvas.getByText('Iris shows as Izzy everywhere tutors see them.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
    },
};

/** Report a roster change, moved: Lena moved to another class, which class now, and a note. */
export const ReportMoved = {
    tags: ['!dev'],
    name: 'Report a roster change: moved',
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const group = within(dialog.getByRole('radiogroup', { name: 'What changed?' }));
        await expect(group.getByRole('radio', { name: 'Moved to another class' })).toHaveAttribute('aria-checked', 'true');
        await expect(group.getByRole('textbox', { name: 'Which class now?' })).toHaveValue("Mr. Osei's class");
        await expect(dialog.getByText('Goes to Sam R. to approve. Lena stays on this roster until then.')).toBeInTheDocument();
        await expect(dialog.getByRole('button', { name: 'Send to Sam R.' })).toBeInTheDocument();
    },
};

/** Report, same student as another record: the matcher lists Lincoln Middle's students, the first Selected. */
export const ReportSame = {
    tags: ['!dev'],
    name: 'Report: same student as another record',
    args: { initialReport: SAME },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.getByText('Goes to Sam R. to approve. Only Lincoln Middle students show here.')).toBeInTheDocument();
        const matcher = within(dialog.getByRole('radiogroup', { name: 'Which record?' }));
        await expect(matcher.getAllByRole('radio')).toHaveLength(2);
        await expect(matcher.getByText('Selected')).toBeInTheDocument();
    },
};

/** Sent: Lena stays on the roster tagged Move pending, and the Flag says who it went to. */
export const Sent = {
    tags: ['!dev'],
    name: 'Sent: row tagged pending',
    args: {
        scene: 'list',
        students: rowsOf(PRE_SESSION_ROSTER, { reports: { [LENA.id]: { ...MOVE, at: REPORT_SENT_TIME } } }),
        flag: { title: 'Sent to Sam R.', children: "Lena stays on this roster until it's approved." },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const tag = within(canvas.getByRole('row', { name: /Lena Duarte/ })).getByText('Move pending');
        await expect(tag.closest('[tabindex="0"]')).toHaveAccessibleDescription("Sent to Sam R. at 3:52 PM. Lena stays here until it's approved.");
        await expect(canvas.getByText("Lena stays on this roster until it's approved.")).toBeInTheDocument();
    },
};

/** Next session: Lena's move approved (she has left the roster) and a request for Wren declined, above Students. */
export const Outcome = {
    tags: ['!dev'],
    name: 'Next session: the outcome',
    args: {
        scene: 'list',
        students: PRE_SESSION_ROSTER.filter((s) => s.id !== LENA.id),
        outcomes: ROSTER_OUTCOMES,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText("Sam R. approved: Lena Duarte moved to Mr. Osei's class.")).toBeInTheDocument();
        await expect(canvas.getByText('Sam R. declined your request for Wren Haddad: "The schedule change starts in January."')).toBeInTheDocument();
        await expect(canvas.getAllByRole('button', { name: 'Dismiss message' })).toHaveLength(2);
        await expect(canvas.queryByRole('row', { name: /Lena Duarte/ })).toBeNull();
    },
};
