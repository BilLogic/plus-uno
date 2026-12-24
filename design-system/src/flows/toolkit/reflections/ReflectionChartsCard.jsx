import React, { useId } from 'react';
import PropTypes from 'prop-types';

import { DotRows, LineChart, StackedBarChart, Card, Section } from '@/components';
import { chartPalette, CHART_BAR_HEIGHT } from '@/dataviz';

// One chart card: its title and the chart, in a group named by the title. What
// the card does not print is in the chart's `note`, for hover and screen readers.
const ChartCard = ({ title, caption, chartTestId, children }) => {
    const titleId = useId();
    return (
        <Card
            data-testid="charts-card"
            title={<span id={titleId} data-testid="charts-card-title">{title}</span>}
            description={caption}
        >
            <div role="group" aria-labelledby={titleId} data-testid={chartTestId}>{children}</div>
        </Card>
    );
};

ChartCard.propTypes = {
    title: PropTypes.string.isRequired,
    caption: PropTypes.string,
    chartTestId: PropTypes.string,
    children: PropTypes.node.isRequired,
};

// The goal answers in their order on the form, each with one fixed color, so a
// color always means the same answer, whatever the counts.
const { STATUS } = chartPalette;
const GOAL_LEVELS = [
    { key: 'ahead', label: 'Ahead of goal', color: STATUS.successBold },
    { key: 'onTrack', label: 'On track', color: STATUS.success },
    { key: 'needsSupport', label: 'Needs support', color: STATUS.warning },
];

// Goal progress: one stacked bar of the answers in form order on the Core
// stacked bar chart, with no axes and a legend that carries the counts.
const GoalProgressBar = ({ goals, range, note }) => (
    <StackedBarChart
        height={CHART_BAR_HEIGHT}
        horizontal
        showAxes={false}
        showLegend
        dates={[range]}
        note={note}
        data={[{
            segments: GOAL_LEVELS.map((level) => ({
                name: level.label,
                value: goals[level.key],
                height: String(goals[level.key]),
                color: level.color,
            })),
        }]}
    />
);

GoalProgressBar.propTypes = {
    goals: PropTypes.shape({ ahead: PropTypes.number, onTrack: PropTypes.number, needsSupport: PropTypes.number }).isRequired,
    range: PropTypes.string.isRequired,
    note: PropTypes.string.isRequired,
};

// Cards in a row: as many as keep each card at its minimum width, with the grid gutter between.
export const cardRow = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, var(--card-min-width-md)), 1fr))',
    gap: 'var(--grid-gutter)',
};

/**
 * The Past week section of Reflections: three charts drawn from the tutor's own submitted answers.
 */
const ReflectionChartsCard = ({ pastWeek }) => {
    const { range, reflectionCount, ratings, goals, needsSupport } = pastWeek;
    const goalTotal = GOAL_LEVELS.reduce((sum, level) => sum + goals[level.key], 0);
    const mostSupport = chartPalette.mostToLeast(needsSupport, (s) => s.sessions.filter(Boolean).length);
    return (
        <Section data-testid="charts-section" title="Past week" description={range}>
            <div style={cardRow}>
                <ChartCard
                    chartTestId="chart-session-ratings"
                    title="Session ratings"
                >
                    <LineChart
                        height={200}
                        categories={ratings.map((r) => r.date)}
                        data={[{ name: 'Your rating', data: ratings.map((r) => r.rating) }]}
                        yDomain={[1, 5]}
                        yTicks={[1, 3, 5]}
                        showLegend={false}
                        xAxisLabelsAtEnds
                        note='Your answer to "How did it go?" 1 is Rough, 5 is Great.'
                    />
                </ChartCard>
                <ChartCard
                    chartTestId="chart-goal-progress"
                    title="Goal progress"
                >
                    <GoalProgressBar
                        goals={goals}
                        range={range}
                        note={`"Goal progress this week", one answer per student. ${goalTotal} answers across ${reflectionCount} reflections.`}
                    />
                </ChartCard>
                <ChartCard
                    chartTestId="chart-needs-support"
                    title="Needs support"
                    caption="By session"
                >
                    <DotRows
                        rows={mostSupport.map((s) => ({ name: s.name, marks: s.sessions }))}
                        note="Same goal question, by student. Everyone else: on track or ahead."
                    />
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
        needsSupport: PropTypes.arrayOf(PropTypes.shape({ name: PropTypes.string, sessions: PropTypes.arrayOf(PropTypes.bool) })).isRequired,
    }).isRequired,
};

export { ReflectionChartsCard, ReflectionChartsCard as Charts };
export default ReflectionChartsCard;
