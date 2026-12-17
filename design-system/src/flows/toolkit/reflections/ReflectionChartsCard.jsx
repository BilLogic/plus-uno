import React, { useId } from 'react';
import PropTypes from 'prop-types';

import { BarChart, LineChart, StackedBarChart } from '@/components';
import { chartPalette, CHART_BAR_HEIGHT, CHART_LIST_GAP, CHART_LIST_LINE_HEIGHT, CHART_TRACK_THICKNESS } from '@/dataviz';
import { Card, Section } from '@/templates';

const column = (gapVar) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gapVar})` });
const subtle = { color: 'var(--ds-text-subtle)' };

// One chart card: its title, the question it answers, the chart, and a
// closing count or note. The chart sits in a group named by the card title.
const ChartCard = ({ title, caption, footnote, chartTestId, children }) => {
    const titleId = useId();
    return (
        <Card
            data-testid="charts-card"
            title={<span id={titleId} data-testid="charts-card-title">{title}</span>}
            description={caption}
        >
            <div style={column('--card-stack-md')}>
                <div role="group" aria-labelledby={titleId} data-testid={chartTestId}>{children}</div>
                {footnote ? <p className="body-sm" style={{ margin: 0, ...subtle }}>{footnote}</p> : null}
            </div>
        </Card>
    );
};

ChartCard.propTypes = {
    title: PropTypes.string.isRequired,
    caption: PropTypes.string.isRequired,
    footnote: PropTypes.string,
    chartTestId: PropTypes.string,
    children: PropTypes.node.isRequired,
};

// The goal answers in their order on the form.
const GOAL_LEVELS = [
    { key: 'ahead', label: 'Ahead of goal' },
    { key: 'onTrack', label: 'On track' },
    { key: 'needsSupport', label: 'Needs support' },
];

// Teal tones by size: the biggest count draws darkest and equal counts share
// one tone, so a tone always means a size.
const toneBySize = (items, value) => {
    const sizes = [...new Set(items.map(value))].sort((a, b) => b - a);
    return items.map((item) => ({
        ...item,
        color: chartPalette.sequentialTone(sizes.indexOf(value(item)), sizes.length, 'teal'),
    }));
};

// Goal progress: one stacked bar of the answers in form order on the Core
// stacked bar chart, with no axes and a legend that carries the counts.
const GoalProgressBar = ({ goals, range }) => {
    const levels = toneBySize(
        GOAL_LEVELS.map((level) => ({ ...level, count: goals[level.key] })),
        (level) => level.count,
    );
    return (
        <StackedBarChart
            height={CHART_BAR_HEIGHT}
            horizontal
            showAxes={false}
            showLegend
            dates={[range]}
            data={[{
                segments: levels.map((level) => ({
                    name: level.label,
                    value: level.count,
                    height: String(level.count),
                    color: level.color,
                })),
            }]}
        />
    );
};

GoalProgressBar.propTypes = {
    goals: PropTypes.shape({ ahead: PropTypes.number, onTrack: PropTypes.number, needsSupport: PropTypes.number }).isRequired,
    range: PropTypes.string.isRequired,
};

// Students who need support: one bar per student on the Core bar chart, most
// sessions first and darkest for the most, the name at the row's start and
// the count as text at its end ("3 of 3"). Each bar is the share of the
// student's own sessions, so a row's full length is that student's total;
// the bars are as thick as a progress bar. Screen readers and the tooltip
// read the count, "1 of 3 sessions", not the share.
export const NeedsSupportBars = ({ students }) => {
    const order = chartPalette.toneByRank(chartPalette.mostToLeast(students, (s) => s.sessions), 'teal', (s) => s.sessions);
    return (
        <BarChart
            height={order.length * (CHART_LIST_LINE_HEIGHT + CHART_LIST_GAP)}
            horizontal
            chartSpacing={[0, 0, 0, 0]}
            sort={false}
            showLegend={false}
            showValueAxis={false}
            pointWidth={CHART_TRACK_THICKNESS}
            xAxisMax={100}
            categories={order.map((s) => s.name)}
            endLabels={order.map((s) => `${s.sessions} of ${s.of}`)}
            pointDescriptions={order.map((s) => `${s.sessions} of ${s.of} sessions`)}
            series={[{
                name: 'Sessions answered Needs support',
                data: order.map((s) => ({ y: (s.sessions / s.of) * 100, color: s.color })),
            }]}
        />
    );
};

NeedsSupportBars.propTypes = {
    students: PropTypes.arrayOf(PropTypes.shape({ name: PropTypes.string, sessions: PropTypes.number, of: PropTypes.number })).isRequired,
};

// Cards in a row: as many as keep each card at its minimum width, with the grid gutter between.
const cardRow = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(var(--card-min-width-md), 1fr))',
    gap: 'var(--grid-gutter)',
};

/**
 * The Past week section of Reflections: three charts drawn from the tutor's own submitted answers.
 */
const ReflectionChartsCard = ({ pastWeek }) => {
    const { range, reflectionCount, ratings, goals, needsSupport } = pastWeek;
    const goalTotal = GOAL_LEVELS.reduce((sum, level) => sum + goals[level.key], 0);
    return (
        <Section data-testid="charts-section" title="Past week" description={range}>
            <div style={cardRow}>
                <ChartCard
                    chartTestId="chart-session-ratings"
                    title="Session ratings"
                    caption='Your answer to "How did it go?" 1 is Rough, 5 is Great.'
                >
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
                    chartTestId="chart-goal-progress"
                    title="Goal progress"
                    caption='"Goal progress this week", one answer per student'
                    footnote={`${goalTotal} answers across ${reflectionCount} reflections`}
                >
                    <GoalProgressBar goals={goals} range={range} />
                </ChartCard>
                <ChartCard
                    chartTestId="chart-needs-support"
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

ReflectionChartsCard.propTypes = {
    /** The past week metrics: date range, reflection count, session ratings, student goal progress, and students needing support. */
    pastWeek: PropTypes.shape({
        range: PropTypes.string.isRequired,
        reflectionCount: PropTypes.number.isRequired,
        ratings: PropTypes.arrayOf(PropTypes.shape({ date: PropTypes.string, rating: PropTypes.number })).isRequired,
        goals: PropTypes.shape({ ahead: PropTypes.number, onTrack: PropTypes.number, needsSupport: PropTypes.number }).isRequired,
        needsSupport: PropTypes.arrayOf(PropTypes.shape({ name: PropTypes.string, sessions: PropTypes.number, of: PropTypes.number })).isRequired,
    }).isRequired,
};

export { ReflectionChartsCard, ReflectionChartsCard as Charts };
export default ReflectionChartsCard;
