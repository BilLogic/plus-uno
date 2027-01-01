import React, { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';

import {
    Accordion,
    AiIcon,
    BulletChart,
    Button,
    ButtonItem,
    CHART_LIST_LINE_HEIGHT,
    CloseButton,
    Comment,
    DropdownMenu,
    EmptyState,
    FooterActions,
    HeadCell,
    Heading,
    Icon,
    IconButton,
    SectionMessage,
    StatusTag,
    Tag,
    TextArea,
    VisuallyHidden,
    Illustration,
    Modal,
    Section,
    useBlockedSubmit,
} from '@/components';

import { GOAL_STATUSES, GOAL_WEEKS, REFLECTION_SESSION, SUPERVISOR, TIPS_UPDATED } from '../fixtures.js';
import { DescribedText } from '@/flows/shared/describedControls.jsx';
import { GOAL_EXEMPT, goalTone, HELPED } from './StudentTable.jsx';
import RosterChangesSection, { EMPTY_REPORT, PreferredNameEdit, reportErrors, reportToSend } from './RosterChangesSection.jsx';
import GoalCheckInSection, { amountOf, cycleOf, goalsShape, strategySentence, useGoalCheckin } from './GoalCheckInSection.jsx';
import FirstTimeTopics from './FirstTimeTopics.jsx';
import GoalReportSection, { EXPECTED_ERROR } from './GoalReportSection.jsx';
import PastNotes from './PastNotes.jsx';

/** The tips section's title, and what its list is called to an agent and a screen reader. */
const TIPS = 'Tips';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Empty', 'Errors', 'Forms', 'Overflow'];

/** How long after typing stops Today's note saves. */
export const NOTE_SAVE_AFTER_MS = 800;
/** How long "Saved" stays under the note once it saves. */
export const NOTE_SAVED_FOR_MS = 2000;
/** The longest note that saves. */
export const NOTE_MAX = 500;

/** The tip kinds, in the order the pop-up lists them, each with its icon and the icon's color role. */
export const TIP_KINDS = ['Try', 'Watch', 'Avoid'];
const KIND_ICON = {
    Try: { name: 'lightbulb', color: 'success' },
    Watch: { name: 'eye', color: 'warning' },
    Avoid: { name: 'ban', color: 'subtle' },
};

/** The header menu's trigger, by its accessible name. */
const MORE = 'More';

/** Who sees tips and notes, as the info button's tooltip says it. */
export const VISIBILITY = 'Fellow tutors and supervisors can read tips and notes.';

/**
 * Who reads what a tutor writes, in sight above Today's note, so it is known before anything is typed.
 */
export const NOTES_READERS = 'Fellow tutors and supervisors can read these notes and see who wrote them.';
/** Above Today's note: it is a draft until the reflection is submitted, so rough words are fine. */
export const NOTE_SHARED_ON_SUBMIT = 'Rough is fine. Fellow tutors and supervisors see it, with your name, once you submit your reflection.';

/** A tip's confidence, read from its evidence: High at 3+ tutors and 5+ sessions, Medium at 2+ and 3+, else Low. */
export const confidenceOf = ({ tutors, sessions }) => {
    if (tutors >= 3 && sessions >= 5) return 'High';
    if (tutors >= 2 && sessions >= 3) return 'Medium';
    return 'Low';
};

/**
 * Scrolls the pop-up's own scroll area until the foot of `element` shows.
 * `scrollIntoView` would scroll the page around the pop-up too, as on a docs
 * page where the pop-up is drawn open.
 */
const showInPopup = (element) => {
    const dialog = element?.closest('[role="dialog"], [role="alertdialog"]');
    for (let area = element?.parentElement; area && dialog?.contains(area); area = area.parentElement) {
        if (area.scrollHeight > area.clientHeight && /auto|scroll/.test(getComputedStyle(area).overflowY)) {
            const past = element.getBoundingClientRect().bottom - area.getBoundingClientRect().bottom;
            if (past > 0) area.scrollTop += past;
            return;
        }
    }
};

const NO_ERRORS = {};
/** A count with its noun: "1 session", "3 sessions". */
const countOf = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;
const NO_SAVES = {};
const UNSAVED_TITLES = {
    note: 'Today’s note didn’t save',
    report: 'Report wasn’t sent',
    goal: 'Goal check-in didn’t save',
    preferredName: 'Preferred name didn’t save',
    goalReport: 'Goal data report wasn’t sent',
};
const NONE = [];
const DEFAULT_SAVE_NOTE = () => Promise.resolve();
const SUBLINE = { margin: 0, color: 'var(--ds-text-subtle)' };
// The report's line sits under its title row, inside the header.
const HEADER_STACK = { display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-sm)' };
// A step above the tag group and the actions, so the groups sit further apart than the items inside them.
const HEADER_ROW = { display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)', minWidth: 0 };
// Editing, the actions stay at the row's top, whatever grows under the field (a failed save's message), dropped by the label's line so they sit level with the field itself.
const HEADER_ROW_EDITING = { ...HEADER_ROW, alignItems: 'flex-start' };
const TAGS = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', flexWrap: 'wrap' };
// More and Close sit together at the row's end.
const END = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', marginInlineStart: 'auto' };
const END_EDITING = { ...END, marginBlockStart: 'calc(var(--stack-xl) + var(--stack-sm))' };
const FOOTER_STACK = { display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-sm)', inlineSize: '100%' };
// Room under the note, clear of the scroll area's fade and its focus ring, when it is scrolled to the foot.
const NOTE_FIELD = { paddingBlockEnd: 'var(--section-stack-lg)' };
const PANEL = { display: 'flex', flexDirection: 'column', gap: 'var(--section-stack-lg)' };
const STACK = { display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' };
const AI_LINE = { display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' };
// The kind takes a fixed column so the three tips' lines start together.
const TIP_HEAD = { display: 'grid', gridTemplateColumns: 'calc(var(--width-500) * 3 / 4) minmax(0, 1fr)', columnGap: 'var(--inline-md)', alignItems: 'center', minWidth: 0 };
const TIP_TEXT = { minWidth: 0, overflowWrap: 'anywhere' };
const TIP_BODY = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--stack-md)' };
const PARAGRAPH = { margin: 0 };
const INLINE = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', flexWrap: 'wrap' };
const NOTES = { display: 'flex', flexDirection: 'column' };
// The wrapper draws no box, so the Modal still covers the page's own positioned container.
const AROUND = { display: 'contents' };
// The student can see a check-in, so its Blanket is opaque: no classmate's name shows beside the Modal or through it.
const AROUND_CHECKIN = { ...AROUND, '--ds-blanket': 'var(--ds-surface-sunken)' };
// Side by side while each chart gets 280px, where its week labels stay level; stacked under that.
const GOAL_COLUMNS = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, calc(var(--width-2000) - var(--width-500))), 1fr))', columnGap: 'var(--grid-gutter)', rowGap: 'var(--section-stack-lg)' };

/** The goal history caption, naming the table screen readers read the charts from. */
export const GOAL_HISTORY_CAPTION = 'Goal history: achieved and target each week';

/**
 * The weeks a student's goal history shows, oldest first: each week before
 * this one, then this week so far against this week's goals. Each is
 * `{ label, soFar, effort, progress }`, the goals as `[achieved, target]`.
 */
export const goalHistoryOf = (goals) => {
    const thisWeek = GOAL_WEEKS.length - 1;
    // Only the weeks the history has names for: the latest ones before this week.
    const effort = (goals.past?.effort ?? []).slice(-thisWeek);
    const progress = (goals.past?.progress ?? []).slice(-thisWeek);
    const weeks = effort.map((pair, index) => ({
        label: GOAL_WEEKS[thisWeek - effort.length + index],
        soFar: false,
        effort: pair,
        progress: progress[index],
    }));
    if (goals.soFar) {
        weeks.push({
            label: GOAL_WEEKS[thisWeek],
            soFar: true,
            effort: [goals.soFar.effort, goals.effort],
            progress: [goals.soFar.progress, goals.progress],
        });
    }
    return weeks;
};

const ofTarget = (key, [achieved, target]) => `${achieved} of ${amountOf(key, target)}`;

/** The chart's unit for each goal, as "x of y" reads it. */
const CHART_UNIT = { effort: 'min', progress: 'skills' };

/** What PLUS shows for the student's goals this week, as Report goal data lists it. */
const shownGoals = (goals) => ['effort', 'progress'].map((key) => ({
    label: key === 'effort' ? 'Effort' : 'Progress',
    value: goals[key] == null ? 'No goal yet' : `${ofTarget(key, [goals.soFar?.[key] ?? 0, goals[key]])}, this week so far`,
}));

/**
 * One goal's weekly history as its chart reads it, in the goal's own units:
 * `data` (achieved against the target), `categories` (each week over "x of
 * y min", this week marked "so far"), `max` (the largest value or target, so a week over target
 * stands above its line) and `unit`.
 */
export const goalChartOf = (goalKey, weeks) => ({
    data: weeks.map((week) => ({ y: week[goalKey][0], target: week[goalKey][1] })),
    // This week takes "so far" on a line of its own, so no label wraps in the half-width chart.
    categories: weeks.map((week) => [week.label, week.soFar ? 'so far' : null, ofTarget(goalKey, week[goalKey])].filter(Boolean).join('<br>')),
    max: Math.max(...weeks.flatMap((week) => week[goalKey])),
    unit: CHART_UNIT[goalKey],
});

/** One goal's weekly history: upright columns against their goal lines, each week's "x of y" under it, named for the goal. */
const GoalChart = ({ goalKey, weeks }) => {
    const { data, categories, max, unit } = goalChartOf(goalKey, weeks);
    return (
        <div role="group" aria-label={`${goalKey === 'effort' ? 'Effort' : 'Progress'} goal, each week`}>
            <BulletChart
                vertical
                sort={false}
                valueAxis={false}
                categories={categories}
                data={data}
                max={max}
                unit={unit}
                height={10 * CHART_LIST_LINE_HEIGHT}
            />
        </div>
    );
};

GoalChart.propTypes = {
    goalKey: PropTypes.oneOf(['effort', 'progress']).isRequired,
    weeks: PropTypes.arrayOf(PropTypes.object).isRequired,
};

/**
 * The Goals tab: Effort and Progress, each with this week's goal and a
 * bullet chart of the weeks so far, the same history as a table for screen
 * readers, and, for a student prompted for one, the strategy or "No strategy
 * set yet". Before a student's first goals, the empty state.
 */
const GoalsTab = ({ goals, firstName }) => {
    if (!goals || goals.effort == null) {
        return (
            <EmptyState
                spacing="compact"
                image={<Illustration scene="what-a-goal-is" size={160} />}
                header="No goals yet"
                description={`Goals show up here after ${firstName}’s first goal check-in.`}
            />
        );
    }
    const weeks = goalHistoryOf(goals);
    return (
        <div style={PANEL} data-panel="goals">
            <div style={GOAL_COLUMNS}>
                {['effort', 'progress'].map((key) => (
                    <Section
                        key={key}
                        data-testid={`student-popup-goal-${key}`}
                        title={key === 'effort' ? 'Effort' : 'Progress'}
                        description={`Goal this week: ${amountOf(key, goals[key])}`}
                    >
                        {weeks.length ? <GoalChart goalKey={key} weeks={weeks} /> : null}
                    </Section>
                ))}
            </div>
            {weeks.length ? (
                <table className="plus-table visually-hidden">
                    <caption>{GOAL_HISTORY_CAPTION}</caption>
                    <thead>
                        <tr>
                            <HeadCell label="Week" />
                            <HeadCell label="Effort" />
                            <HeadCell label="Progress" />
                        </tr>
                    </thead>
                    <tbody>
                        {weeks.map((week) => (
                            <tr key={week.label}>
                                <HeadCell label={week.soFar ? `${week.label} (so far)` : week.label} scope="row" />
                                <td>{ofTarget('effort', week.effort)}</td>
                                <td>{ofTarget('progress', week.progress)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : null}
            {goals.strategyPrompted ? (
                <Section title="Strategy" data-testid="student-popup-strategy">
                    <p className="body-default" style={PARAGRAPH}>
                        {goals.strategy ? strategySentence(firstName, goals.strategy) : 'No strategy set yet'}
                    </p>
                </Section>
            ) : null}
        </div>
    );
};

GoalsTab.propTypes = {
    goals: goalsShape,
    firstName: PropTypes.string.isRequired,
};

/** The goals a student without any falls back to, so the check-in's state has something to hold; it is never shown. */
const NO_GOALS = { strategyPrompted: false, effort: null, progress: null, past: { effort: [], progress: [] }, soFar: null, strategy: null };

/**
 * Today's note saving as the tutor types: `NOTE_SAVE_AFTER_MS` after typing
 * stops it goes to `onSaveNote`, then "Saved" holds `NOTE_SAVED_FOR_MS`.
 * Saves go one at a time, in order: text typed while one is on its way is
 * sent once it settles, and only the newest text's result shows. A failed
 * save waits for Try again, still keeping what is typed after it; a note
 * over `NOTE_MAX` waits until it is shortened. Text still waiting when the
 * pop-up closes is sent at once.
 */
const useNoteSave = ({ studentId, note, show, onSaveNote, initialStatus, outside }) => {
    const [status, setStatus] = useState(outside === 'failed' ? 'failed' : initialStatus ?? 'idle');
    const [isRetrying, setIsRetrying] = useState(false);
    const timer = useRef(null);
    // The newest text not yet sent, or null.
    const waiting = useRef(null);
    // Counts each change of the note, so a save's result shows only while it still speaks for the note.
    const run = useRef(0);
    const inFlight = useRef(false);
    // The wait ran out while a save was on its way: send the newest text once it settles.
    const queued = useRef(false);
    const alive = useRef(true);
    const latest = useRef({ studentId, onSaveNote });
    latest.current = { studentId, onSaveNote };

    const clear = () => {
        clearTimeout(timer.current);
        timer.current = null;
    };

    const call = (text) => {
        try {
            return Promise.resolve(latest.current.onSaveNote(latest.current.studentId, text));
        } catch (error) {
            return Promise.reject(error);
        }
    };

    const send = (text) => {
        clear();
        waiting.current = null;
        queued.current = false;
        inFlight.current = true;
        const thisRun = run.current;
        setStatus('saving');
        const settle = (ok) => {
            inFlight.current = false;
            setIsRetrying(false);
            if (!alive.current) return;
            if (thisRun !== run.current) {
                // Newer text came in meanwhile: it goes next, if its wait already ran out.
                if (queued.current && waiting.current !== null) send(waiting.current);
                return;
            }
            if (!ok) {
                setStatus('failed');
                return;
            }
            setStatus('saved');
            announce('Note saved');
            timer.current = setTimeout(() => setStatus('idle'), NOTE_SAVED_FOR_MS);
        };
        call(text).then(() => settle(true), () => settle(false));
    };

    const flush = () => {
        if (waiting.current === null) return;
        const text = waiting.current;
        clear();
        waiting.current = null;
        queued.current = false;
        call(text).catch(() => {});
    };

    // A save sent before this pop-up opened can fail after it has.
    useEffect(() => {
        if (outside === 'failed') setStatus('failed');
    }, [outside]);

    const change = (text) => {
        run.current += 1;
        const saveable = text.length <= NOTE_MAX;
        waiting.current = saveable ? text : null;
        // A failed note keeps its message and waits for Try again; what is typed is still kept to send on close.
        if (status === 'failed') return;
        clear();
        queued.current = false;
        if (!saveable) {
            setStatus('idle');
            return;
        }
        setStatus('typing');
        timer.current = setTimeout(() => {
            timer.current = null;
            if (inFlight.current) queued.current = true;
            else send(waiting.current);
        }, NOTE_SAVE_AFTER_MS);
    };

    // Closing with text still waiting sends it now: the note is never left behind.
    useEffect(() => {
        if (!show) flush();
    });

    useEffect(() => {
        alive.current = true;
        return () => {
            alive.current = false;
            flush();
            clear();
        };
    }, []);

    const retry = () => {
        if (inFlight.current) return;
        setIsRetrying(true);
        run.current += 1;
        send(note);
    };

    return { status, change, retry, isRetrying };
};

/** The info button beside Tips: its tooltip, also its description, says who sees tips and notes. */
const Visibility = ({ id }) => (
    <>
        <IconButton
            icon="circle-info"
            label="Who sees this"
            tooltip={VISIBILITY}
            appearance="subtle"
            spacing="compact"
            aria-describedby={id}
        />
        <VisuallyHidden id={id}>{VISIBILITY}</VisuallyHidden>
    </>
);

Visibility.propTypes = { id: PropTypes.string.isRequired };

/** A tip as an Accordion row: its kind and one line, opening to why it works and its confidence. */
const tipItem = (tip, index, idPrefix) => {
    const icon = KIND_ICON[tip.kind];
    const level = confidenceOf(tip);
    return {
        value: String(index),
        // The icon sits in the Accordion's own leading slot, so its room and its gap to the text are the system's.
        elemBefore: <Icon name={icon.name} color={icon.color} />,
        header: (
            <span style={TIP_HEAD} data-tip={tip.kind}>
                <span>{tip.kind}</span>
                <span style={TIP_TEXT}>{tip.text}</span>
            </span>
        ),
        body: (
            <div style={TIP_BODY}>
                <p className="body-default" style={PARAGRAPH}>{tip.why}</p>
                <DescribedText
                    id={`${idPrefix}-tip-${index}`}
                    tip={`${countOf(tip.tutors, 'tutor')}, ${countOf(tip.sessions, 'session')} · last seen ${tip.lastSeen}`}
                    data-confidence={level}
                >
                    <Tag text={`${level} confidence`} />
                </DescribedText>
            </div>
        ),
    };
};

/**
 * The student pop-up: one 8-column Modal for a student in Work with
 * students, opened from the row's Notes and goals. Its header holds the
 * student's full name, their goal status as the row words it, the sessions
 * left this period and Close; under it, the tabs Tips and notes and Goals.
 *
 * - **Tips and notes** (open first): Tips, an AI summary of every tutor's
 *   notes, grouped Try, Watch and Avoid, each row opening to why it works and
 *   a confidence tag whose tooltip names the evidence; an info button says
 *   who sees tips and notes. For a student no tutor has written about, topics
 *   for a first conversation take Tips' place. Then Notes: See all notes, Today's note,
 *   which saves on its own as the tutor types, and Your past notes, a
 *   collapsed section with the tutor's own earlier notes.
 * - **Goals**: the empty state, until the student's first goal check-in.
 *
 * See all notes turns the same Modal into All notes, every tutor's notes,
 * newest first, with Back; it never opens a second Modal.
 *
 * The header's More menu has Edit preferred name, which opens the name
 * editor in place of the title, and Report a roster change, which turns the
 * same Modal into the report, with Not now back to the tabs and the draft
 * kept while the pop-up is open, and past it by a host that takes
 * `onReportChange` and `onCheckinDraftChange` and hands them back. While a report waits for approval
 * (`reportPending`) the menu offers no second one.
 *
 * Report goal data turns it into a short form the same way: what PLUS shows
 * for the student, and what the tutor expected. Sent, the Goals tab says when
 * (`goalsReportedAt`) and the menu offers no second one. A goal-exempt student
 * has no goals: the Goals tab says so, and the footer marks them helped.
 *
 * While a goal check-in is open the Blanket is opaque, since the tutor shares
 * that view with the student: the page, with every classmate's name, is
 * covered while the check-in is open. Every other view keeps the usual
 * Blanket.
 *
 * It draws in place (`inline`), covering its positioned container; the host
 * puts focus back when it closes. Open, it focuses Today's note. The note itself
 * is the host's (`note`, `onNoteChange`), so it outlives the pop-up;
 * `onSaveNote` is where each save goes.
 */
const StudentModal = ({
    student,
    show = false,
    sessionsLeft,
    tips = [],
    notes = [],
    goals,
    updated = TIPS_UPDATED,
    note = '',
    initialTab = 'tips',
    initialView = 'main',
    initialPastNotes = 'closed',
    initialCheckin,
    initialOpenTips = [],
    initialSaveStatus,
    shareHidden = false,
    onHideShare,
    onFinishCheckin,
    onEditGoals,
    onLeaveEdit,
    onNoteChange,
    onSaveNote = DEFAULT_SAVE_NOTE,
    supervisor = SUPERVISOR.name,
    school = REFLECTION_SESSION.school,
    records = [],
    reportPending = false,
    initialReport,
    onReportChange,
    checkinDraft,
    onCheckinDraftChange,
    saving = NO_SAVES,
    failedSaves = NO_SAVES,
    onRetrySave,
    otherSaveFailed = false,
    initialNameEdit = false,
    initialMoreOpen = false,
    onSavePreferredName,
    onSendReport,
    helped = false,
    onHelped,
    goalsReportedAt = null,
    goalReportDraft = '',
    onGoalReportChange,
    onSendGoalReport,
    onClose,
}) => {
    const [tab, setTab] = useState(initialTab);
    const [view, setView] = useState(initialView);
    const idPrefix = useId();
    const headerRow = useRef(null);
    const goalButton = useRef(null);
    const [checkinFocus, setCheckinFocus] = useState(false);
    const [shareHiddenHere, setShareHiddenHere] = useState(false);
    const tipsPanel = useRef(null);
    const noteField = useRef(null);
    const notesView = useRef(null);
    const focusNext = useRef(null);

    const { status, change, retry, isRetrying } = useNoteSave({
        studentId: student.id,
        note,
        show,
        onSaveNote,
        initialStatus: initialSaveStatus,
        outside: failedSaves.note ? 'failed' : undefined,
    });

    const first = student.firstName ?? student.name.split(' ')[0];
    const shortName = `${first} ${student.name.split(' ').at(-1)[0]}.`;

    /** Focus on the read view's goal check-in button, Start goal check-in or Edit goals, once it is drawn. */
    const focusGoalButton = () => goalButton.current?.focus();

    // Edit goals is open. The host shows the student un-checked meanwhile, so the status alone no longer
    // says the check-in is an update: this does.
    const [editingGoals, setEditingGoals] = useState(false);

    // Counts each check-in opened or left, so a save landing late moves only the one that sent it.
    const attempt = useRef(0);

    // Leaving the check-in (Back on the first step; Close or Escape on any step) returns to the Goals tab with
    // focus on its button. The pop-up stays open, so the tutor keeps their place with the student.
    const leaveCheckin = () => {
        attempt.current += 1;
        focusNext.current = focusGoalButton;
        if (editingGoals) onLeaveEdit?.(student.id);
        setEditingGoals(false);
        setTab('goals');
        setView('main');
    };

    // The cycle follows the goal status; Edit goals, once Checked, updates the goals.
    const checkin = useGoalCheckin({
        goals: goals ?? NO_GOALS,
        cycle: editingGoals ? 'update' : cycleOf(student.goalStatus),
        firstName: first,
        initial: initialCheckin,
        kept: checkinDraft,
        saving: Boolean(saving.goal),
        saveFailedBefore: Boolean(failedSaves.goal),
        onKeep: (draft) => onCheckinDraftChange?.(student.id, draft),
        onBack: leaveCheckin,
        onFinish: async (result) => {
            const sent = attempt.current;
            await onFinishCheckin?.(student.id, result);
            if (attempt.current !== sent) return;
            focusNext.current = focusGoalButton;
            setEditingGoals(false);
            setTab('goals');
            setView('main');
        },
    });

    // The check-in puts focus on its first question as it opens.
    const startCheckin = () => {
        if (student.goalStatus === 'Checked') {
            setEditingGoals(true);
            onEditGoals?.(student.id);
        }
        attempt.current += 1;
        checkin.start();
        setCheckinFocus(true);
        setView('checkin');
    };

    const handleClose = (event) => {
        setEditingGoals(false);
        onClose?.(event);
    };

    const hideShare = () => {
        setShareHiddenHere(true);
        onHideShare?.();
    };

    // Focus follows a move between Tips and notes and All notes once the view it names is drawn.
    useEffect(() => {
        const focus = focusNext.current;
        focusNext.current = null;
        focus?.();
    });

    const [editingName, setEditingName] = useState(initialNameEdit);
    // A story that opens on the More menu opens it once the pop-up is drawn, so the menu's layer lands above the pop-up's.
    const [moreOpen, setMoreOpen] = useState(false);
    useEffect(() => {
        if (!initialMoreOpen) return undefined;
        const frame = requestAnimationFrame(() => setMoreOpen(true));
        return () => cancelAnimationFrame(frame);
        // Once, on opening.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const editName = () => setEditingName(true);
    const focusMore = () => headerRow.current?.querySelector(`button[aria-label="${MORE}"]`)?.focus();

    // Report a roster change switches this Modal to the report; Not now comes back to the tabs.
    const [report, setReportHere] = useState(initialReport ?? EMPTY_REPORT);
    const setReport = (next) => {
        setReportHere(next);
        onReportChange?.(student.id, next);
    };
    const [reportFailedHere, setReportFailed] = useState(false);
    const [isSendingHere, setIsSendingReport] = useState(false);
    const reportFailed = reportFailedHere || Boolean(failedSaves.report);
    const isSendingReport = isSendingHere || Boolean(saving.report);
    const [tried, setTried] = useState(false);
    const errors = tried ? reportErrors(report) : NO_ERRORS;
    const reportBody = useRef(null);
    const reportProblem = useBlockedSubmit(reportBody);
    const sublineId = `${idPrefix}-report-subline`;
    const noteStatusId = `${idPrefix}-note-status`;
    // The choice the group's tab stop is on: the one picked, or the first.
    const changeRadio = () => reportBody.current?.querySelector('[role="radio"][aria-checked="true"]') ?? reportBody.current?.querySelector('[role="radio"]');
    // The draft holds while the pop-up is open, so Not now and back finds it as it was; `onReportChange`
    // lets the host keep it past a close. A report that goes through from elsewhere leaves the form.
    useEffect(() => {
        if (reportPending && view === 'report') setView('main');
    }, [reportPending, view]);
    const startReport = () => {
        setEditingName(false);
        setReportFailed(false);
        // A frame later: a radio group focused while it mounts loses its tab stop.
        focusNext.current = () => requestAnimationFrame(() => changeRadio()?.focus());
        setView('report');
    };
    const notNow = () => {
        focusNext.current = focusMore;
        setReportFailed(false);
        setView('main');
    };
    // Sent with something missing, the form stays and comes to the first field to fix.
    const send = async () => {
        if (isSendingReport) return;
        if (Object.keys(reportErrors(report)).length) {
            setTried(true);
            reportProblem.showFirstField();
            return;
        }
        setReportFailed(false);
        setIsSendingReport(true);
        try {
            await onSendReport?.(student.id, reportToSend(report));
        } catch {
            setReportFailed(true);
            reportProblem.showMessage();
        } finally {
            setIsSendingReport(false);
        }
    };

    // Report goal data switches this Modal the same way. Sent, it comes back to Goals, where the message says when.
    const [expected, setExpectedHere] = useState(goalReportDraft);
    const setExpected = (next) => {
        setExpectedHere(next);
        onGoalReportChange?.(student.id, next);
    };
    const [goalReportFailedHere, setGoalReportFailed] = useState(false);
    const [isSendingGoalReportHere, setIsSendingGoalReport] = useState(false);
    const [goalReportTried, setGoalReportTried] = useState(false);
    const goalReportFailed = goalReportFailedHere || Boolean(failedSaves.goalReport);
    const isSendingGoalReport = isSendingGoalReportHere || Boolean(saving.goalReport);
    const goalReportBody = useRef(null);
    const goalReportProblem = useBlockedSubmit(goalReportBody);
    const startGoalReport = () => {
        setEditingName(false);
        focusNext.current = () => goalReportBody.current?.querySelector('textarea')?.focus();
        setView('goal-report');
    };
    const leaveGoalReport = () => {
        focusNext.current = focusMore;
        setGoalReportFailed(false);
        setView('main');
    };
    // One that goes through from elsewhere, as Try again on its Flag sends it, leaves the form.
    useEffect(() => {
        if (goalsReportedAt && view === 'goal-report') setView('main');
    }, [goalsReportedAt, view]);
    const sendGoalReport = async () => {
        if (isSendingGoalReport) return;
        if (!expected.trim()) {
            setGoalReportTried(true);
            goalReportProblem.showFirstField();
            return;
        }
        setGoalReportFailed(false);
        setIsSendingGoalReport(true);
        try {
            await onSendGoalReport?.(student.id, expected.trim());
            focusNext.current = focusMore;
            setTab('goals');
            setView('main');
        } catch {
            setGoalReportFailed(true);
            goalReportProblem.showMessage();
        } finally {
            setIsSendingGoalReport(false);
        }
    };

    const seeAll = () => {
        focusNext.current = () => notesView.current?.querySelector('button')?.focus();
        setView('notes');
    };
    const back = () => {
        focusNext.current = () => [...(tipsPanel.current?.querySelectorAll('button') ?? [])]
            .find((button) => button.textContent === 'See all notes')?.focus();
        setTab('tips');
        setView('main');
    };

    const long = note.length > NOTE_MAX;
    const failed = status === 'failed' || isRetrying;
    const saved = !long && status === 'saved';
    let errorMessage;
    if (long) errorMessage = `Shorten to ${NOTE_MAX} characters to save`;
    else if (failed) {
        errorMessage = (
            <span style={INLINE}>
                Didn’t save. Your note is safe here.
                <Button
                    text="Try again"
                    appearance="subtle"
                    spacing="compact"
                    onClick={(event) => {
                        // The button goes with the message once it saves: the note is where work continues.
                        if (event.currentTarget === document.activeElement) noteField.current?.querySelector('textarea')?.focus();
                        retry();
                    }}
                    isLoading={isRetrying}
                />
            </span>
        );
    }
    // Said at the foot of the pop-up, which never scrolls away.
    const noteStatus = saved
        ? <span style={INLINE}><Icon name="check" size={12} color="success" />Saved</span>
        : 'Notes save as you type';

    // What went wrong with the note comes into view, over the pop-up's footer in a short window.
    const noteProblem = long || failed;
    useEffect(() => {
        // A frame later: a long note is still growing its field when the message appears.
        if (noteProblem) requestAnimationFrame(() => showInPopup(noteField.current));
    }, [noteProblem]);

    const authors = new Set(notes.map((n) => n.author)).size;
    const hasTips = tips.length > 0;
    // Nobody has written about this student: the tutor is meeting them, so topics to start with take Tips' place.
    const isFirstTime = !hasTips && notes.length === 0;
    const ordered = TIP_KINDS.flatMap((kind) => tips.filter((tip) => tip.kind === kind));

    const inCheckin = view === 'checkin';
    let titleText = student.name;
    if (inCheckin) titleText = shortName;
    else if (view === 'goal-report') titleText = `Report goal data: ${student.name}`;
    else if (view === 'report') titleText = `Report a roster change: ${student.name}`;

    const nameEdit = editingName && view === 'main' ? (
        <PreferredNameEdit
            name={student.name}
            defaultValue={first}
            onSave={async (name) => {
                await onSavePreferredName?.(student.id, name);
                setEditingName(false);
            }}
            saving={Boolean(saving.preferredName)}
            onCancel={() => {
                focusNext.current = focusMore;
                setEditingName(false);
            }}
        />
    ) : null;
    // Editing, the name editor takes the title's place, so the header grows by the field alone.
    const titleRow = (
        <div ref={headerRow} style={nameEdit ? HEADER_ROW_EDITING : HEADER_ROW}>
            {nameEdit ?? <Heading size="md">{titleText}</Heading>}
            {nameEdit || inCheckin || view === 'report' || view === 'goal-report' ? null : (
                <span style={TAGS}>
                    {student.goalExempt ? <StatusTag appearance={helped ? 'success' : 'neutral'}>{helped ? HELPED : GOAL_EXEMPT}</StatusTag> : null}
                    {student.goalStatus ? <StatusTag appearance={goalTone(student.goalStatus)}>{student.goalStatus}</StatusTag> : null}
                    {sessionsLeft != null ? <Tag text={countOf(sessionsLeft, 'session') + ' left'} /> : null}
                </span>
            )}
            <span style={nameEdit ? END_EDITING : END}>
                {view === 'main' ? (
                    <DropdownMenu
                        open={moreOpen}
                        onOpenChange={setMoreOpen}
                        placement="bottom-end"
                        trigger={<IconButton icon="ellipsis" label={MORE} appearance="subtle" />}
                    >
                        <ButtonItem onClick={editName}>Edit preferred name</ButtonItem>
                        {/* One report at a time: while one waits for approval, the menu offers none. */}
                        {reportPending ? null : <ButtonItem onClick={startReport}>Report a roster change</ButtonItem>}
                        {/* A goal-exempt student has no goal data, and one report says it. */}
                        {goals && !student.goalExempt && !goalsReportedAt ? <ButtonItem onClick={startGoalReport}>Report goal data</ButtonItem> : null}
                    </DropdownMenu>
                ) : null}
                <CloseButton label={inCheckin ? 'Close check-in' : 'Close'} onClick={inCheckin ? leaveCheckin : handleClose} />
            </span>
        </div>
    );
    const inReport = view === 'report';
    // The line under the report's title says who decides; once the matcher shows, which students it lists.
    const subline = report.change === 'same'
        ? `Goes to ${supervisor} to approve. Only ${school} students show here.`
        : `Goes to ${supervisor} to approve. ${first} stays on this roster until then.`;
    let header = titleRow;
    if (inReport) {
        header = (
            <div style={HEADER_STACK}>
                {titleRow}
                <p id={sublineId} className="body-sm" style={SUBLINE}>{subline}</p>
            </div>
        );
    }

    const inGoalReport = view === 'goal-report';
    if (inGoalReport) {
        header = (
            <div style={HEADER_STACK}>
                {titleRow}
                <p id={sublineId} className="body-sm" style={SUBLINE}>{`Posts to #plus-app-bug-reporting in Slack with a link, not ${first}’s name. Keep working on math.`}</p>
            </div>
        );
    }

    // Someone else's failed save is said with no name. A check-in is shared with the student, who would take
    // the notice for their own work, so it waits until the check-in ends.
    const unnamed = otherSaveFailed && view !== 'checkin';
    useEffect(() => {
        if (show && unnamed) announce('A save failed');
    }, [show, unnamed]);
    const unnamedNotice = unnamed ? (
        <SectionMessage appearance="danger" title="A save failed" dismissible={false}>
            Close this pop-up to see which, and try again.
        </SectionMessage>
    ) : null;

    // A save that failed is said wherever the pop-up is, outside the check-in the student can see. The note's
    // own field says it on Tips and notes, so there only the others do.
    const unsaved = (kinds) => kinds.map((kind) => (
        <SectionMessage
            key={kind}
            appearance="danger"
            title={UNSAVED_TITLES[kind]}
            dismissible={false}
            actions={[{ text: 'Try again', onClick: () => (kind === 'note' ? retry() : onRetrySave?.(kind)) }]}
        >
            Your entries are kept. Check your connection, then Try again.
        </SectionMessage>
    ));
    const failedElsewhere = ['report', 'goal', 'preferredName', 'goalReport'].filter((kind) => failedSaves[kind] && !(kind === 'preferredName' && editingName));
    const noteFailed = status === 'failed' ? ['note'] : [];

    const tipsAndNotes = (
        <div ref={tipsPanel} style={PANEL} data-panel="tips-and-notes">
            {unnamedNotice}
            {unsaved(failedElsewhere)}
            <Section
                data-testid="student-popup-tips"
                title={isFirstTime ? `First time with ${first}` : TIPS}
                description={isFirstTime ? 'Take a minute or two. Pick what fits: there’s no script.' : hasTips ? (
                    <span style={AI_LINE} data-ai-summary>
                        <AiIcon name="generate" size={12} />
                        {`AI summary of ${countOf(notes.length, 'note')} from ${countOf(authors, 'tutor')} · Updated ${updated}`}
                    </span>
                ) : undefined}
                actions={<Visibility id={`${idPrefix}-visibility`} />}
            >
                {hasTips ? (
                    <Accordion
                        label={ordered.length > 1 ? TIPS : undefined}
                        multiple
                        defaultValue={initialOpenTips}
                        items={ordered.map((tip, index) => tipItem(tip, index, idPrefix))}
                    />
                ) : isFirstTime ? <FirstTimeTopics firstName={first} /> : (
                    <EmptyState
                        spacing="compact"
                        header="No tips yet"
                        description={`Tips show up here once tutors reflect on ${first}.`}
                    />
                )}
            </Section>
            <Section
                data-testid="student-popup-notes"
                title="Notes"
                description={NOTE_SHARED_ON_SUBMIT}
                actions={notes.length ? <Button text="See all notes" appearance="subtle" spacing="compact" onClick={seeAll} /> : undefined}
            >
                <div ref={noteField} style={NOTE_FIELD}>
                    <TextArea
                        // Open, focus goes here, the first field, unless a story opens on the name editor or the More menu.
                        data-autofocus={initialNameEdit || initialMoreOpen ? undefined : true}
                        label="Today’s note"
                        isLabelHidden
                        placeholder="Add notes about this student. They show up in your session reflection."
                        rows={3}
                        value={note}
                        onChange={(event) => {
                            onNoteChange?.(event.target.value);
                            change(event.target.value);
                        }}
                        aria-describedby={noteProblem ? undefined : noteStatusId}
                        // With the line outside the scroll area, the field brings itself into view.
                        onFocus={() => requestAnimationFrame(() => showInPopup(noteField.current))}
                        invalid={long || failed}
                        errorMessage={errorMessage}
                    />
                </div>
                <PastNotes
                    notes={notes}
                    defaultOpen={initialPastNotes === 'open' || initialPastNotes === 'all'}
                    defaultShowAll={initialPastNotes === 'all'}
                />
            </Section>
        </div>
    );

    const goalsPanel = (
        <div style={STACK}>
            {unnamedNotice}
            {unsaved([...noteFailed, ...failedElsewhere])}
            {goalsReportedAt ? (
                <SectionMessage appearance="info" title={`Goal data reported at ${goalsReportedAt}`} dismissible={false}>
                    {`${supervisor} can see the report. Leave these goals as they are until it’s fixed.`}
                </SectionMessage>
            ) : null}
            {student.goalExempt ? (
                <EmptyState
                    spacing="compact"
                    header={`${first} is goal-exempt`}
                    description={onHelped
                        ? 'They’re not part of goal setting this term. Check in on how they’re doing, then mark them helped.'
                        : 'They’re not part of goal setting this term.'}
                />
            ) : <GoalsTab goals={goals} firstName={first} />}
        </div>
    );

    const allNotes = (
        <div ref={notesView} style={STACK} data-panel="all-notes">
            <div>
                <Button text="Back" iconBefore="arrow-left" appearance="subtle" spacing="compact" onClick={back} />
            </div>
            {unnamedNotice}
            {unsaved([...noteFailed, ...failedElsewhere])}
            <Section title="All notes" description={`Every tutor’s notes about ${first}, newest first. ${NOTES_READERS}`}>
                <div style={NOTES}>
                    {notes.map((n, index) => (
                        <Comment key={`${n.when}-${index}`} author={n.author} time={n.when} content={n.text} />
                    ))}
                </div>
            </Section>
        </div>
    );

    const tabs = view === 'main' ? [
        { key: 'tips', label: 'Tips and notes', content: tipsAndNotes },
        { key: 'goals', label: 'Goals', content: goalsPanel },
    ] : undefined;

    // The read views end on the check-in's way in: Edit goals once the student is checked. The check-in has its own Back and Next.
    // Each action has its own key, so the rest of a double press never lands on the next one (`@/lib/onePress`).
    let footer;
    if (inReport) {
        footer = (
            <FooterActions>
                {/* A send on its way can't be called back, so Not now waits for it; Close still works. */}
                <Button key="not-now" text="Not now" onClick={notNow} disabled={isSendingReport} />
                <Button
                    key="send"
                    text={reportFailed ? 'Try again' : `Send to ${supervisor}`}
                    appearance="primary"
                    onClick={send}
                    isLoading={isSendingReport}
                    data-agent-confirm={`Sends the roster change to ${supervisor}\nKeeps ${first} on this roster until it’s approved`}
                />
            </FooterActions>
        );
    } else if (inCheckin) {
        footer = (
            <FooterActions>
                <Button key={checkin.secondaryButton.key} text={checkin.secondaryButton.text} onClick={checkin.secondaryButton.onClick} />
                <Button
                    key={checkin.primaryButton.key}
                    text={checkin.primaryButton.text}
                    appearance="primary"
                    onClick={checkin.primaryButton.onClick}
                    isLoading={checkin.primaryButton.isLoading}
                    data-agent-confirm={checkin.primaryButton['data-agent-confirm']}
                />
            </FooterActions>
        );
    } else if (inGoalReport) {
        footer = (
            <FooterActions>
                <Button key="goal-not-now" text="Not now" onClick={leaveGoalReport} disabled={isSendingGoalReport} />
                <Button
                    key="goal-send"
                    text={goalReportFailed ? 'Try again' : 'Send report'}
                    appearance="primary"
                    onClick={sendGoalReport}
                    isLoading={isSendingGoalReport}
                    data-agent-confirm={'Reports wrong goal data in Slack\nPosts to #plus-app-bug-reporting with a link to the student'}
                />
            </FooterActions>
        );
    } else if (student.goalExempt) {
        footer = onHelped ? (
            <FooterActions>
                <Button key="helped" text={helped ? 'Undo helped' : 'Mark helped'} appearance={helped ? 'default' : 'primary'} onClick={() => onHelped(student.id, !helped)} />
            </FooterActions>
        ) : undefined;
    } else if (goals) {
        const checked = student.goalStatus === 'Checked';
        footer = (
            <FooterActions>
                <Button
                    key="goals"
                    ref={goalButton}
                    text={checked ? 'Edit goals' : 'Start goal check-in'}
                    appearance={checked ? 'default' : 'primary'}
                    onClick={startCheckin}
                />
            </FooterActions>
        );
    }

    // The note saves by itself, and the line saying so stays in view under the tab that holds the note.
    // A note that didn't save says why under its field, so the line gives way to it.
    const onNoteTab = view === 'main' && tab === 'tips' && !noteProblem;
    const footerWithStatus = onNoteTab ? (
        <div style={FOOTER_STACK}>
            <p id={noteStatusId} className="body-sm" style={SUBLINE} data-note-status>{noteStatus}</p>
            {footer}
        </div>
    ) : footer;

    const modal = (
        <Modal
            open={show}
            inline
            width="8-col"
            height="fill"
            header={header}
            ariaLabel={titleText}
            aria-describedby={inReport || inGoalReport ? sublineId : undefined}
            tabs={tabs}
            activeTab={tab}
            onTabChange={setTab}
            // A stray press outside cannot throw away a check-in half filled.
            blanket={inCheckin ? 'static' : true}
            // In a check-in, Escape leaves the check-in and the pop-up stays.
            onOpenChange={(isOpen, details) => {
                if (isOpen) return;
                if (inCheckin && details.reason === 'escape-key') {
                    details.cancel();
                    leaveCheckin();
                    return;
                }
                handleClose(details.event);
            }}
            footer={footerWithStatus}
        >
            {view === 'notes' ? allNotes : null}
            {inGoalReport ? (
                <div ref={goalReportBody} style={STACK}>
                    {unnamedNotice}
                    <GoalReportSection
                        shown={shownGoals(goals)}
                        value={expected}
                        error={goalReportTried && !expected.trim() ? EXPECTED_ERROR : undefined}
                        failed={goalReportFailed}
                        sending={isSendingGoalReport}
                        onChange={setExpected}
                    />
                </div>
            ) : null}
            {inReport ? (
                <div ref={reportBody} style={STACK}>
                    {unnamedNotice}
                    {reportFailed ? (
                        <SectionMessage
                            appearance="danger"
                            title="Report wasn’t sent"
                            dismissible={false}
                        >
                            Your entries are kept. Check your connection, then Try again.
                        </SectionMessage>
                    ) : null}
                    <RosterChangesSection report={report} records={records} errors={errors} onChange={setReport} />
                </div>
            ) : null}
            {inCheckin ? (
                <GoalCheckInSection
                    {...checkin.props}
                    autoFocus={checkinFocus}
                    showShare={!(shareHidden || shareHiddenHere)}
                    onHideShare={hideShare}
                />
            ) : null}
        </Modal>
    );

    return <div style={inCheckin ? AROUND_CHECKIN : AROUND}>{modal}</div>;
};

const tipShape = PropTypes.shape({
    kind: PropTypes.oneOf(TIP_KINDS).isRequired,
    text: PropTypes.string.isRequired,
    why: PropTypes.string.isRequired,
    tutors: PropTypes.number.isRequired,
    sessions: PropTypes.number.isRequired,
    lastSeen: PropTypes.string.isRequired,
});

const noteShape = PropTypes.shape({
    when: PropTypes.string.isRequired,
    author: PropTypes.string.isRequired,
    text: PropTypes.string.isRequired,
});

StudentModal.propTypes = {
    /** The student, as Work with students lists them: `{ id, name, firstName, legalName, goalStatus }`, by their preferred name once one is saved. */
    student: PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        firstName: PropTypes.string,
        /** The legal name, never shown; the name itself when none is saved. */
        legalName: PropTypes.string,
        /** Set when the record holds a legal name this view was not given: the editor says it stays without naming it. */
        hasOtherLegalName: PropTypes.bool,
        goalStatus: PropTypes.oneOf(GOAL_STATUSES),
        /** Whether the student is not part of goal setting this term. */
        goalExempt: PropTypes.bool,
    }).isRequired,
    /** Whether the pop-up is open. */
    show: PropTypes.bool,
    /** Sessions left this period, for the header tag; none shows no tag. */
    sessionsLeft: PropTypes.number,
    /** The student's tips (`STUDENT_TIPS`): `{ kind, text, why, tutors, sessions, lastSeen }` each; none shows the empty state. */
    tips: PropTypes.arrayOf(tipShape),
    /** Every tutor's notes about the student, newest first (`STUDENT_NOTES`): `{ when, author, text }` each. Holds earlier sessions' notes only, never the current session's. Feeds Tips, All notes, and Your past notes. */
    notes: PropTypes.arrayOf(noteShape),
    /** The student's goals (`STUDENT_GOALS`), for the Goals tab and the goal check-in; none shows the empty state and no check-in. */
    goals: goalsShape,
    /** When the AI summary was last updated, as the Tips line writes it. */
    updated: PropTypes.string,
    /** Today's note as the host keeps it. */
    note: PropTypes.string,
    /** The tab it opens on: `tips` (Tips and notes) or `goals`: a drawn state's story. */
    initialTab: PropTypes.oneOf(['tips', 'goals']),
    /** The view it opens on: `main` (the tabs), `notes` (All notes), `checkin` (the goal check-in), `report` (Report a roster change) or `goal-report` (Report goal data): a drawn state's story. */
    initialView: PropTypes.oneOf(['main', 'notes', 'checkin', 'report', 'goal-report']),
    /** How Your past notes starts: `closed` (default), `open` (the latest 3 shown), or `all`: a drawn state's story. */
    initialPastNotes: PropTypes.oneOf(['closed', 'open', 'all']),
    /** How Report a roster change is filled when it opens on `report`: `{ change, detail, match, note }`, a drawn state's story. */
    initialReport: PropTypes.shape({
        change: PropTypes.oneOf(['moved', 'left', 'same', 'other']),
        detail: PropTypes.string,
        match: PropTypes.string,
        note: PropTypes.string,
    }),
    /** Called with the student's id and the report on every change, for a host that keeps it past a close. */
    onReportChange: PropTypes.func,
    /** A goal check-in not finished, as `onCheckinDraftChange` last gave it: Start goal check-in picks it up. */
    checkinDraft: PropTypes.shape({ at: PropTypes.number, furthest: PropTypes.number, draft: PropTypes.object, held: PropTypes.object }),
    /** Called with the student's id and the check-in chosen so far. */
    onCheckinDraftChange: PropTypes.func,
    /** Which saves for this student the host has on their way: `{ note, report, goal, preferredName, goalReport }`. */
    saving: PropTypes.shape({ note: PropTypes.bool, report: PropTypes.bool, goal: PropTypes.bool, preferredName: PropTypes.bool, goalReport: PropTypes.bool }),
    /** Which saves for this student the host knows failed, by the same names. */
    failedSaves: PropTypes.shape({ note: PropTypes.bool, report: PropTypes.bool, goal: PropTypes.bool, preferredName: PropTypes.bool, goalReport: PropTypes.bool }),
    /** Try again on a failed save's message, called with its name from `failedSaves`. */
    onRetrySave: PropTypes.func,
    /** Another student's save failed: the pop-up says that a save failed, without saying whose. */
    otherSaveFailed: PropTypes.bool,
    /** Whether it opens with the preferred-name editor open: a drawn state's story. */
    initialNameEdit: PropTypes.bool,
    /** Whether it opens with the header's More menu open: a drawn state's story. */
    initialMoreOpen: PropTypes.bool,
    /** Where the goal check-in opens on `checkin`: `{ step, draft, tried, listOpen }`, as `useGoalCheckin` takes it. */
    initialCheckin: PropTypes.shape({
        step: PropTypes.oneOf(['progress', 'effort', 'strategy']),
        draft: PropTypes.object,
        tried: PropTypes.bool,
        listOpen: PropTypes.oneOf(['if', 'then']),
    }),
    /** The tip rows open when it first shows, by index (`'0'`, `'1'`, `'2'`): a drawn state's story. */
    initialOpenTips: PropTypes.arrayOf(PropTypes.string),
    /** The note's save state when it first shows, `saved` or `failed`: a drawn state's story. */
    initialSaveStatus: PropTypes.oneOf(['saved', 'failed']),
    /** Whether Don't show again has hidden the goal check-in's share message for the rest of the session. */
    shareHidden: PropTypes.bool,
    /** Don't show again, on the goal check-in's share message. */
    onHideShare: PropTypes.func,
    /** Finish goal check-in: called with the student's id and `{ effort, progress, strategy }`; the host marks the student Checked. */
    onFinishCheckin: PropTypes.func,
    /** Edit goals: called with the student's id as Edit goals opens; the host shows the student un-checked until the update is saved. */
    onEditGoals: PropTypes.func,
    /** Leave the goal edit: called with the student's id on Back or Close out of an edit; the earlier update stands and the student is Checked again. */
    onLeaveEdit: PropTypes.func,
    /** Called with the note's text on every change. */
    onNoteChange: PropTypes.func,
    /** Saves the note: called with the student's id and the text; reject to show the failure. Resolves by default. */
    onSaveNote: PropTypes.func,
    /** Who approves a roster change, as Send names them: the session's supervisor. */
    supervisor: PropTypes.string,
    /** The session's school, whose students alone the record matcher lists. */
    school: PropTypes.string,
    /** Whether a roster change sent for this student still waits for approval: the More menu then offers none. */
    reportPending: PropTypes.bool,
    /** The school's other student records, for the record matcher (`MATCH_RECORDS`): `{ id, name, initials, grade, teacher, lastSeen }` each. */
    records: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        initials: PropTypes.string.isRequired,
        grade: PropTypes.string.isRequired,
        teacher: PropTypes.string.isRequired,
        lastSeen: PropTypes.string.isRequired,
    })),
    /** Save on the preferred-name editor: called with the student's id and the name typed, trimmed. */
    onSavePreferredName: PropTypes.func,
    /** Send on Report a roster change, once nothing is missing: called with the student's id and `{ change, detail, match, note }`. */
    onSendReport: PropTypes.func,
    /** For a goal-exempt student: whether the tutor marked them helped today. */
    helped: PropTypes.bool,
    /** Mark helped and Undo helped: called with the student's id and the new value; without it, as for an absent student, there is no button. */
    onHelped: PropTypes.func,
    /** When wrong goal data was reported for this student, such as "3:46 PM"; null until then. */
    goalsReportedAt: PropTypes.string,
    /** What is typed in Report goal data, as `onGoalReportChange` last gave it. */
    goalReportDraft: PropTypes.string,
    /** Called with the student's id and the text on every change, for a host that keeps it past a close. */
    onGoalReportChange: PropTypes.func,
    /** Send report on Report goal data: called with the student's id and what the tutor expected; reject to show the failure. */
    onSendGoalReport: PropTypes.func,
    /** Close, Escape or a press on the Blanket. During the goal check-in, Close and Escape leave the check-in first and a press on the Blanket does nothing. */
    onClose: PropTypes.func,
};

export { StudentModal, StudentModal as StudentPopup };
export default StudentModal;
