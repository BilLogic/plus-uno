import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import Highcharts from '@/dataviz/highchartsModules';
import PlusChart from '@/dataviz/PlusChart';
import chartTheme, { CHART_BAR_RADIUS } from '@/dataviz/chartTheme';
import { escapeHtml, tooltipPointFormat } from '@/dataviz/chartFormat';
import { CHROME, seriesColor, sortCategories } from '@/dataviz/palette';

/**
 * The two Highcharts axes for a bar or column chart. Categories always sit on `xAxis` and values on
 * `yAxis`, whichever way the bars point; `horizontal` only decides which switches and limits apply.
 */
export const buildBarAxes = ({
    horizontal, categories, yAxisLabel, yAxisMax, xAxisMax, yAxisTickPositions, hideXAxisLabels, hideYAxisLabels,
    showValueAxis = true, endLabels
}) => {
    const valueMax = horizontal ? xAxisMax : yAxisMax;
    const hideCategoryLabels = horizontal ? hideYAxisLabels : hideXAxisLabels;
    const hideValueLabels = horizontal ? hideXAxisLabels : hideYAxisLabels;
    // Without a value axis there is no baseline, and horizontal rows read as a list:
    // category labels flush to the start, end labels flush to the end.
    const asList = horizontal && !showValueAxis;
    const categoryAxis = (side) => ({
        ...chartTheme.xAxis,
        ...(!showValueAxis && { lineWidth: 0 }),
        labels: {
            ...chartTheme.xAxis.labels,
            enabled: !hideCategoryLabels,
            ...(asList && {
                align: side,
                reserveSpace: true,
                // A list row prints its whole label and the bar takes what is left. Highcharts
                // otherwise cuts a label to its first guess of the margin, a third of the chart,
                // and keeps the cut once the margin is measured from the cut label.
                style: {
                    ...chartTheme.xAxis.labels.style,
                    whiteSpace: 'nowrap',
                    // The category names its row in body text; the end labels stay subtle.
                    ...(side === 'left' && { color: CHROME.text }),
                },
            })
        }
    });
    const safeCategories = categories ? categories.map(escapeHtml) : categories;
    const safeEndLabels = endLabels ? endLabels.map(escapeHtml) : endLabels;
    return {
        // End labels are a second category axis across from the first, one label per bar's row.
        // It repeats the rows, so the chart summary skips it.
        xAxis: horizontal && endLabels
            ? [
                { ...categoryAxis('left'), categories: safeCategories },
                {
                    ...categoryAxis('right'),
                    categories: safeEndLabels,
                    linkedTo: 0,
                    opposite: true,
                    accessibility: { enabled: false },
                }
            ]
            : { ...categoryAxis('left'), categories: safeCategories },
        yAxis: {
            ...chartTheme.yAxis,
            ...(horizontal && { min: 0 }),
            title: { ...chartTheme.yAxis.title, text: horizontal ? undefined : yAxisLabel },
            ...(valueMax !== undefined && { max: valueMax }),
            ...(yAxisTickPositions && { tickPositions: yAxisTickPositions }),
            labels: { ...chartTheme.yAxis.labels, enabled: !hideValueLabels },
            // Hidden, the value axis still sets the scale and names each value for screen readers.
            ...(!showValueAxis && { visible: false })
        }
    };
};

/**
 * BarChart Component
 * Basic Column or Bar chart for categorical comparison.
 * Supports compact/spark mode (showLegend, yAxisMax, xAxisMax, hideXAxisLabels).
 */
const BarChart = ({
    categories,
    series,
    horizontal = false,
    sort = true,
    yAxisLabel,
    height = 300,
    showLegend = true,
    yAxisMax,
    xAxisMax,
    hideXAxisLabels = false,
    hideYAxisLabels = false,
    chartSpacing,
    yAxisTickPositions,
    columnPointPadding = 0.2,
    fillOpacity,
    showValueAxis = true,
    endLabels,
    pointWidth,
    pointDescriptions,
}) => {
    const { categories: orderedCategories, series: orderedSeries } = useMemo(
        () => (sort ? sortCategories({ categories, series, value: (d) => d }) : { categories, series }),
        [categories, series, sort],
    );

    const seriesWithTheme = useMemo(() => orderedSeries.map((s, i, all) => ({
        ...s,
        color: s.color || seriesColor(i, all.length),
        // A point's own words for its value, read by screen readers and shown in the tooltip in
        // place of the plotted number: the tooltip gets them escaped.
        ...(pointDescriptions && {
            data: s.data.map((d, j) => ({
                ...(typeof d === 'object' && d !== null ? d : { y: d }),
                custom: { description: pointDescriptions[j], descriptionHtml: escapeHtml(pointDescriptions[j] ?? '') },
            })),
            accessibility: { point: { valueDescriptionFormat: '{xDescription}{separator}{point.custom.description}.' } },
            tooltip: { pointFormat: tooltipPointFormat({ value: '{point.custom.descriptionHtml}' }) },
        }),
    })), [orderedSeries, pointDescriptions]);

    // Highcharts keeps categories on `xAxis` for both types; `bar` only turns the chart on its side.
    // The label switches name the axis as drawn: `hideXAxisLabels` is the one along the bottom.
    const { xAxis: xAxisConfig, yAxis: yAxisConfig } = useMemo(() => buildBarAxes({
        horizontal,
        categories: orderedCategories,
        yAxisLabel,
        yAxisMax,
        xAxisMax,
        yAxisTickPositions,
        hideXAxisLabels,
        hideYAxisLabels,
        showValueAxis,
        endLabels,
    }), [horizontal, orderedCategories, yAxisLabel, yAxisMax, xAxisMax, yAxisTickPositions, hideXAxisLabels, hideYAxisLabels, showValueAxis, endLabels]);

    const options = useMemo(() => ({
        ...chartTheme,
        chart: {
            ...chartTheme.chart,
            type: horizontal ? 'bar' : 'column',
            height: height,
            ...(chartSpacing !== undefined && { spacing: chartSpacing })
        },
        title: { text: null },
        // The end labels' axis repeats the rows: the summary names the category axis alone.
        ...(horizontal && endLabels && {
            lang: { accessibility: { axis: { xAxisDescriptionPlural: Highcharts.getOptions().lang.accessibility.axis.xAxisDescriptionSingular } } },
        }),
        xAxis: xAxisConfig,
        // With each value in words, the plotted scale is not the data: the summary skips it.
        yAxis: pointDescriptions ? { ...yAxisConfig, accessibility: { enabled: false } } : yAxisConfig,
        plotOptions: {
            column: {
                pointPadding: columnPointPadding,
                ...(pointWidth !== undefined && { pointWidth }),
                borderWidth: 0,
                borderRadius: CHART_BAR_RADIUS,
                ...(fillOpacity !== undefined && { fillOpacity })
            },
            bar: {
                pointPadding: 0.1,
                ...(pointWidth !== undefined && { pointWidth }),
                borderWidth: 0,
                borderRadius: CHART_BAR_RADIUS,
                ...(fillOpacity !== undefined && { fillOpacity })
            }
        },
        legend: { enabled: showLegend },
        tooltip: {
            ...chartTheme.tooltip,
            shared: true
        },
        series: seriesWithTheme
    }), [
        horizontal,
        height,
        chartSpacing,
        xAxisConfig,
        yAxisConfig,
        columnPointPadding,
        fillOpacity,
        pointWidth,
        showLegend,
        seriesWithTheme,
        endLabels,
        pointDescriptions,
    ]);

    return (
        <div style={{ width: '100%', height: height }}>
            <PlusChart options={options} />
        </div>
    );
};

BarChart.propTypes = {
    categories: PropTypes.arrayOf(PropTypes.string).isRequired,
    series: PropTypes.arrayOf(PropTypes.shape({
        name: PropTypes.string.isRequired,
        data: PropTypes.array.isRequired
    })).isRequired,
    horizontal: PropTypes.bool,
    /** Sort categories from most to least by default; pass false for ordinal or temporal axes. */
    sort: PropTypes.bool,
    yAxisLabel: PropTypes.string,
    height: PropTypes.number,
    showLegend: PropTypes.bool,
    yAxisMax: PropTypes.number,
    xAxisMax: PropTypes.number,
    hideXAxisLabels: PropTypes.bool,
    hideYAxisLabels: PropTypes.bool,
    chartSpacing: PropTypes.arrayOf(PropTypes.number),
    yAxisTickPositions: PropTypes.arrayOf(PropTypes.number),
    columnPointPadding: PropTypes.number,
    fillOpacity: PropTypes.number,
    /** Draw the value axis: its labels, grid lines and baseline. False keeps the scale and the bars' screen-reader values. */
    showValueAxis: PropTypes.bool,
    /** Horizontal only: text at the end of each bar's row, across from its category, one per category in display order. */
    endLabels: PropTypes.arrayOf(PropTypes.string),
    /** Each bar's thickness in pixels, from a chart size role such as `CHART_TRACK_THICKNESS`; unset, bars size to their rows. */
    pointWidth: PropTypes.number,
    /** Each bar's value in words, one per category in display order, such as "1 of 3 sessions": screen readers read it and the tooltip shows it in place of the plotted number. */
    pointDescriptions: PropTypes.arrayOf(PropTypes.string),
};

export default BarChart;
