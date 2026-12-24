/**
 * Format helpers for Highcharts tooltips and data labels.
 *
 * Highcharts defaults to `<b>` and `font-weight: bold` (700) inside format
 * strings, and its SVG renderer copies a `<span>`'s `class` attribute onto the
 * `<tspan>` it creates even when `useHTML` is off. Wrapping emphasized values
 * in `<span class="plus-chart-value">…</span>` lets `chartTheme.css` style both
 * HTML tooltips and SVG data labels at medium (500) with tabular figures
 * (`tabular-nums`), while keeping tooltip text in `--ds-text` and confining
 * series colors to the leading swatch (`●`).
 */

/** CSS class styled as medium (500) with tabular figures in `chartTheme.css`. */
export const CHART_VALUE_CLASS = 'plus-chart-value';

/**
 * CSS class for an HTML legend label that runs its item's full width: its
 * first child at the start, its last (a count) at the end (`chartTheme.css`).
 */
export const CHART_LEGEND_ROW_CLASS = 'plus-chart-legend-row';

/** CSS class that gives the Tooltip component the chart tooltip's surface, for a chart drawn without Highcharts (`chartTheme.css`). */
export const CHART_TOOLTIP_CLASS = 'plus-chart-tooltip';

/** CSS class for a chart's note at the end of its tooltip (`chartTheme.css`). */
export const CHART_NOTE_CLASS = 'plus-chart-note';

const HTML_ENTITIES = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
};

const HTML_UNESCAPE = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&apos;': "'",
    '&#39;': "'",
};

/**
 * Escapes text for an HTML label, tooltip or format string, so a name that
 * carries markup prints as text.
 *
 * @param {string | number} text
 * @returns {string}
 */
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => HTML_ENTITIES[ch]);

/**
 * Unescapes HTML entities in text so screen readers read real words and characters
 * rather than raw entity tokens like `&amp;` or `&apos;`.
 *
 * @param {string | number} text
 * @returns {string}
 */
export const unescapeHtml = (text) =>
    text == null ? '' : String(text).replace(/&(?:amp|lt|gt|quot|apos|#39);/g, (entity) => HTML_UNESCAPE[entity] ?? entity);

/**
 * Wraps a Highcharts template expression (or literal value) in the medium,
 * tabular value span. Works in both SVG `<text>` (`useHTML: false`) and HTML
 * (`useHTML: true`) labels and tooltips.
 *
 * @param {string | number} [expr='{point.y}']
 * @returns {string}
 */
export const valueSpan = (expr = '{point.y}') =>
    `<span class="${CHART_VALUE_CLASS}">${expr}</span>`;

/**
 * A colored dot swatch (`●`) for a tooltip row. Only the swatch wears the
 * series or point color; the text beside it stays in `--ds-text`.
 *
 * @param {string} [colorExpr='{point.color}']
 * @returns {string}
 */
export const seriesSwatch = (colorExpr = '{point.color}') =>
    `<span style="color:${colorExpr}">●</span>`;

/**
 * Default Highcharts `tooltip.headerFormat` with the category or key set in
 * the medium tabular value span.
 *
 * @param {string} [keyExpr='{point.key}']
 * @returns {string}
 */
export const tooltipHeaderFormat = (keyExpr = '{point.key}') =>
    `${valueSpan(keyExpr)}<br/>`;

/**
 * Highcharts `tooltip.pointFormat` with an optional series-colored swatch,
 * `--ds-text` label, and medium tabular value span.
 *
 * @param {object} [options]
 * @param {string} [options.label='{series.name}']
 * @param {string} [options.value='{point.y}']
 * @param {boolean} [options.swatch=true]
 * @param {string} [options.colorExpr='{point.color}']
 * @returns {string}
 */
export const tooltipPointFormat = ({
    label = '{series.name}',
    value = '{point.y}',
    swatch = true,
    colorExpr = '{point.color}',
} = {}) => {
    const prefix = swatch ? `${seriesSwatch(colorExpr)} ` : '';
    return `${prefix}${label}: ${valueSpan(value)}<br/>`;
};

/**
 * Highcharts `dataLabels.format` with the numeric expression wrapped in the
 * medium tabular value span and an optional leading label.
 *
 * @param {string} [value='{point.y}']
 * @param {string} [label]
 * @returns {string}
 */
export const dataLabelFormat = (value = '{point.y}', label) =>
    label ? `${label}: ${valueSpan(value)}` : valueSpan(value);

/**
 * Highcharts `tooltip.footerFormat` for words about the whole chart that its
 * card does not print, such as what the ends of a scale mean.
 *
 * @param {string} note
 * @returns {string}
 */
export const tooltipNoteFormat = (note) => `<span class="${CHART_NOTE_CLASS}">${escapeHtml(note)}</span>`;

const formatDate = (timestamp, chart) => {
    if (typeof timestamp !== 'number' || Number.isNaN(timestamp)) return String(timestamp);
    if (chart?.time?.dateFormat) {
        return chart.time.dateFormat('%b %e, %Y', timestamp).replace(/\s+/g, ' ').trim();
    }
    const d = new Date(timestamp);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
};

const getUnits = (point) => {
    const series = point?.series;
    const chart = series?.chart;
    const prefix =
        series?.tooltipOptions?.valuePrefix ??
        chart?.options?.tooltip?.valuePrefix ??
        series?.options?.accessibility?.point?.valuePrefix ??
        chart?.options?.accessibility?.point?.valuePrefix ??
        '';
    const suffix =
        series?.tooltipOptions?.valueSuffix ??
        chart?.options?.tooltip?.valueSuffix ??
        series?.options?.accessibility?.point?.valueSuffix ??
        chart?.options?.accessibility?.point?.valueSuffix ??
        '';
    return { prefix, suffix };
};

const formatVal = (val, point) => {
    if (val === undefined || val === null) return '';
    const { prefix, suffix } = getUnits(point);
    const num = typeof val === 'number' ? val.toLocaleString('en-US') : String(val);
    return `${prefix}${num}${suffix}`;
};

const getPointName = (point) => {
    let name = '';
    const xAxis = point.series?.xAxis;
    if (point.name && !String(point.name).startsWith('highcharts-')) {
        name = String(point.name);
    } else if (xAxis?.categories && xAxis.categories[point.x] !== undefined) {
        name = String(xAxis.categories[point.x]);
    } else if (typeof point.category === 'string') {
        name = point.category;
    } else if (typeof point.x === 'number') {
        if (xAxis?.isDatetimeAxis || xAxis?.options?.type === 'datetime' || point.x > 1e11) {
            name = formatDate(point.x, point.series?.chart);
        } else if (xAxis?.options?.visible !== false && xAxis?.visible !== false) {
            name = String(point.x);
        }
    }
    return unescapeHtml(name);
};

/**
 * Screen-reader description for an individual data point across all charts.
 * Reads each point in plain words with units and formatted dates, avoiding
 * raw internal IDs or millisecond timestamps.
 *
 * @param {object} point Highcharts Point instance
 * @returns {string} Plain-text description
 */
export const pointDescription = (point) => {
    if (!point) return '';
    if (point.custom?.description) {
        const label = getPointName(point);
        const desc = unescapeHtml(point.custom.description);
        return label ? `${label}, ${desc}` : desc;
    }
    if (point.options?.accessibility?.description) {
        const label = getPointName(point);
        const desc = unescapeHtml(point.options.accessibility.description);
        return label ? `${label}, ${desc}` : desc;
    }

    // Flow and relationship links (Sankey, DependencyWheel, ArcDiagram, NetworkGraph)
    const from = unescapeHtml(point.fromNode?.name ?? point.from);
    const to = unescapeHtml(point.toNode?.name ?? point.to);
    if (from !== undefined && to !== undefined && from !== '' && to !== '') {
        const weight = point.weight ?? point.value ?? point.y;
        if (weight !== undefined && weight !== null) {
            return `${from} to ${to}, ${formatVal(weight, point)}`;
        }
        return `${from} to ${to}`;
    }

    // Histogram
    if (point.series?.type === 'histogram') {
        const x1 = typeof point.x === 'number' ? point.x.toLocaleString('en-US') : point.x;
        const x2 = typeof point.x2 === 'number' ? point.x2.toLocaleString('en-US') : point.x2;
        const count = formatVal(point.y, point);
        const name = point.name && !String(point.name).startsWith('highcharts-') ? unescapeHtml(point.name) : '';
        const range = `${x1} to ${x2}, ${count}`;
        return name ? `${name}, ${range}` : range;
    }

    // Temporal ranges (XRange)
    if (point.series?.type === 'xrange' || (point.series?.xAxis?.isDatetimeAxis && point.x !== undefined && point.x2 !== undefined)) {
        const start = formatDate(point.x, point.series?.chart);
        const end = formatDate(point.x2, point.series?.chart);
        const name = unescapeHtml(point.name || point.series?.yAxis?.categories?.[point.y] || '');
        return name ? `${name}, ${start} to ${end}` : `${start} to ${end}`;
    }

    // Box plot
    if (point.median !== undefined) {
        const label = getPointName(point);
        const low = formatVal(point.low, point);
        const q1 = formatVal(point.q1, point);
        const med = formatVal(point.median, point);
        const q3 = formatVal(point.q3, point);
        const high = formatVal(point.high, point);
        return `${label ? `${label}, ` : ''}low ${low}, Q1 ${q1}, median ${med}, Q3 ${q3}, high ${high}`;
    }

    // Range series (ColumnRange, AreaRange, Dumbbell)
    if (point.low !== undefined && point.high !== undefined) {
        const label = getPointName(point);
        const low = formatVal(point.low, point);
        const high = formatVal(point.high, point);
        return label ? `${label}, ${low} to ${high}` : `${low} to ${high}`;
    }

    // Bullet chart
    if (point.target !== undefined) {
        const label = getPointName(point);
        const y = formatVal(point.y, point);
        const target = formatVal(point.target, point);
        return `${label ? `${label}, ` : ''}${y}, target ${target}`;
    }

    // Heatmap
    if (point.series?.type === 'heatmap') {
        const xCat = unescapeHtml(point.series?.xAxis?.categories?.[point.x] ?? point.x);
        const yCat = unescapeHtml(point.series?.yAxis?.categories?.[point.y] ?? point.y);
        return `${xCat}, ${yCat}, ${formatVal(point.value, point)}`;
    }

    // Bubble chart
    if (point.z !== undefined) {
        const label = getPointName(point);
        const y = formatVal(point.y, point);
        return `${label ? `${label}, ` : ''}${y}, size ${point.z}`;
    }

    // Timeline
    if (point.series?.type === 'timeline') {
        const title = unescapeHtml(point.label || point.name || '');
        const desc = unescapeHtml(point.description || '');
        return desc ? `${title}, ${desc}` : title;
    }

    // Value-only series (Treemap, Sunburst, PackedBubble, Venn, WordCloud)
    if ((point.value ?? point.weight) !== undefined && point.y === undefined) {
        const label = getPointName(point);
        return label ? `${label}, ${formatVal(point.value ?? point.weight, point)}` : formatVal(point.value ?? point.weight, point);
    }

    // Standard Cartesian / Pie / Line / Bar / Column / Sparkline
    const label = getPointName(point);
    const val = formatVal(point.y ?? (point.value ?? point.weight), point);
    const seriesName =
        point.series?.chart?.series?.length > 1 && point.series?.name ? unescapeHtml(point.series.name) : '';
    const parts = [label, val, seriesName].filter(Boolean);
    return parts.join(', ');
};
