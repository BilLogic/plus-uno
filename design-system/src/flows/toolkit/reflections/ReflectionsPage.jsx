import React, { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    DynamicTable,
    EmptyState,
    LineChart,
    Sidebar,
    StatusTag,
    Tabs,
    Tooltip,
} from '@/components';
import { chartPalette } from '@/dataviz';
import { Card, Frame, Page, Section, Table } from '@/templates';

import { OWED_KINDS, REFLECTIONS_PAGE, TUTOR } from '../fixtures.js';

/** The pills over the table, and which rows each keeps. */
const VIEWS = [
    { key: 'all', label: 'All', keep: () => true },
    { key: 'to-write', label: 'To write', keep: (row) => Boolean(row.owed) },
    { key: 'submitted', label: 'Submitted', keep: (row) => !row.owed },
];

/** An owed row's Button: the label names what it opens; the accessible name adds the session date. */
const OWED_ACTIONS = {
    write: { text: 'Write', name: (date) => `Write the reflection for ${date}` },
    'explain-absence': { text: 'Explain absence', name: (date) => `Explain absence for ${date}` },
    report: { text: 'Report what happened', name: (date) => `Report what happened for ${date}` },
};
const VIEW_ACTION = { text: 'View', name: (date) => `View the reflection for ${date}` };

/** `returnFocusTo`'s value for the Due banner's Write reflection. */
export const BANNER = 'banner';

/** Status sorts owed first: due soon, then overdue, then submitted. */
const statusRank = (row) => (row.owed ? (row.due === 'Overdue' ? 1 : 0) : 2);

const subtle = { color: 'var(--ds-text-subtle)' };
const column = (gap) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gap})` });
const plainList = { listStyle: 'none', margin: 0, padding: 0 };
const tabular = { fontVariantNumeric: 'tabular-nums' };

/**
 * The Sidebar as the boards draw it for a tutor on Reflections: the role's
 * rows plus Clips under Training and Reflections and Feedback under the
 * Toolkit, the open session tab under Sessions, and the account row with its
 * notifications bell. There is no Inbox row.
 */
const ReflectionsSidebar = ({ onInbox }) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="toolkit-reflections"
        lessonsLeft={2}
        account={TUTOR}
        inboxCount={3}
        onInbox={onInbox}
        groups={[
            { id: 'training', items: [{ id: 'clips', text: 'Clips', icon: 'circle-play' }] },
            {
                id: 'toolkit',
                items: [
                    { id: 'toolkit-reflections', text: 'Reflections', icon: 'file-lines' },
                    { id: 'feedback', text: 'Feedback', icon: 'message', count: 2, countLabel: '2 unseen feedback items' },
                ],
            },
        ]}
        tabs={{
            sessions: [{ id: 'lincoln-middle-today', label: '3:30 · Whitaker', tooltip: 'Lincoln Middle, Ms. Whitaker, 3:30 to 4:30' }],
        }}
    />
);

ReflectionsSidebar.propTypes = {
    onInbox: PropTypes.func.isRequired,
};

/**
 * The on-time meter: reflections written within 24 hours of the session
 * ending, of all. A meter, not progress: it measures a share, nothing is
 * loading toward it.
 */
const OnTimeMeter = ({ written, of }) => {
    const labelId = useId();
    const percent = of ? (written / of) * 100 : 0;
    return (
        <div style={{ ...column('--stack-sm'), inlineSize: 'var(--width-1500)', maxInlineSize: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--inline-md)' }}>
                <span id={labelId} className="body-sm" style={subtle}>Written within 24 hours</span>
                <span className="body-sm" style={tabular}>{`${written} of ${of}`}</span>
            </div>
            <div
                role="meter"
                aria-labelledby={labelId}
                aria-valuemin={0}
                aria-valuemax={of}
                aria-valuenow={written}
                aria-valuetext={`${written} of ${of}`}
                style={{
                    blockSize: 'var(--progress-bar-height)',
                    borderRadius: 'var(--radius-full)',
                    background: 'var(--ds-background-neutral)',
                    overflow: 'hidden',
                }}
            >
                <div
                    style={{
                        blockSize: '100%',
                        inlineSize: `${percent}%`,
                        borderRadius: 'var(--radius-full)',
                        background: 'var(--ds-background-brand-bold)',
                    }}
                />
            </div>
        </div>
    );
};

OnTimeMeter.propTypes = {
    written: PropTypes.number.isRequired,
    of: PropTypes.number.isRequired,
};

/**
 * The Due banner: the owed count and the oldest owed date as the card's title
 * and description; at the end of the row, the 24-hour on-time meter and Write
 * reflection. Caught up, the title says so, the meter keeps its place and the
 * action goes.
 */
const DueBanner = ({ owedCount, oldestOwed, onTime, onWriteReflection, buttonRef }) => (
    <Card
        surface="raised"
        title={owedCount ? `${owedCount} reflection${owedCount === 1 ? '' : 's'} to write` : "You're caught up"}
        description={oldestOwed ? `The oldest is from ${oldestOwed.date} at ${oldestOwed.school}.` : 'No reflections to write.'}
        actions={(
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-xl)' }}>
                <OnTimeMeter written={onTime.written} of={onTime.of} />
                {owedCount ? <Button text="Write reflection" appearance="primary" ref={buttonRef} onClick={() => onWriteReflection?.()} /> : null}
            </div>
        )}
    />
);

DueBanner.propTypes = {
    owedCount: PropTypes.number.isRequired,
    oldestOwed: PropTypes.shape({ date: PropTypes.string, school: PropTypes.string }),
    onTime: PropTypes.shape({ written: PropTypes.number, of: PropTypes.number }).isRequired,
    onWriteReflection: PropTypes.func,
    /** Goes on Write reflection, so focus can come back to it. */
    buttonRef: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.any })]),
};

/**
 * One chart card: its title, the question it answers, the chart, and a
 * closing count or note. The chart sits in a group named by the card title.
 */
const ChartCard = ({ title, caption, footnote, children }) => {
    const titleId = useId();
    return (
        <Card title={<span id={titleId}>{title}</span>} description={caption}>
            <div style={column('--card-stack-md')}>
                <div role="group" aria-labelledby={titleId}>{children}</div>
                {footnote ? <p className="body-sm" style={{ margin: 0, ...subtle }}>{footnote}</p> : null}
            </div>
        </Card>
    );
};

ChartCard.propTypes = {
    title: PropTypes.string.isRequired,
    caption: PropTypes.string.isRequired,
    footnote: PropTypes.string,
    children: PropTypes.node.isRequired,
};

/** The goal answers in their order on the form. */
const GOAL_LEVELS = [
    { key: 'ahead', label: 'Ahead of goal' },
    { key: 'onTrack', label: 'On track' },
    { key: 'needsSupport', label: 'Needs support' },
];

/**
 * Teal tones by size: the biggest count draws darkest and equal counts share
 * one tone, so a tone always means a size.
 */
const toneBySize = (items, value) => {
    const sizes = [...new Set(items.map(value))].sort((a, b) => b - a);
    return items.map((item) => ({
        ...item,
        color: chartPalette.sequentialTone(sizes.indexOf(value(item)), sizes.length, 'teal'),
    }));
};

/**
 * Goal progress: one stacked bar of the answers in form order, and a legend
 * that carries the counts. The bar's text alternative reads the same counts.
 */
const GoalProgressBar = ({ goals }) => {
    const levels = toneBySize(
        GOAL_LEVELS.map((level) => ({ ...level, count: goals[level.key] })),
        (level) => level.count,
    );
    const total = levels.reduce((sum, level) => sum + level.count, 0);
    return (
        <div style={column('--card-stack-md')}>
            <div
                role="img"
                aria-label={`${levels.map((level) => `${level.count} ${level.label.toLowerCase()}`).join(', ')}, of ${total} answers`}
                style={{
                    display: 'flex',
                    gap: 'var(--inline-sm)',
                    blockSize: 'var(--height-150)',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                }}
            >
                {levels.map((level) => (
                    <span key={level.key} style={{ flex: `${level.count} 1 0`, background: level.color }} />
                ))}
            </div>
            <ul style={{ ...plainList, ...column('--stack-sm') }}>
                {levels.map((level) => (
                    <li key={level.key} style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                        <span
                            aria-hidden="true"
                            style={{
                                flex: 'none',
                                inlineSize: 'var(--icon-sm)',
                                blockSize: 'var(--icon-sm)',
                                borderRadius: 'var(--radius-sm)',
                                background: level.color,
                            }}
                        />
                        <span style={{ flex: '1 1 auto' }}>{level.label}</span>
                        <span style={tabular}>{level.count}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

GoalProgressBar.propTypes = {
    goals: PropTypes.shape({ ahead: PropTypes.number, onTrack: PropTypes.number, needsSupport: PropTypes.number }).isRequired,
};

/**
 * Students who need support: one row per student, most sessions first, with
 * a bar on the track of their sessions and the count as text ("3 of 3").
 */
const NeedsSupportBars = ({ students }) => {
    // Most sessions first, darkest for the most.
    const order = chartPalette.toneByRank(chartPalette.mostToLeast(students, (s) => s.sessions), 'teal', (s) => s.sessions);
    return (
        <ul style={{ ...plainList, ...column('--card-stack-md') }}>
            {order.map((s) => (
                <li
                    key={s.name}
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'var(--width-1000) minmax(0, 1fr) auto',
                        alignItems: 'center',
                        gap: 'var(--inline-md)',
                    }}
                >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</span>
                    <span aria-hidden="true" style={{ display: 'block', blockSize: 'var(--progress-bar-height)' }}>
                        <span
                            style={{
                                display: 'block',
                                blockSize: '100%',
                                inlineSize: `${(s.sessions / s.of) * 100}%`,
                                borderStartEndRadius: 'var(--radius-sm)',
                                borderEndEndRadius: 'var(--radius-sm)',
                                background: s.color,
                            }}
                        />
                    </span>
                    <span className="body-sm" style={{ ...subtle, ...tabular, textAlign: 'end' }}>{`${s.sessions} of ${s.of}`}</span>
                </li>
            ))}
        </ul>
    );
};

NeedsSupportBars.propTypes = {
    students: PropTypes.arrayOf(PropTypes.shape({ name: PropTypes.string, sessions: PropTypes.number, of: PropTypes.number })).isRequired,
};

/** Cards in a row: as many as keep each card at its minimum width, with the grid gutter between. */
const cardRow = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(var(--card-min-width-md), 1fr))',
    gap: 'var(--grid-gutter)',
};

/**
 * Past week: three charts from the tutor's own submitted answers. Session
 * ratings by session on the Core line chart; Goal progress and Students who
 * need support are drawn here, as the Charts part draws them.
 */
const PastWeek = ({ pastWeek }) => {
    const { range, reflectionCount, ratings, goals, needsSupport } = pastWeek;
    const goalTotal = GOAL_LEVELS.reduce((sum, level) => sum + goals[level.key], 0);
    return (
        <Section title="Past week" description={range}>
            <div style={cardRow}>
                <ChartCard title="Session ratings" caption='Your answer to "How did it go?" 1 is Rough, 5 is Great.'>
                    <LineChart
                        height={200}
                        categories={ratings.map((r) => r.date)}
                        data={[{ name: 'Your rating', data: ratings.map((r) => r.rating) }]}
                        yDomain={[1, 5]}
                        yTicks={[1, 3, 5]}
                        showLegend={false}
                        xAxisLabelsAtEnds
                    />
                </ChartCard>
                <ChartCard
                    title="Goal progress"
                    caption='"Goal progress this week", one answer per student'
                    footnote={`${goalTotal} answers across ${reflectionCount} reflections`}
                >
                    <GoalProgressBar goals={goals} />
                </ChartCard>
                <ChartCard
                    title="Students who need support"
                    caption="Same goal question, by student"
                    footnote="Everyone else: on track or ahead"
                >
                    <NeedsSupportBars students={needsSupport} />
                </ChartCard>
            </div>
        </Section>
    );
};

PastWeek.propTypes = {
    pastWeek: PropTypes.shape({
        range: PropTypes.string.isRequired,
        reflectionCount: PropTypes.number.isRequired,
        ratings: PropTypes.arrayOf(PropTypes.shape({ date: PropTypes.string, rating: PropTypes.number })).isRequired,
        goals: PropTypes.shape({ ahead: PropTypes.number, onTrack: PropTypes.number, needsSupport: PropTypes.number }).isRequired,
        needsSupport: PropTypes.arrayOf(PropTypes.shape({ name: PropTypes.string, sessions: PropTypes.number, of: PropTypes.number })).isRequired,
    }).isRequired,
};

/**
 * The columns. Only Status and Action set a width: their tags and buttons
 * must show whole. Date, Time and Students size to their text, so the school
 * column, which clips its text, gets the room they do not use instead of
 * being squeezed to a few letters. The Action column draws no heading, as
 * the boards draw it, and is still announced as "Action".
 */
const HEAD = {
    cells: [
        { key: 'date', content: 'Date', isSortable: true },
        { key: 'time', content: 'Time', isSortable: true },
        { key: 'school', content: 'School and period', isSortable: true },
        { key: 'students', content: 'Students', isSortable: true },
        { key: 'status', content: 'Status', isSortable: true, width: 'var(--width-1400)' },
        { key: 'action', content: 'Action', isLabelHidden: true, width: 'var(--width-1400)' },
    ],
};

/** One table row: date, time, school and period, students, status, and the one Button; `actionRef` goes on that Button. */
const tableRow = (row, onOpen, actionRef) => {
    const action = row.owed ? OWED_ACTIONS[row.owed] : VIEW_ACTION;
    const actionId = row.owed ?? 'view';
    return {
        key: row.id,
        cells: [
            { key: row.sortDate, content: <span style={{ fontWeight: 'var(--type-weight-medium)' }}>{row.date}</span> },
            { key: row.sortTime, content: row.time },
            {
                key: row.school,
                content: (
                    <span>
                        <span style={{ fontWeight: 'var(--type-weight-medium)' }}>{row.school}</span>
                        <span style={{ color: 'var(--ds-text-subtlest)' }}> · </span>
                        <span style={subtle}>{row.period}</span>
                    </span>
                ),
            },
            { key: row.students, content: <span style={subtle}>{row.students}</span> },
            {
                key: statusRank(row),
                content: (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                        {row.owed ? (
                            <StatusTag appearance={row.due === 'Overdue' ? 'danger' : 'warning'}>{row.due}</StatusTag>
                        ) : (
                            <StatusTag appearance="success">Submitted</StatusTag>
                        )}
                        {row.escalation ? (
                            <>
                                <Tooltip text={row.escalation}>
                                    <span tabIndex={0} aria-describedby={`${row.id}-escalation`}>
                                        <StatusTag>Escalation · Closed</StatusTag>
                                    </span>
                                </Tooltip>
                                <span id={`${row.id}-escalation`} className="visually-hidden">{row.escalation}</span>
                            </>
                        ) : null}
                    </span>
                ),
            },
            {
                key: 'action',
                align: 'end',
                content: (
                    <Button
                        text={action.text}
                        spacing="compact"
                        aria-label={action.name(row.date)}
                        ref={actionRef}
                        onClick={() => onOpen?.(row, actionId)}
                    />
                ),
            },
        ],
    };
};

/**
 * All reflections: the All, To write and Submitted pills over one table,
 * owed first. Caught up, To write shows the All done empty state.
 */
const AllReflections = ({ reflections, onOpen, returnButton, returnFocusTo }) => {
    const [view, setView] = useState('all');
    const shown = reflections.filter(VIEWS.find((v) => v.key === view).keep);
    return (
        <Table
            title="All reflections"
            views={(
                <Tabs appearance="pill" activeKey={view} onSelect={setView} aria-label="Which reflections">
                    {VIEWS.map((v) => <Tabs.Tab key={v.key} eventKey={v.key}>{v.label}</Tabs.Tab>)}
                </Tabs>
            )}
        >
            <DynamicTable
                label="Reflections, owed first"
                head={HEAD}
                rows={shown.map((row) => tableRow(row, onOpen, row.id === returnFocusTo ? returnButton : undefined))}
                defaultSortKey="status"
                defaultSortOrder="ascending"
                rowsPerPage={25}
                emptyView={<EmptyState spacing="compact" header="All done" description="No reflections to write right now." />}
            />
        </Table>
    );
};

AllReflections.propTypes = {
    reflections: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        date: PropTypes.string.isRequired,
        owed: PropTypes.oneOf(OWED_KINDS),
        due: PropTypes.string,
        escalation: PropTypes.string,
    })).isRequired,
    onOpen: PropTypes.func,
    /** Goes on the Button of the row whose id is `returnFocusTo`. */
    returnButton: PropTypes.shape({ current: PropTypes.any }),
    returnFocusTo: PropTypes.string,
};

/**
 * Toolkit › Reflections: the tutor's own reflections in the Frame with the
 * PLUS Sidebar. The Due banner, the Past week charts, then All reflections.
 * Everything is read from the Toolkit fixtures in memory; a row's Button
 * reports which row and action through `onOpen`, and wiring it to the
 * Reflect, No-show and Report forms is the journey's job.
 */
const ReflectionsPage = ({ state = 'owed', returnFocusTo, onOpen, onWriteReflection, onInbox = () => {} }) => {
    const data = REFLECTIONS_PAGE[state];
    const owedCount = data.reflections.filter((row) => row.owed).length;
    const returnButton = useRef(null);
    // Back from a form, focus lands on the Button that opened it.
    useEffect(() => {
        if (returnFocusTo) returnButton.current?.focus();
    }, [returnFocusTo]);
    return (
        <Frame sidebarDocked sidebar={<ReflectionsSidebar onInbox={onInbox} />}>
            <Page title="Reflections">
                <DueBanner
                    owedCount={owedCount}
                    oldestOwed={data.oldestOwed}
                    onTime={data.onTime}
                    onWriteReflection={onWriteReflection}
                    buttonRef={returnFocusTo === BANNER ? returnButton : undefined}
                />
                <PastWeek pastWeek={data.pastWeek} />
                <AllReflections key={state} reflections={data.reflections} onOpen={onOpen} returnButton={returnButton} returnFocusTo={returnFocusTo} />
            </Page>
        </Frame>
    );
};

ReflectionsPage.propTypes = {
    /** Which drawn state the page opens in: `owed` (board 1.1) or `caughtUp` (board 1.2). */
    state: PropTypes.oneOf(Object.keys(REFLECTIONS_PAGE)),
    /**
     * The Button that takes focus when the page opens, as it does back from
     * the form it opened: a row's id, or `banner` for the Due banner's Write
     * reflection.
     */
    returnFocusTo: PropTypes.string,
    /** A row's Button: called with the row (from the fixtures) and its action, `write`, `explain-absence`, `report` or `view`. */
    onOpen: PropTypes.func,
    /** The Due banner's Write reflection. */
    onWriteReflection: PropTypes.func,
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default ReflectionsPage;
