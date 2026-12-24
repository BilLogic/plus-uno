import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import PlusChart from '@/dataviz/PlusChart';
import chartTheme, { CHART_SPACING_COMPACT } from '@/dataviz/chartTheme';
import { CHART_VALUE_CLASS, escapeHtml, valueSpan } from '@/dataviz/chartFormat';
import { HUES, divergingRamp, rampStops, sequentialRamp } from '@/dataviz/palette';
import { inkFor, resolveColor, textInks, useColorModeKey } from '@/dataviz/colorMode';

export const HEATMAP_CHART_SPACINGS = ['default', 'compact'];

/**
 * HeatmapChart Component
 * Displays data as a matrix of colored cells.
 * Color intensity represents magnitude: the strongest tone is the biggest value.
 *
 * The color axis is a sequential ramp of one hue by default, or a diverging
 * ramp around a neutral midpoint when `diverging` names two hues. A color axis
 * interpolates, so its stops are the tokens resolved in the current color
 * mode, and resolved again when the mode changes.
 */
const HeatmapChart = ({
    xCategories = [],
    yCategories = [],
    data = [],
    height = 400,
    /** The ramp's hue (see `HUES` in palette.js). */
    hue = 'blue',
    /** Two hues, [low, high], for a diverging ramp; overrides `hue`. */
    diverging = null,
    /** Lowest and highest values on the color axis; default to the data's own. */
    min,
    max,
    /** When false, hides the legend (including the color bar). */
    showLegend = true,
    /** When true, hides legend pagination/navigation (e.g. scroll arrows). */
    hideLegendNavigation = false,
    /** Chart spacing preset (`default` or `compact`). `compact` trims the chart inset. */
    spacing = 'default',
    /** When false, hides values in cells; value is represented by color/opacity only. */
    showDataLabels = true,
    /** Gap between cells (0–1). Larger = more room for breath. */
    pointPadding = 0
}) => {
    const mode = useColorModeKey();
    const isCompact = spacing === 'compact';
    const options = useMemo(() => {
        const ramp = diverging ? divergingRamp(...diverging) : sequentialRamp(hue);
        const inks = textInks();
        const defaultInset = chartTheme.chart.spacing[0];
        const verticalInset = isCompact ? CHART_SPACING_COMPACT : defaultInset;
        // Highcharts defaults a vertical colorAxis bar to a fixed length that overflows short plots;
        // subtract container insets, the x-axis category band, and end-label clearance.
        const xAxisMargin = xCategories.length > 0 ? defaultInset * 2 : 0;
        const symbolHeight = Math.max(
            defaultInset,
            height - verticalInset * 2 - xAxisMargin - defaultInset * 2
        );
        const safeXCategories = xCategories ? xCategories.map(escapeHtml) : xCategories;
        const safeYCategories = yCategories ? yCategories.map(escapeHtml) : yCategories;
        return {
        ...chartTheme,
        chart: {
            ...chartTheme.chart,
            type: 'heatmap',
            height: height,
            ...(isCompact && { spacing: [CHART_SPACING_COMPACT, CHART_SPACING_COMPACT, CHART_SPACING_COMPACT, CHART_SPACING_COMPACT] })
        },
        title: { text: null },
        xAxis: {
            ...chartTheme.xAxis,
            categories: safeXCategories
        },
        yAxis: {
            ...chartTheme.yAxis,
            categories: safeYCategories,
            title: null,
            reversed: true
        },
        colorAxis: {
            min,
            max,
            // The ramp spans the data, not the rounded ticks, so the biggest value takes the strongest tone.
            startOnTick: false,
            endOnTick: false,
            stops: rampStops(ramp, resolveColor)
        },
        plotOptions: {
            heatmap: {
                pointPadding: pointPadding
            }
        },
        legend: {
            ...chartTheme.legend,
            enabled: showLegend,
            align: 'right',
            layout: 'vertical',
            margin: 0,
            verticalAlign: 'middle',
            symbolHeight,
            navigation: { enabled: false }
        },
        tooltip: {
            ...chartTheme.tooltip,
            formatter: function () {
                const xLabel = this.series.xAxis.categories[this.point.x];
                const yLabel = this.series.yAxis.categories[this.point.y];
                return `${valueSpan(xLabel)}<br/>${yLabel}: ${valueSpan(this.point.value.toFixed(2))}`;
            }
        },
        series: [{
            name: 'Heatmap',
            borderWidth: 0,
            data: data,
            dataLabels: {
                enabled: showDataLabels,
                // A label sits on its cell, so it takes whichever text ink reads on that cell.
                formatter: function () {
                    const ink = inkFor(this.point.color, inks);
                    return `<span class="${CHART_VALUE_CLASS}" style="color: ${ink}">${this.point.value}</span>`;
                }
            }
        }]
    };
    }, [
        data,
        diverging,
        height,
        hue,
        isCompact,
        max,
        min,
        mode,
        pointPadding,
        showDataLabels,
        showLegend,
        xCategories,
        yCategories
    ]);

    return (
        <div style={{ width: '100%', height: height }}>
            <PlusChart options={options} />
        </div>
    );
};

HeatmapChart.propTypes = {
    /** Categories for X axis */
    xCategories: PropTypes.arrayOf(PropTypes.string),
    /** Categories for Y axis */
    yCategories: PropTypes.arrayOf(PropTypes.string),
    /** Array of [x, y, value] data points */
    data: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.number)),
    /** Chart height in pixels */
    height: PropTypes.number,
    /** The sequential ramp's hue */
    hue: PropTypes.oneOf(HUES),
    /** Two hues, [low, high], for a diverging ramp around a neutral midpoint */
    diverging: PropTypes.arrayOf(PropTypes.string),
    /** Lowest value on the color axis */
    min: PropTypes.number,
    /** Highest value on the color axis */
    max: PropTypes.number,
    /** When false, hides the legend (including the color bar) */
    showLegend: PropTypes.bool,
    /** When true, hides legend pagination/navigation */
    hideLegendNavigation: PropTypes.bool,
    /** Chart spacing preset (`default` or `compact`). `compact` trims the chart inset. */
    spacing: PropTypes.oneOf(HEATMAP_CHART_SPACINGS),
    /** When false, hides values in cells (color/opacity only) */
    showDataLabels: PropTypes.bool,
    /** Gap between cells (0–1) for visual breathing room */
    pointPadding: PropTypes.number
};

export default HeatmapChart;
