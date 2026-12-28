// Stands in for dataviz/highchartsModules in a build without charts: only what chart files call
// outside the drawn chart. Nothing here comes from Highcharts.
const noop = () => {};
const Highcharts = {
    addEvent: () => noop,
    wrap: noop,
    Chart: {},
    Series: {},
    Point: {},
    seriesTypes: {},
    numberFormat: (value) => String(value),
    getOptions: () => ({ lang: { accessibility: { axis: {} } } }),
};
export default Highcharts;
