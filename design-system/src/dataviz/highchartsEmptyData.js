/**
 * Highcharts expects at least one point in three places, and throws when a
 * chart has none. Each is wrapped here, once, for every chart:
 *
 * - An arrow key looks for a first point to go to. With none, it does nothing.
 * - A histogram with no data sets itself empty with a redraw, which starts the
 *   same update again without end. It sets itself empty with no redraw.
 * - A network graph with no nodes never makes its list of nodes, and the next
 *   update reads that list. It starts with an empty one.
 */
const hasPoints = (chart) => chart.series.some((series) => series.points?.length > 0);

export function allowEmptyData(Highcharts) {
    const { Chart, seriesTypes, wrap } = Highcharts;

    ['highlightAdjacentPoint', 'highlightAdjacentPointVertical'].forEach((method) => {
        wrap(Chart.prototype, method, function whenThereArePoints(proceed, ...args) {
            return hasPoints(this) ? proceed.apply(this, args) : false;
        });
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
