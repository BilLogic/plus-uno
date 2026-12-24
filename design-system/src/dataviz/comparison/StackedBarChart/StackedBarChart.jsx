import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import PlusChart from '@/dataviz/PlusChart';
import chartTheme, {
    CHART_GRID_WIDTH_NUMBER,
    CHART_LINE_WIDTH_NUMBER,
    CHART_BAR_RADIUS,
    CHART_LEGEND_SWATCH_SIZE as LEGEND_SWATCH,
    CHART_LEGEND_SWATCH_GAP as LEGEND_SWATCH_GAP,
    CHART_LIST_LINE_HEIGHT,
    CHART_LEGEND_LINE_GAP,
    CHART_LIST_GAP,
} from '@/dataviz/chartTheme';
import { CHART_LEGEND_ROW_CLASS, CHART_VALUE_CLASS, escapeHtml, tooltipNoteFormat } from '@/dataviz/chartFormat';
import { BRAND, CATEGORICAL, CHROME, sortCategories } from '@/dataviz/palette';
import { inkFor, resolveColor, textInks, useColorModeKey } from '@/dataviz/colorMode';

/**
 * StackedBarChart Component
 * Displays a stacked bar chart using Highcharts.
 */
const StackedBarChart = ({
    data = [],
    dates = [],
    yLabels,
    height = 207,
    yAxisMax,
    sort = false,
    horizontal = false,
    showAxes = true,
    showLegend = false,
    note,
}) => {
    // Labels sit on their segment, so their ink is resolved per mode: re-render when it changes.
    useColorModeKey();
    const inks = textInks();

    const { categories: orderedDates, series: [{ data: orderedData }] } = useMemo(
        () =>
            sort
                ? sortCategories({
                    categories: dates,
                    series: [{ data }],
                    value: (bar) =>
                        (bar?.segments || []).reduce((sum, seg) => sum + parseFloat(seg.height), 0),
                })
                : { categories: dates, series: [{ data }] },
        [dates, data, sort],
    );

    const maxSegments = Math.max(0, ...orderedData.map(d => d.segments.length));
    const series = [];

    for (let i = 0; i < maxSegments; i++) {
        const defaultColor = maxSegments === 1 ? BRAND : CATEGORICAL[i % CATEGORICAL.length];
        const seriesData = orderedData.map(bar => {
            const segment = bar.segments[i];
            if (!segment) return 0;

            return {
                y: parseFloat(segment.height),
                color: segment.color || defaultColor,
                customValue: segment.value,
                textColor: segment.textColor,
                // The hairline between touching segments sits on each point, not the series, so a
                // legend swatch (drawn from the series) carries no outline.
                borderWidth: CHART_LINE_WIDTH_NUMBER,
                borderColor: CHROME.separator,
            };
        });

        const first = orderedData.find((bar) => bar.segments[i])?.segments[i];
        series.push({
            // The first bar's segment names the series and gives its legend swatch its color.
            name: first?.name ?? `Segment ${i + 1}`,
            color: first?.color || defaultColor,
            data: seriesData,
            stack: 'total'
        });
    }

    // Calculate max value from all segments if not provided
    let calculatedMax = yAxisMax;
    if (!calculatedMax) {
        const barTotals = orderedData.map(bar => {
            return bar.segments.reduce((sum, seg) => sum + parseFloat(seg.height), 0);
        });
        const maxValue = Math.max(...barTotals, 0);
        // With no axis ticks to round to, the scale ends at the longest bar, so it spans the chart.
        calculatedMax = showAxes ? Math.max(Math.ceil(maxValue / 10) * 10, 10) : maxValue;
    }

    const tickCount = 6;
    const tickStep = calculatedMax / (tickCount - 1);
    const tickPositions = Array.from({ length: tickCount }, (_, i) => 
        Math.round(i * tickStep)
    );

    const type = horizontal ? 'bar' : 'column';
    // With the legend on, the chart grows to hold it: `height` stays the bars' area (the legend's
    // share is a bottom margin) and the legend floats under the bars. Each segment adds a line of
    // a body line and one gap: a small legend line, its text with a gap above and below, fits in
    // that, so the legend never clips and needs no hand-tuned height.
    const legendTop = CHART_LIST_GAP - CHART_LEGEND_LINE_GAP;
    const legendHeight = showLegend
        ? legendTop + maxSegments * (CHART_LIST_LINE_HEIGHT + CHART_LEGEND_LINE_GAP)
        : 0;
    const chartHeight = height + legendHeight;
    const options = {
        ...chartTheme,
        chart: {
            ...chartTheme.chart,
            type,
            height: chartHeight,
            // With no axes there is nothing to make room for: the bars span the container.
            ...(!showAxes && { spacing: [0, 0, 0, 0] }),
            ...(showLegend && { marginBottom: legendHeight })
        },
        title: { text: null },
        xAxis: {
            ...chartTheme.xAxis,
            categories: orderedDates,
            tickWidth: 0,
            // Hidden axes still name each point for screen readers by its date.
            ...(!showAxes && { visible: false })
        },
        yAxis: {
            ...chartTheme.yAxis,
            min: 0,
            max: calculatedMax,
            reversedStacks: false,
            lineWidth: CHART_GRID_WIDTH_NUMBER,
            tickPositions: tickPositions,
            title: { ...chartTheme.yAxis.title, text: null },
            gridLineDashStyle: 'Dot',
            ...(!showAxes && { visible: false })
        },
        plotOptions: {
            [type]: {
                stacking: 'normal',
                // With no axes, each bar fills its row.
                ...(!showAxes && { pointPadding: 0, groupPadding: 0 }),
                dataLabels: {
                    // With the legend on, it carries the counts: the segments print none.
                    enabled: !showLegend,
                    formatter: function () {
                        if (this.point.y < 1) return null;
                        const ink = this.point.textColor || inkFor(resolveColor(this.point.color), inks);
                        return `<span class="${CHART_VALUE_CLASS}" style="color: ${ink}">${this.point.customValue}</span>`;
                    },
                },
                // A line-width inverse-border gap separates adjacent stacked segments so touching
                // fills stay distinct; it is set on each point, and the series draws none.
                borderWidth: 0,
                // With no axes there is no baseline to sit on: the bar rounds at both ends.
                borderRadius: showAxes ? CHART_BAR_RADIUS : { ...CHART_BAR_RADIUS, where: 'all', scope: 'stack' },
            }
        },
        tooltip: {
            ...chartTheme.tooltip,
            enabled: true,
            ...(note && { footerFormat: tooltipNoteFormat(note) })
        },
        ...(note && { accessibility: { ...chartTheme.accessibility, description: note } }),
        legend: {
            ...chartTheme.legend,
            enabled: showLegend,
            // One segment per line under the bars, in stacking order: its name at the start and its
            // total at the chart's end edge. A full-width box keeps the lines at the start without taking
            // a side of the plot; each HTML label runs the chart's width less its swatch, read from the
            // chart on every legend render, so it follows a resize.
            layout: 'vertical',
            align: 'center',
            verticalAlign: 'top',
            // Under the bars, whatever the legend's own measure: the first line's gap tops this up
            // to the list gap.
            floating: true,
            y: height + legendTop,
            width: '100%',
            padding: 0,
            itemMarginTop: CHART_LEGEND_LINE_GAP,
            itemMarginBottom: CHART_LEGEND_LINE_GAP,
            // Static: a click hides nothing, no pointer cursor, and assistive tech gets no show/hide
            // buttons. The points still name each segment and its count.
            events: { itemClick: () => false },
            itemStyle: { ...chartTheme.legend.itemStyle, cursor: 'default' },
            accessibility: { enabled: false },
            useHTML: true,
            symbolWidth: LEGEND_SWATCH,
            symbolHeight: LEGEND_SWATCH,
            symbolPadding: LEGEND_SWATCH_GAP,
            symbolRadius: CHART_BAR_RADIUS.radius,
            labelFormatter: function () {
                // The count is the segments' values, not their heights, which may be shares.
                const total = this.options.data.reduce((sum, point) => sum + (parseFloat(point?.customValue) || 0), 0);
                const [, spacingRight, , spacingLeft] = this.chart.options.chart.spacing;
                const width = this.chart.chartWidth - spacingLeft - spacingRight - LEGEND_SWATCH - LEGEND_SWATCH_GAP;
                return `<span class="${CHART_LEGEND_ROW_CLASS}" style="inline-size: ${width}px"><span>${escapeHtml(this.name)}</span><span>${total}</span></span>`;
            }
        },
        credits: { enabled: false },
        series: series
    };

    return (
        <div style={{ width: '100%', height: chartHeight }}>
            <PlusChart options={options} />
        </div>
    );
};

StackedBarChart.propTypes = {
    data: PropTypes.arrayOf(PropTypes.shape({
        segments: PropTypes.arrayOf(PropTypes.shape({
            /** Names the segment's series in the legend, tooltip and screen-reader labels; unnamed, it is "Segment 1", "Segment 2" by position. */
            name: PropTypes.string,
            value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
            color: PropTypes.string,
            height: PropTypes.string.isRequired, // '25%'
            textColor: PropTypes.string
        })).isRequired
    })).isRequired,
    dates: PropTypes.arrayOf(PropTypes.string).isRequired,
    yLabels: PropTypes.arrayOf(PropTypes.string), // ignored in favor of axis logic mostly
    height: PropTypes.number,
    yAxisMax: PropTypes.number, // Optional override for y-axis max (auto-calculated if not provided)
    /** Sort columns from most to least by total height; false by default because dates is a temporal axis. */
    sort: PropTypes.bool,
    /** Lay the bars on their side, the category at the start of each bar. */
    horizontal: PropTypes.bool,
    /** Draw the axes, their labels, ticks and grid lines; false also drops the chart's inset so a bar spans its card. */
    showAxes: PropTypes.bool,
    /** Name each segment with its count in a static legend, one line each; the segments then print no labels, and the chart grows by the legend, so `height` is the bars' area. */
    showLegend: PropTypes.bool,
    /** Words about the whole chart that its card does not print, such as "1 is Rough, 5 is Great.": they close every tooltip, and the screen-reader summary reads them. */
    note: PropTypes.string,
};

export default StackedBarChart;
