import React from 'react';
import PropTypes from 'prop-types';
import PlusChart from '@/dataviz/PlusChart';
import chartTheme from '@/dataviz/chartTheme';
import { CHROME } from '@/dataviz/palette';

/**
 * OrganizationChart Component
 * Shows hierarchical organizational structure.
 * Great for team structures, reporting lines, and hierarchies.
 *
 * Keyboard and screen reader: Up and Down walk the reporting lines, and each
 * is read with both of its names ("Math Lead to Priya S."), so every person is heard.
 */
const OrganizationChart = ({
    data = [],
    height = 500
}) => {
    const options = {
        ...chartTheme,
        chart: {
            ...chartTheme.chart,
            type: 'organization',
            height: height,
            inverted: true
        },
        title: { text: null },
        accessibility: {
            ...chartTheme.accessibility,
            // A reporting line carries no number, which Highcharts counts as an empty point and steps over.
            keyboardNavigation: { seriesNavigation: { skipNullPoints: false } },
        },
        plotOptions: {
            organization: {
                borderWidth: 0,
                linkOpacity: 1,
            },
        },
        series: [{
            name: 'Organization',
            keys: ['from', 'to'],
            data: data,
            levels: [{
                level: 0,
                color: chartTheme.colors[0]
            }, {
                level: 1,
                color: chartTheme.colors[1]
            }, {
                level: 2,
                color: chartTheme.colors[2]
            }],
            nodes: data.flatMap(d => [d[0], d[1]]).filter((v, i, a) => a.indexOf(v) === i).map(name => ({
                id: name,
                name: name
            })),
            colorByPoint: false,
            borderWidth: 0,
            linkOpacity: 1,
            link: { color: CHROME.link, opacity: 1 }
        }],
        tooltip: {
            ...chartTheme.tooltip,
            headerFormat: '',
            nodeFormat: '{point.name}',
            pointFormat: '{point.fromNode.name} → {point.toNode.name}'
        }
    };

    return (
        <div style={{ width: '100%', height: height }}>
            <PlusChart options={options} />
        </div>
    );
};

OrganizationChart.propTypes = {
    /** Array of [from, to] relationship pairs */
    data: PropTypes.arrayOf(PropTypes.array),
    /** Chart height */
    height: PropTypes.number
};

export default OrganizationChart;
