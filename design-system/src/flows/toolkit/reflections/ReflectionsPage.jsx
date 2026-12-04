import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    BarChart,
    Button,
    DynamicTable,
    EmptyState,
    Heading,
    LineChart,
    ProgressBar,
    Sidebar,
    StatusTag,
    Tabs,
    Tooltip,
} from '@/components';
import { Card, Frame, Page, Section, Table } from '@/templates';

import { REFLECTIONS_PAGE, TUTOR } from '../fixtures.js';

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

/** Status sorts owed first: due soon, then overdue, then submitted. */
const statusRank = (row) => (row.owed ? (row.due === 'Overdue' ? 1 : 0) : 2);

const subtle = { color: 'var(--ds-text-subtle)' };

/**
 * The Sidebar as the boards draw it for a tutor on Reflections: the role's
 * rows plus Clips under Training and Reflections and Feedback under the
 * Toolkit, the open session tab under Sessions, and the account row with no
 * Inbox bell.
 */
const ReflectionsSidebar = () => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="toolkit-reflections"
        lessonsLeft={2}
        account={TUTOR}
        groups={[
            { id: 'training', items: [{ id: 'clips', text: 'Clips', icon: 'circle-play' }] },
            {
                id: 'toolkit',
                items: [
                    { id: 'toolkit-reflections', text: 'Reflections', icon: 'file-lines' },
                    { id: 'feedback', text: 'Feedback', icon: 'message', count: 2, countLabel: '2 new' },
                ],
            },
        ]}
        tabs={{
            sessions: [{ id: 'lincoln-middle-today', label: '3:30 · Whitaker', tooltip: 'Lincoln Middle, Ms. Whitaker, 3:30 to 4:30' }],
        }}
    />
);

/**
 * The Due banner: the owed count and the oldest owed date, the 24-hour
 * on-time meter and Write reflection; caught up, the heading says so, the
 * meter stays and the action goes.
 */
const DueBanner = ({ owedCount, oldestOwed, onTime, onWriteReflection }) => {
    const percent = Math.round((onTime.written / onTime.of) * 1000) / 10;
    return (
        <Card surface="raised">
            <section
                aria-label="Reflections to write"
                style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--inline-xl)' }}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', flex: '1 1 auto', minInlineSize: 0 }}>
                    <Heading as="h2" size="md">
                        {owedCount ? `${owedCount} reflection${owedCount === 1 ? '' : 's'} to write` : "You're caught up"}
                    </Heading>
                    <span className="body-sm" style={subtle}>
                        {oldestOwed ? `The oldest is from ${oldestOwed.date} at ${oldestOwed.school}.` : 'No reflections to write.'}
                    </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', inlineSize: 'var(--width-1500)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--inline-md)' }}>
                        <span className="body-sm" style={subtle}>Written within 24 hours</span>
                        <span className="body-sm" style={{ fontVariantNumeric: 'tabular-nums' }}>{`${onTime.written} of ${onTime.of}`}</span>
                    </div>
                    <ProgressBar value={percent} ariaLabel="Reflections written within 24 hours" />
                </div>
                {owedCount ? <Button text="Write reflection" appearance="primary" onClick={() => onWriteReflection?.()} /> : null}
            </section>
        </Card>
    );
};

DueBanner.propTypes = {
    owedCount: PropTypes.number.isRequired,
    oldestOwed: PropTypes.shape({ date: PropTypes.string, school: PropTypes.string }),
    onTime: PropTypes.shape({ written: PropTypes.number, of: PropTypes.number }).isRequired,
    onWriteReflection: PropTypes.func,
};

/** One chart card: its title, the question it answers, the chart, and a closing count or note. */
const ChartCard = ({ title, caption, footnote, children }) => (
    <Card title={title} description={caption} minWidth={304} style={{ flex: '1 1 0' }}>
        {children}
        {footnote ? <p className="body-sm" style={{ margin: 0, ...subtle }}>{footnote}</p> : null}
    </Card>
);

ChartCard.propTypes = {
    title: PropTypes.string.isRequired,
    caption: PropTypes.string.isRequired,
    footnote: PropTypes.string,
    children: PropTypes.node.isRequired,
};

/**
 * The teal ramp from the chart color foundation, strongest first: magnitude
 * in one hue, so the biggest value draws darkest.
 */
const TEAL_RAMP = ['--chart-teal-boldest', '--chart-teal-bolder', '--chart-teal-bold', '--ds-background-accent-teal-subtler'];

/** The ramp step for rank `rank` of `count` (0 is the biggest), spread over the whole ramp. */
const tealTone = (rank, count) => {
    const last = TEAL_RAMP.length - 1;
    const step = count <= 1 ? 0 : Math.round((rank / (count - 1)) * last);
    return `var(${TEAL_RAMP[step]})`;
};

/** The goal answers in their order on the form, darkest for Ahead of goal. */
const GOAL_LEVELS = [
    { key: 'ahead', label: 'Ahead of goal' },
    { key: 'onTrack', label: 'On track' },
    { key: 'needsSupport', label: 'Needs support' },
];

/**
 * Past week: three charts from the tutor's own submitted answers. Session
 * ratings by session, Goal progress per answer, and the students answered
 * "Needs support", most sessions first and darker for more.
 */
const PastWeek = ({ pastWeek }) => {
    const { range, reflectionCount, ratings, goals, needsSupport } = pastWeek;
    const goalTotal = GOAL_LEVELS.reduce((sum, level) => sum + goals[level.key], 0);
    const supportOrder = [...needsSupport].sort((a, b) => b.sessions - a.sessions);
    const supportBars = supportOrder.map((s, rank) => ({ y: s.sessions, color: tealTone(rank, supportOrder.length) }));
    return (
        <Section title="Past week" description={range}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--inline-lg)' }}>
                <ChartCard title="Session ratings" caption='Your answer to "How did it go?" 1 is Rough, 5 is Great.'>
                    <LineChart
                        height={200}
                        categories={ratings.map((r) => r.date)}
                        data={[{ name: 'Your rating', data: ratings.map((r) => r.rating) }]}
                        yDomain={[1, 5]}
                        yTicks={[1, 3, 5]}
                    />
                </ChartCard>
                <ChartCard
                    title="Goal progress"
                    caption='"Goal progress this week", one answer per student'
                    footnote={`${goalTotal} answers across ${reflectionCount} reflections`}
                >
                    <BarChart
                        horizontal
                        sort={false}
                        showLegend={false}
                        height={128}
                        categories={GOAL_LEVELS.map((level) => level.label)}
                        series={[{
                            name: 'Answers',
                            data: GOAL_LEVELS.map((level, i) => ({
                                y: goals[level.key],
                                color: tealTone(i, GOAL_LEVELS.length),
                            })),
                        }]}
                    />
                </ChartCard>
                <ChartCard
                    title="Students who need support"
                    caption="Same goal question, by student"
                    footnote="Everyone else: on track or ahead"
                >
                    <BarChart
                        horizontal
                        sort={false}
                        showLegend={false}
                        height={128}
                        xAxisMax={Math.max(...needsSupport.map((s) => s.of))}
                        categories={supportOrder.map((s) => `${s.name}, ${s.sessions} of ${s.of}`)}
                        series={[{ name: 'Sessions with Needs support', data: supportBars }]}
                    />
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
 * The columns. Widths come from the width scale so the school column takes
 * what is left. The Action column's header is a visible "Action": DynamicTable
 * names a column only with plain text, so it cannot be hidden as drawn.
 */
const HEAD = {
    cells: [
        { key: 'date', content: 'Date', isSortable: true, width: 'var(--width-1000)' },
        { key: 'time', content: 'Time', isSortable: true, width: 'var(--width-1000)' },
        { key: 'school', content: 'School and period', isSortable: true },
        { key: 'students', content: 'Students', isSortable: true, width: 'var(--width-1000)' },
        { key: 'status', content: 'Status', isSortable: true, width: 'var(--width-1400)' },
        { key: 'action', content: 'Action', width: 'var(--width-1400)' },
    ],
};

/** One table row: date, time, school and period, students, status, and the one Button. */
const tableRow = (row, onOpen) => {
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
                            <Tooltip text={row.escalation}>
                                <span tabIndex={0}><StatusTag>Escalation · Closed</StatusTag></span>
                            </Tooltip>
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
const AllReflections = ({ reflections, onOpen }) => {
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
                rows={shown.map((row) => tableRow(row, onOpen))}
                defaultSortKey="status"
                defaultSortOrder="ascending"
                rowsPerPage={25}
                emptyView={<EmptyState spacing="compact" header="All done" description="No reflections to write right now." />}
            />
        </Table>
    );
};

AllReflections.propTypes = {
    reflections: PropTypes.arrayOf(PropTypes.object).isRequired,
    onOpen: PropTypes.func,
};

/**
 * Toolkit › Reflections: the tutor's own reflections in the Frame with the
 * PLUS Sidebar. The Due banner, the Past week charts, then All reflections.
 * Everything is read from the Toolkit fixtures in memory; a row's Button
 * reports which row and action through `onOpen`, and wiring it to the
 * Reflect, No-show and Report forms is the journey's job.
 */
const ReflectionsPage = ({ state = 'owed', onOpen, onWriteReflection }) => {
    const data = REFLECTIONS_PAGE[state];
    const owedCount = data.reflections.filter((row) => row.owed).length;
    return (
        <Frame sidebarDocked sidebar={<ReflectionsSidebar />}>
            <Page title="Reflections">
                <DueBanner
                    owedCount={owedCount}
                    oldestOwed={data.oldestOwed}
                    onTime={data.onTime}
                    onWriteReflection={onWriteReflection}
                />
                <PastWeek pastWeek={data.pastWeek} />
                <AllReflections key={state} reflections={data.reflections} onOpen={onOpen} />
            </Page>
        </Frame>
    );
};

ReflectionsPage.propTypes = {
    /** Which drawn state the page opens in: `owed` (board 1.1) or `caughtUp` (board 1.2). */
    state: PropTypes.oneOf(Object.keys(REFLECTIONS_PAGE)),
    /** A row's Button: called with the row (from the fixtures) and its action, `write`, `explain-absence`, `report` or `view`. */
    onOpen: PropTypes.func,
    /** The Due banner's Write reflection. */
    onWriteReflection: PropTypes.func,
};

export default ReflectionsPage;
