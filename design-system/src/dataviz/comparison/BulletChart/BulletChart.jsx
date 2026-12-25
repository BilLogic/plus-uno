import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import PlusChart from '@/dataviz/PlusChart';
import chartTheme, { CHART_BAR_RADIUS, CHART_LINE_WIDTH_NUMBER } from '@/dataviz/chartTheme';
import { valueSpan } from '@/dataviz/chartFormat';
import { BRAND, CHROME, STATUS, sortCategories } from '@/dataviz/palette';

/** The quality ranges behind the bars on a 0 to 100 scale. */
const QUALITY_BANDS = [
    { from: 0, to: 60, color: 'var(--ds-background-danger)' },
    { from: 60, to: 80, color: 'var(--ds-background-warning)' },
    { from: 80, to: 100, color: 'var(--ds-background-success)' },
];

/**
 * BulletChart Component
 * Shows actual vs target values, over qualitative ranges only when asked.
 * Great for KPI dashboards and for a goal's history against its target.
 */
const BulletChart = ({
    data = [],
    categories = [],
    height = 200,
    sort = true,
    bands = false,
    max = 100,
    vertical = false,
    valueAxis = true,
    unit,
}) => {
    const { categories: orderedCategories, series: [{ data: orderedData }] } = useMemo(
        () => (sort ? sortCategories({ categories, series: [{ data }] }) : { categories, series: [{ data }] }),
        [categories, data, sort],
    );

    const options = {
        ...chartTheme,
        chart: {
            ...chartTheme.chart,
            type: 'bullet',
            height: height,
            inverted: !vertical
        },
        title: { text: null },
        xAxis: {
            ...chartTheme.xAxis,
            categories: orderedCategories
        },
        yAxis: {
            ...chartTheme.yAxis,
            gridLineWidth: 0,
            // The value axis names nothing: the categories and the tooltip carry the words.
            title: { text: null },
            labels: { ...chartTheme.yAxis.labels, enabled: valueAxis },
            plotBands: bands ? QUALITY_BANDS : [],
            max
        },
        tooltip: {
            ...chartTheme.tooltip,
            pointFormat: unit
                ? `${valueSpan('{point.y}')} of ${valueSpan('{point.target}')} ${unit}`
                : `${valueSpan('{point.y}')} (target: ${valueSpan('{point.target}')})`
        },
        plotOptions: {
            bullet: {
                pointPadding: 0.25,
                borderWidth: 0,
                borderRadius: CHART_BAR_RADIUS,
                color: BRAND,
                targetOptions: {
                    width: '140%',
                    height: 3 + 2 * CHART_LINE_WIDTH_NUMBER,
                    color: STATUS.success,
                    borderColor: CHROME.surface,
                    borderWidth: CHART_LINE_WIDTH_NUMBER,
                }
            }
        },
        series: [{
            data: orderedData
        }],
        legend: { enabled: false }
    };

    return (
        <div style={{ width: '100%', height: height }}>
            <PlusChart options={options} />
        </div>
    );
};

BulletChart.propTypes = {
    /** Array of { y: actual, target: target } objects */
    data: PropTypes.arrayOf(PropTypes.shape({
        y: PropTypes.number,
        target: PropTypes.number
    })),
    /** Category labels */
    categories: PropTypes.arrayOf(PropTypes.string),
    /** Chart height */
    height: PropTypes.number,
    /** Sort categories from most to least by default; pass false for ordinal or temporal axes. */
    sort: PropTypes.bool,
    /** The danger, warning and success ranges behind the bars, on a 0 to 100 scale. Off by default; pass true to draw them. */
    bands: PropTypes.bool,
    /** The top of the value scale. Defaults to 100; pass the largest value the bars can reach when the values are not percentages. */
    max: PropTypes.number,
    /** Stand the bars upright, one column per category. Defaults to rows. */
    vertical: PropTypes.bool,
    /** Show the value scale's numbers. Pass false when the tooltip and a table beside the chart carry the values. */
    valueAxis: PropTypes.bool,
    /** The values' unit, as in "min". The tooltip then reads "20 of 40 min". */
    unit: PropTypes.string,
};

export default BulletChart;
