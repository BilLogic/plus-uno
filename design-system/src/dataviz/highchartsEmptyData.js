/**
 * Highcharts expects at least one point in three places, and throws when a
 * chart has none. Each is wrapped here, once, for every chart:
 *
 * - An arrow key starts from the first point of the first series, or the last
 *   of the last. When that series is empty it starts from the nearest one that
 *   isn't. With no points at all the key does nothing, and focus stays.
 * - A histogram with no data sets itself empty with a redraw, which starts the
 *   same update again without end. It sets itself empty with no redraw.
 * - A network graph with no nodes never makes its list of nodes, and the next
 *   update reads that list. It starts with an empty one.
 */
const pointsOf = (chart) => chart.series.flatMap((series) => series.points ?? []);

export function allowEmptyData(Highcharts) {
    const { Chart, seriesTypes, wrap } = Highcharts;

    // `true` tells Highcharts the key was handled; `false` would send focus out of the chart.
    wrap(Chart.prototype, 'highlightAdjacentPoint', function fromAPointThatExists(proceed, next) {
        const points = pointsOf(this);
        if (!points.length) return true;
        const startsEmpty = !this.series.at(next ? 0 : -1).points?.length;
        if (!this.highlightedPoint && startsEmpty) return points.at(next ? 0 : -1).highlight();
        return proceed.call(this, next);
    });

    wrap(Chart.prototype, 'highlightAdjacentPointVertical', function whenThereArePoints(proceed, down) {
        return pointsOf(this).length ? proceed.call(this, down) : true;
    });

    wrap(seriesTypes.histogram.prototype, 'setDerivedData', function withoutARedraw(proceed, ...args) {
        if (this.baseSeries?.getColumn('y').length) proceed.apply(this, args);
        else this.setData([], false);
    });

    wrap(seriesTypes.networkgraph.prototype, 'init', function withAListOfNodes(proceed, ...args) {
        proceed.apply(this, args);
        this.nodes ??= [];
    });
}
