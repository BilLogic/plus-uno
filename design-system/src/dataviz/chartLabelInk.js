/**
 * The ink of a name printed on a mark: white or near-black
 * (`--ds-text-chart-light`, `--ds-text-chart-dark`), whichever reads better on the
 * color painted under it. This is the one place that decides, for every chart:
 * a chart turns its labels on and sets no color.
 *
 * It reads the finished drawing, not the options, because only the drawing says
 * what is under a name: a see-through mark shows the marks and the page beneath
 * it, and a name can run off its mark onto a link or the page. A name that
 * touches no mark (beside a slice, above a bar) keeps the theme's text token.
 */
import Highcharts from '@/dataviz/highchartsModules';
import { contrastRatio, resolveColor } from '@/dataviz/colorMode';
import { CHROME, LABEL_INKS } from '@/dataviz/palette';
import { composite, parseColor } from '@/lib/tokens.mjs';

/** Where along a name its ground is read, as shares of its length: a name can start on one color and end on another. */
const SPOTS = [0.05, 0.25, 0.5, 0.75, 0.95];

/** Text laid over marks, and what Highcharts draws to catch the pointer: neither is a mark. */
const NOT_A_MARK = '.highcharts-data-label, .highcharts-tracker-line, .highcharts-data-label-connector';

/** A computed color as channels. `color-mix()`, which Highcharts fades a token with, computes to `color(srgb …)`. */
const rgba = (color) => {
    const srgb = String(color).match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/);
    if (!srgb) return parseColor(color);
    const [r, g, b] = srgb.slice(1, 4).map((c) => Math.round(Number(c) * 255));
    return { r, g, b, a: srgb[4] === undefined ? 1 : Number(srgb[4]) };
};

const css = ({ r, g, b }) => `rgb(${r}, ${g}, ${b})`;

/**
 * Of the two inks, the one whose worst contrast along the name is higher.
 *
 * @param {Array<Array<{ fill: unknown, opacity?: number }>>} spots  the fills under each spot of the name, in paint order
 * @param {{ inks: { light: string, dark: string }, page: string }} colors  computed colors
 * @returns {'light' | 'dark' | null}  null where no fill is under the name
 */
export const labelInk = (spots, { inks, page }) => {
    let onMark = false;
    const grounds = spots.map((fills) => fills.reduce((ground, { fill, opacity = 1 }) => {
        const color = rgba(fill);
        if (!color || color.a * opacity === 0) return ground;
        onMark = true;
        return composite({ ...color, a: color.a * opacity }, ground);
    }, rgba(page)));
    if (!onMark) return null;
    const worst = (ink) => Math.min(...grounds.map((ground) => contrastRatio(ink, css(ground))));
    return worst(inks.light) > worst(inks.dark) ? 'light' : 'dark';
};

/** A faded point keeps the ink it has at rest: its name fades with it. */
const settled = (state) => (state === 'inactive' ? '' : state);

/** Every point that draws a mark or a name: a flow chart keeps its nodes apart from its links. */
export const pointsOf = (series) => [...(series.points ?? []), ...(series.nodes ?? [])];

/**
 * The marks of a chart in paint order, each with the fill it is settling on: a
 * point says it itself, because its shape may still be moving to it.
 */
const marksOf = (chart, resolve) => {
    const points = new Map();
    for (const series of chart.series) {
        for (const point of pointsOf(series)) if (point.graphic?.element) points.set(point.graphic.element, point);
    }
    return [...chart.seriesGroup.element.querySelectorAll('path, rect, circle')]
        .filter((shape) => shape.isPointInFill && !shape.closest(NOT_A_MARK))
        .flatMap((shape) => {
            const point = points.get(shape);
            const drawn = getComputedStyle(shape);
            const painted = point ? point.series.pointAttribs(point, settled(point.state)) : drawn;
            // A series turned off in the legend stays in the drawing, hidden.
            if (drawn.visibility === 'hidden' || typeof painted.fill !== 'string' || painted.fill === 'none') return [];
            const opacity = Number(painted.opacity ?? 1) * Number(painted['fill-opacity'] ?? painted.fillOpacity ?? drawn.fillOpacity ?? 1);
            const box = shape.getBoundingClientRect();
            const matrix = shape.getScreenCTM()?.inverse();
            return matrix && box.width ? [{ shape, box, matrix, fill: resolve(painted.fill), opacity }] : [];
        });
};

const covers = ({ shape, box, matrix }, x, y) =>
    x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
    && shape.isPointInFill(new DOMPoint(x, y).matrixTransform(matrix));

/**
 * The spots of a name on screen: its own letters, so a turned, curved or wrapped
 * name is read where it runs. An HTML name has no letters to ask, and lies flat.
 */
const spotsOf = ({ text: { element } }) => {
    const letters = element.getNumberOfChars?.() ?? 0;
    const matrix = letters > 0 && element.getScreenCTM();
    if (matrix) {
        return SPOTS.map((share) => {
            const { x, y, width, height } = element.getExtentOfChar(Math.round(share * (letters - 1)));
            const at = new DOMPoint(x + width / 2, y + height / 2).matrixTransform(matrix);
            return [at.x, at.y];
        });
    }
    const box = element.getBoundingClientRect();
    return box.width ? SPOTS.map((share) => [box.left + box.width * share, box.top + box.height / 2]) : [];
};

/**
 * Inks the names of a chart's points, all of them unless some are given.
 *
 * @param {Highcharts.Chart} chart
 * @param {Highcharts.Point[]} [points]
 */
export const inkLabels = (chart, points) => {
    if (!chart.seriesGroup || !chart.container) return;
    const names = (points ?? chart.series.filter((series) => series.visible).flatMap(pointsOf))
        .flatMap((point) => point.dataLabels ?? [])
        // A label in a box of its own reads on the box, not on a mark.
        .filter((label) => label?.text && (label.options?.backgroundColor ?? 'none') === 'none');
    if (!names.length) return;
    const seen = new Map();
    const resolve = (color) => {
        if (!seen.has(color)) seen.set(color, resolveColor(color, chart.container));
        return seen.get(color);
    };
    const marks = marksOf(chart, resolve);
    const colors = { inks: { light: resolve(LABEL_INKS.light), dark: resolve(LABEL_INKS.dark) }, page: resolve(CHROME.surface) };
    // Every name is read before any is inked, so the browser lays the page out once.
    names
        .map((label) => [label, labelInk(spotsOf(label).map(([x, y]) => marks.filter((mark) => covers(mark, x, y))), colors)])
        .forEach(([label, ink]) => label.css({ color: ink ? LABEL_INKS[ink] : label.options.style?.color ?? CHROME.text }));
};

/*
 * The moments a name or the fill under it settles: a draw, a layout that prints
 * its names after the draw (packed bubbles), the end of an entrance, and a
 * hovered or selected point.
 */
Highcharts.addEvent(Highcharts.Chart, 'render', function onRender() { inkLabels(this); });
Highcharts.addEvent(Highcharts.Series, 'afterDrawDataLabels', function onLabels() {
    if (this.layout && this.chart.hasRendered) inkLabels(this.chart, pointsOf(this));
});
Highcharts.addEvent(Highcharts.Series, 'afterAnimate', function onEntered() { inkLabels(this.chart, pointsOf(this)); });
Highcharts.addEvent(Highcharts.Point, 'afterSetState', function onState() {
    if (this.state !== 'inactive' && this.dataLabels?.length) inkLabels(this.series.chart, [this]);
});
