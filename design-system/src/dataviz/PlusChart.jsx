import React, { forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react';
import PropTypes from 'prop-types';
import HighchartsReact from 'highcharts-react-official';
import Highcharts from '@/dataviz/highchartsModules';
import { inkLabels, pointsOf } from '@/dataviz/chartLabelInk';
import chartTheme, { CHART_ANIMATION_DURATION_MS, lyingValueAxis } from '@/dataviz/chartTheme';
import { ChartMotionContext, chartEntrance, chartStateTransition, fadeChartElement } from '@/dataviz/chartMotion';
import { useColorModeKey } from '@/dataviz/colorMode';
import { hoveredColor } from '@/dataviz/palette';
import { escapeHtml, unescapeHtml } from '@/dataviz/chartFormat';
import { useMotionReduced } from '@/lib/motionPreference';

const UPDATE_ARGS = [true, true, false];

/** A category is text, apart from the `<br>` a caller puts between its lines. */
export const escapeCategory = (category) => String(category)
    .split(/<br\s*\/?>/i)
    .map((line) => escapeHtml(unescapeHtml(line)))
    .join('<br>');

function escapeAxisCategories(axis) {
    if (!axis) return axis;
    if (Array.isArray(axis)) {
        return axis.map(escapeAxisCategories);
    }
    if (Array.isArray(axis.categories)) {
        return {
            ...axis,
            categories: axis.categories.map((c) => (typeof c === 'string' ? escapeCategory(c) : c)),
        };
    }
    return axis;
}

/** Series types Highcharts colors per point or by value, never by series. */
const VALUE_COLORED_TYPES = new Set(['heatmap', 'tilemap', 'treemap', 'sunburst', 'solidgauge', 'gauge']);

const withHoverState = (states, hoverColor) => ({
    ...states,
    hover: {
        ...states?.hover,
        color: states?.hover?.color ?? hoverColor,
        brightness: 0,
    },
});

const resolvePointStates = (pt, idx, { paletteColors, hasUpColor, upColor, downColor, isColorByPoint } = {}) => {
    if (hasUpColor) {
        const isSum = pt && typeof pt === 'object' && !Array.isArray(pt) && (pt.isSum || pt.isIntermediateSum);
        const ptY = typeof pt === 'number' ? pt : (pt && typeof pt === 'object' && !Array.isArray(pt) ? pt.y : undefined);
        const explicitColor = pt && typeof pt === 'object' && !Array.isArray(pt) ? pt.color : undefined;
        const assignedColor = explicitColor ?? (isSum ? downColor : (ptY !== undefined ? (ptY < 0 ? downColor : upColor) : undefined));
        const ptHover = hoveredColor(assignedColor);
        if (!ptHover) return pt;
        if (typeof pt === 'number') return { y: pt, states: withHoverState(undefined, ptHover) };
        if (pt && typeof pt === 'object' && !Array.isArray(pt)) return { ...pt, states: withHoverState(pt.states, ptHover) };
        return pt;
    }

    if (isColorByPoint) {
        const explicitColor = pt && typeof pt === 'object' && !Array.isArray(pt) ? pt.color : undefined;
        const assignedColor =
            explicitColor ??
            (typeof pt?.colorIndex === 'number' && paletteColors?.length > 0
                ? paletteColors[pt.colorIndex % paletteColors.length]
                : (paletteColors?.length > 0 ? paletteColors[idx % paletteColors.length] : undefined));
        const ptHover = hoveredColor(assignedColor);
        if (!ptHover) return pt;
        if (typeof pt === 'number') return { y: pt, states: withHoverState(undefined, ptHover) };
        if (pt && typeof pt === 'object' && !Array.isArray(pt)) return { ...pt, states: withHoverState(pt.states, ptHover) };
        return pt;
    }

    if (!pt || typeof pt !== 'object' || Array.isArray(pt)) return pt;
    const assignedColor =
        pt.color ??
        (typeof pt.colorIndex === 'number' && paletteColors?.length > 0
            ? paletteColors[pt.colorIndex % paletteColors.length]
            : undefined);
    const ptHover = hoveredColor(assignedColor);
    if (!ptHover) return pt;
    return {
        ...pt,
        states: withHoverState(pt.states, ptHover),
    };
};

/**
 * Turns the entrance off on a drawn chart. Highcharts reads
 * `chart.animation` for every later redraw (a resize, a legend toggle,
 * `setData`), so leaving the entrance there replays it. The series options
 * are set in place rather than through `chart.update({ plotOptions })`, which
 * rebuilds every series and would cut the running entrance short.
 */
function freezeEntrance(chart) {
    if (chart.options?.chart) chart.options.chart.animation = false;
    if (chart.userOptions?.chart) chart.userOptions.chart.animation = false;
    if (chart.renderer) chart.renderer.globalAnimation = false;
    if (chart.options?.plotOptions?.series) {
        chart.options.plotOptions.series = {
            ...chart.options.plotOptions.series,
            animation: false,
        };
    }
    chart.series.forEach((series) => {
        series.options.animation = false;
    });
}

/**
 * Keeps keyboard focus in a chart whose focused point is removed: Highcharts
 * drops the element, and the browser would leave focus on the page's body.
 * After each redraw, focus that was on a point and is now on nothing goes to the
 * point nearest its old place in the same series, then in another series, and to
 * the chart itself when no point is left.
 *
 * @returns {() => void} stops watching
 */
function keepPointFocus(chart) {
    const root = chart.renderTo;
    let held = null;
    let frame = 0;
    // The points a reader can be on, in order.
    const reachable = (series) => (series?.visible
        ? (series.points ?? []).filter((point) => point.graphic && point.visible !== false && point.isInside !== false)
        : []);
    const onFocusIn = ({ target }) => {
        // Highcharts names the point it is on just after it focuses it.
        queueMicrotask(() => {
            const point = target.point ?? chart.highlightedPoint;
            held = point?.series && target === point.graphic?.element
                ? { element: target, series: point.series.index, index: reachable(point.series).indexOf(point) }
                : null;
        });
    };
    // Focus that leaves an element still on the page left on purpose.
    const onFocusOut = ({ target }) => {
        queueMicrotask(() => {
            if (held?.element === target && target.isConnected) held = null;
        });
    };
    const recover = () => {
        const active = document.activeElement;
        if (!held || !chart.series || (held.element.isConnected && active === held.element)) return;
        if (held.element.isConnected || (active && active !== document.body && !root.contains(active))) return;
        const { series, index } = held;
        held = null;
        const from = [chart.series[series], ...chart.series].find((each) => reachable(each).length);
        const points = reachable(from);
        points[Math.min(Math.max(index, 0), points.length - 1)]?.highlight?.();
        // No point left, or one Highcharts keeps out of reach: the chart itself takes focus.
        if (!root.contains(document.activeElement)) {
            if (!chart.container.hasAttribute('tabindex')) chart.container.setAttribute('tabindex', '-1');
            chart.container.focus();
        }
    };
    root.addEventListener('focusin', onFocusIn);
    root.addEventListener('focusout', onFocusOut);
    // A frame later, the removed element is gone and Highcharts has settled.
    const stop = Highcharts.addEvent(chart, 'render', () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(recover);
    });
    return () => {
        cancelAnimationFrame(frame);
        root.removeEventListener('focusin', onFocusIn);
        root.removeEventListener('focusout', onFocusOut);
        stop();
    };
}

/** Lays the theme's flat value axis under a chart's own axis options, one axis or a list of them. */
const withLyingAxis = (axis) => {
    if (Array.isArray(axis)) return axis.map(withLyingAxis);
    return axis && { ...lyingValueAxis, ...axis, labels: { ...lyingValueAxis.labels, ...axis.labels } };
};

/**
 * Lays a drawn chart out again with its text measured afresh. Highcharts keeps
 * every size it measured, and wraps a text only when its words or width change,
 * so both are cleared before the redraw. The scales and the marks stay as they are.
 */
function remeasureText(chart) {
    chart.renderer.cache = {};
    chart.renderer.cacheKeys = [];
    // Dropped, the ticks are drawn afresh; `axis.update` would also reset the range a series gave its axis.
    chart.axes.forEach((axis) => {
        Object.values(axis.ticks).forEach((tick) => tick.destroy());
        axis.ticks = {};
        axis.isDirty = true;
    });
    chart.series.forEach((series) => {
        pointsOf(series).flatMap((point) => point.dataLabels ?? []).forEach((label) => {
            if (label?.text) Object.assign(label.text, { textStr: undefined, textCache: undefined });
        });
        series.isDirty = true;
    });
    chart.isDirtyLegend = true;
    chart.isDirtyBox = true;
    chart.redraw(false);
}

/**
 * Single Highcharts wrapper seam for every PLUS chart.
 *
 * - **States:** merges the shared hover, inactive (`--ds-opacity-chart-inactive`) and
 *   select (`--ds-background-selected` + `--chart-grid-width`
 *   `--ds-border-selected`) states, and resolves each series or point's
 *   `-hovered` token from its assigned color (including palette index
 *   `colors[i]`).
 * - **First render:** merges the spring entrance (`spatial.default`) into
 *   `chart.animation` and `plotOptions.series.animation`, and
 *   `appearance.fast` into
 *   `plotOptions.series.states.{hover,inactive,select}.animation`. Under
 *   reduced motion, `series.animation` is `false` (marks draw at their final
 *   value) and the chart container fades opacity `0 -> 1` on the
 *   `appearance.fast` reduced spring.
 * - **Every later render:** sets entrance animations to `false` and passes
 *   `updateArgs={[true, true, false]}` so data updates and resizes never
 *   replay.
 * - **Chart-type overrides:** a `plotOptions.<type>.animation` object (such
 *   as the gauge's) is replaced by the same entrance, so every chart type
 *   enters on the motion model.
 * - **After the first draw:** turns `chart.animation` and the series
 *   animation off on the chart instance, so a container resize, a legend
 *   toggle or `setData` never replays the entrance.
 * - **Sideways bars:** lays the theme's flat value axis under the chart's own,
 *   so its numbers are few and evenly spaced.
 * - **Names on marks:** inks each one for the fill under it (`chartLabelInk.js`),
 *   and again when the color mode changes.
 * - **A late font:** measures the text again and lays the chart out again
 *   when a face of its own font arrives after it was drawn.
 * - **Opt-out:** preserves an explicit `animation: false` (such as Sparkline,
 *   or Donut when `animate` is false).
 * - **A focused point that goes away:** focus moves to the nearest point left,
 *   or to the chart when none are (`keepPointFocus`).
 *
 * Expressive entrances come from the surrounding `ChartMotionArea expressive`.
 */
const PlusChart = forwardRef(function PlusChart(
    { options, containerProps, callback, ...rest },
    ref,
) {
    const reduced = useMotionReduced();
    const area = useContext(ChartMotionContext);
    const slotKeyRef = useRef({});
    const enteredRef = useRef(false);
    const hcRef = useRef(null);

    useImperativeHandle(ref, () => hcRef.current);

    const isExpressive = Boolean(area?.expressive);
    const defer = area ? area.claim(slotKeyRef.current) : 0;
    const areaResolved = area ? area.resolved : true;
    const entered = enteredRef.current;

    const optedOut = useMemo(() => {
        if (!options) return true;
        const chartType = options.chart?.type;
        const seriesPlot = options.plotOptions?.series ?? {};
        const typePlot = chartType ? options.plotOptions?.[chartType] : undefined;
        return (
            options.chart?.animation === false ||
            seriesPlot.animation === false ||
            typePlot?.animation === false ||
            (Array.isArray(options.series) &&
                options.series.length > 0 &&
                options.series.every((s) => s && typeof s === 'object' && s.animation === false))
        );
    }, [options]);

    // The reduced-motion fade runs once, on the first resolved render; a later
    // re-render never cuts it short. Its cleanup runs only on unmount.
    const fadeRef = useRef(null);
    useLayoutEffect(() => {
        if (fadeRef.current || enteredRef.current || !reduced || optedOut || !areaResolved) return;
        const containerEl = hcRef.current?.container?.current ?? hcRef.current?.chart?.container;
        if (containerEl) fadeRef.current = fadeChartElement(containerEl, { defer });
    }, [areaResolved, defer, optedOut, reduced]);
    useEffect(() => () => fadeRef.current?.(), []);

    useEffect(() => {
        if (areaResolved) {
            enteredRef.current = true;
        }
    }, [areaResolved]);

    // Frees the slot on unmount only; the area's registry object changes
    // when its count or expressive prop does, and that is not an unmount.
    const areaRef = useRef(area);
    areaRef.current = area;
    useEffect(() => {
        const slotKey = slotKeyRef.current;
        return () => areaRef.current?.release(slotKey);
    }, []);

    const handleChart = useCallback(
        (chart) => {
            freezeEntrance(chart);
            // The chart and its listeners go together when it is destroyed.
            const stopKeepingFocus = keepPointFocus(chart);
            Highcharts.addEvent(chart, 'destroy', stopKeepingFocus);
            callback?.(chart);
        },
        [callback],
    );

    // The fonts of a page swap in when they arrive, and a chart drawn before then
    // has its text measured in the fallback.
    useLayoutEffect(() => {
        const fonts = document.fonts;
        if (!fonts?.addEventListener) return undefined;
        const onFonts = ({ fontfaces = [] }) => {
            const chart = hcRef.current?.chart;
            if (!chart?.container) return;
            const used = getComputedStyle(chart.container).fontFamily || chart.options.chart.style?.fontFamily || '';
            if (fontfaces.some(({ family }) => used.split(',').some((name) => name.trim().replace(/["']/g, '') === family.replace(/["']/g, '')))) remeasureText(chart);
        };
        fonts.addEventListener('loadingdone', onFonts);
        return () => fonts.removeEventListener('loadingdone', onFonts);
    }, []);

    const mergedOptions = useMemo(() => {
        if (!options) return options;

        const chartType = options.chart?.type;
        const seriesPlot = options.plotOptions?.series ?? {};
        const typePlot = chartType ? options.plotOptions?.[chartType] : undefined;

        const stateAnim = chartStateTransition();
        const baseSeriesPlot = chartTheme.plotOptions.series;
        const baseStates = baseSeriesPlot.states;

        let chartEntranceAnim = false;
        let seriesEntranceAnim = false;
        if (!entered && !optedOut) {
            const baseEntrance = chartEntrance({
                reduced,
                expressive: isExpressive,
                defer,
            });
            const rawSeriesAnim = seriesPlot.animation;
            const hasCustomSeriesAnim =
                rawSeriesAnim &&
                typeof rawSeriesAnim === 'object' &&
                rawSeriesAnim !== baseSeriesPlot.animation;

            const resolvedEntrance = hasCustomSeriesAnim
                ? {
                      ...rawSeriesAnim,
                      ...baseEntrance,
                      duration:
                          !reduced &&
                          typeof rawSeriesAnim.duration === 'number' &&
                          rawSeriesAnim.duration !== CHART_ANIMATION_DURATION_MS
                              ? rawSeriesAnim.duration
                              : baseEntrance.duration,
                      defer:
                          typeof rawSeriesAnim.defer === 'number' && rawSeriesAnim.defer > 0
                              ? rawSeriesAnim.defer
                              : baseEntrance.defer,
                  }
                : baseEntrance;

            // On the first draw, Highcharts sets each color-axis cell's fill twice,
            // the second time through `chart.animation`. A `defer` there is a timer
            // nothing cancels: it paints the first color back over a newer one (a
            // mode switch, new data) that arrived while the chart waited its turn.
            // The entrance itself waits on the series animation, which keeps it.
            chartEntranceAnim = options.colorAxis === undefined ? resolvedEntrance : { ...resolvedEntrance, defer: 0 };
            // Under reduced motion, marks draw immediately at their final geometry
            // (`series.animation: false`) while the chart container fades opacity 0 -> 1.
            seriesEntranceAnim = reduced ? false : resolvedEntrance;
        }

        // Charts that set their own `plotOptions` replace the theme's whole
        // object, so the theme's series and type defaults (data-label type,
        // states) are laid under the chart's options here.
        const nextPlotOptions = {
            ...chartTheme.plotOptions,
            ...options.plotOptions,
            ...(chartType && typePlot?.animation !== undefined
                ? {
                      [chartType]: {
                          ...typePlot,
                          animation: seriesEntranceAnim,
                      },
                  }
                : {}),
            series: {
                ...baseSeriesPlot,
                ...seriesPlot,
                animation: seriesEntranceAnim,
                states: {
                    ...baseStates,
                    ...seriesPlot.states,
                    hover: {
                        ...baseStates.hover,
                        ...seriesPlot.states?.hover,
                        animation: stateAnim,
                    },
                    inactive: {
                        ...baseStates.inactive,
                        ...seriesPlot.states?.inactive,
                        animation: stateAnim,
                    },
                    select: {
                        ...baseStates.select,
                        ...seriesPlot.states?.select,
                        animation: stateAnim,
                    },
                },
            },
        };

        const paletteColors =
            Array.isArray(options.colors) && options.colors.length > 0
                ? options.colors
                : chartTheme.colors;

        // Highcharts hands palette slots only to series without their own
        // color, so count those to find each series' assigned hue. A series
        // colored by value (color axis) or by point takes no series hover
        // color: it would paint every cell or slice one hue.
        let paletteSlot = 0;
        const nextSeries = Array.isArray(options.series)
            ? options.series.map((s) => {
                  if (!s || typeof s !== 'object') return s;
                  const needsAnimReset = (entered || reduced) && s.animation !== undefined;
                  const type = s.type ?? chartType;
                  const typePlot = type ? options.plotOptions?.[type] : undefined;
                  const ownColor = s.color ?? typePlot?.color;
                  const paletteColor =
                      ownColor === undefined && paletteColors.length > 0
                          ? paletteColors[paletteSlot++ % paletteColors.length]
                          : undefined;
                  const hasLevels = Boolean(s.levels || typePlot?.levels);
                  const hasUpColor = Boolean(s.upColor || typePlot?.upColor);
                  const upColor = s.upColor ?? typePlot?.upColor;
                  const downColor = ownColor;
                  const isColorByPoint =
                      (s.colorByPoint ?? typePlot?.colorByPoint ?? seriesPlot.colorByPoint) === true;
                  const byValueOrPoint =
                      options.colorAxis !== undefined ||
                      VALUE_COLORED_TYPES.has(type) ||
                      isColorByPoint ||
                      hasLevels ||
                      hasUpColor;
                  const hoverColor = byValueOrPoint ? null : hoveredColor(ownColor ?? paletteColor);
                  const nextLevels = Array.isArray(s.levels)
                      ? s.levels.map((lvl) => {
                            if (!lvl || typeof lvl !== 'object') return lvl;
                            const lvlHover = hoveredColor(lvl.color);
                            return lvlHover ? { ...lvl, states: withHoverState(lvl.states, lvlHover) } : lvl;
                        })
                      : s.levels;
                  const nextNodes = Array.isArray(s.nodes)
                      ? s.nodes.map((node) => {
                            if (!node || typeof node !== 'object') return node;
                            const nodeHover = hoveredColor(node.color);
                            return nodeHover ? { ...node, states: withHoverState(node.states, nodeHover) } : node;
                        })
                      : s.nodes;
                  const nextData = Array.isArray(s.data)
                      ? s.data.map((pt, idx) =>
                            resolvePointStates(pt, idx, {
                                paletteColors,
                                hasUpColor,
                                upColor,
                                downColor,
                                isColorByPoint,
                            }),
                        )
                      : s.data;
                  const dataChanged =
                      Array.isArray(s.data) && nextData.some((pt, idx) => pt !== s.data[idx]);
                  const levelsChanged =
                      Array.isArray(s.levels) && nextLevels.some((lvl, idx) => lvl !== s.levels[idx]);
                  const nodesChanged =
                      Array.isArray(s.nodes) && nextNodes.some((node, idx) => node !== s.nodes[idx]);

                  if (!needsAnimReset && !hoverColor && !dataChanged && !levelsChanged && !nodesChanged) {
                      return s;
                  }
                  return {
                      ...s,
                      ...(needsAnimReset ? { animation: false } : {}),
                      ...(dataChanged ? { data: nextData } : {}),
                      ...(levelsChanged ? { levels: nextLevels } : {}),
                      ...(nodesChanged ? { nodes: nextNodes } : {}),
                      ...(hoverColor ? { states: withHoverState(s.states, hoverColor) } : {}),
                  };
              })
            : options.series;

        const liesFlat = chartType === 'bar' || options.chart?.inverted === true;
        const yAxis = liesFlat && options.yAxis ? withLyingAxis(options.yAxis) : options.yAxis;

        return {
            ...options,
            ...(options.xAxis !== undefined ? { xAxis: escapeAxisCategories(options.xAxis) } : {}),
            ...(yAxis !== undefined ? { yAxis: escapeAxisCategories(yAxis) } : {}),
            chart: {
                ...options.chart,
                animation: chartEntranceAnim,
            },
            plotOptions: nextPlotOptions,
            ...(nextSeries !== undefined ? { series: nextSeries } : {}),
        };
    }, [defer, entered, isExpressive, optedOut, options, reduced]);

    // HighchartsReact applies an options change in its own layout effect,
    // which runs before this one. If that change still carried the entrance
    // (the area resolving its final count before paint), turn the entrance
    // off on the instance again so a later resize can't replay it.
    useLayoutEffect(() => {
        const chart = hcRef.current?.chart;
        if (typeof chart?.update === 'function' && mergedOptions?.chart?.animation) freezeEntrance(chart);
    }, [mergedOptions]);

    // The fills follow a mode change by themselves; the inks picked against them do not.
    const mode = useColorModeKey();
    useEffect(() => {
        const chart = hcRef.current?.chart;
        if (chart?.container) inkLabels(chart);
    }, [mode]);

    const mergedContainerProps = useMemo(() => {
        if (!reduced || entered || optedOut) return containerProps;
        return {
            ...containerProps,
            style: {
                opacity: 0,
                ...containerProps?.style,
            },
        };
    }, [containerProps, entered, optedOut, reduced]);

    return (
        <HighchartsReact
            ref={hcRef}
            highcharts={Highcharts}
            options={mergedOptions}
            updateArgs={UPDATE_ARGS}
            containerProps={mergedContainerProps}
            callback={handleChart}
            {...rest}
        />
    );
});

PlusChart.propTypes = {
    options: PropTypes.object.isRequired,
    containerProps: PropTypes.object,
    /** Called with the Highcharts chart once its first draw completes. */
    callback: PropTypes.func,
};

export default PlusChart;
