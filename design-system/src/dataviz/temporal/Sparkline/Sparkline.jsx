import React from 'react';
import PropTypes from 'prop-types';
import PlusChart from '@/dataviz/PlusChart';
import { tooltipHeaderFormat, valueSpan } from '@/dataviz/chartFormat';
import chartTheme, { CHART_LINE_WIDTH_NUMBER, CHART_MARKER_RADIUS, CHART_SPACING_MICRO } from '@/dataviz/chartTheme';
import { BRAND, STATUS } from '@/dataviz/palette';

/** What a sparkline's line may mean: the brand by default, or a status. */
export const SPARKLINE_TONES = {
    brand: BRAND,
    success: STATUS.success,
    warning: STATUS.warning,
    danger: STATUS.danger,
    information: STATUS.information,
};

/**
 * Sparkline Component
 * A word-sized line chart for a trend beside a number: no axes, no grid, no
 * legend, one 2px line in the brand chart color, and a marker on the latest
 * value. It shares the theme with LineChart, so it follows every color mode,
 * and a hover still reads each value. `label` names it for screen readers,
 * since the number beside it carries the meaning and the line only its shape.
 */
const Sparkline = ({
    data,
    categories,
    label,
    tone = 'brand',
    width = 120,
    height = 32,
    showLastPoint = true,
    valueSuffix = ''
}) => {
    const color = SPARKLINE_TONES[tone];
    // Every point keeps a marker so keyboard focus and hover can land on it, but only the
    // latest value draws one at rest: the rest are radius 0 until hovered.
    const points = data.map((y, i) => ({
        y,
        ...(showLastPoint && i === data.length - 1 && { marker: { radius: CHART_MARKER_RADIUS } })
    }));

    const options = {
        ...chartTheme,
        accessibility: {
            ...chartTheme.accessibility,
            description: label,
            ...(valueSuffix && {
                point: {
                    ...(chartTheme.accessibility?.point || {}),
                    valueSuffix,
                },
            }),
        },
        chart: {
            ...chartTheme.chart,
            type: 'line',
            width,
            height,
            spacing: [CHART_SPACING_MICRO, CHART_SPACING_MICRO, CHART_SPACING_MICRO, CHART_SPACING_MICRO],
            margin: [CHART_SPACING_MICRO, CHART_SPACING_MICRO, CHART_SPACING_MICRO, CHART_SPACING_MICRO]
        },
        title: {
            ...chartTheme.title,
            text: label,
            style: { ...chartTheme.title.style, display: 'none' },
        },
        xAxis: {
            visible: false,
            categories
        },
        yAxis: {
            visible: false,
            startOnTick: false,
            endOnTick: false
        },
        legend: { enabled: false },
        tooltip: {
            ...chartTheme.tooltip,
            outside: true,
            headerFormat: categories ? tooltipHeaderFormat() : '',
            pointFormat: valueSpan(`{point.y}${valueSuffix}`),
            ...(valueSuffix && { valueSuffix }),
        },
        plotOptions: {
            series: {
                animation: false,
            },
            line: {
                lineWidth: CHART_LINE_WIDTH_NUMBER,
                marker: {
                    enabled: true,
                    radius: 0,
                    states: { hover: { radius: CHART_MARKER_RADIUS, radiusPlus: 0 } },
                    symbol: 'circle',
                    lineWidth: CHART_LINE_WIDTH_NUMBER,
                    lineColor: 'var(--ds-border-inverse)'
                }
            }
        },
        series: [{
            name: label,
            color,
            data: points
        }]
    };

    return (
        <div style={{ width, height }}>
            <PlusChart options={options} />
        </div>
    );
};

Sparkline.propTypes = {
    /** The values, oldest first */
    data: PropTypes.arrayOf(PropTypes.number).isRequired,
    /** A label per value, shown in the tooltip (dates, session ranges) */
    categories: PropTypes.arrayOf(PropTypes.string),
    /** What the line shows, for screen readers and the tooltip */
    label: PropTypes.string.isRequired,
    /** The line's color: the brand, or a status when the trend means one */
    tone: PropTypes.oneOf(Object.keys(SPARKLINE_TONES)),
    /** Width in pixels */
    width: PropTypes.number,
    /** Height in pixels */
    height: PropTypes.number,
    /** When true, marks the latest value */
    showLastPoint: PropTypes.bool,
    /** Text after each value in the tooltip, e.g. "%" */
    valueSuffix: PropTypes.string
};

export default Sparkline;
