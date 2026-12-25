import React from 'react';
import PropTypes from 'prop-types';
import PlusChart from '@/dataviz/PlusChart';
import chartTheme, { CHART_LINK_OPACITY } from '@/dataviz/chartTheme';
import { dataLabelFormat } from '@/dataviz/chartFormat';

/**
 * ArcDiagram Component
 * Shows nodes and links along a single axis.
 * Great for visualizing connections and flows between linear entities.
 */
const ArcDiagram = ({
    data = [],
    height = 400
}) => {
    const options = {
        ...chartTheme,
        chart: {
            ...chartTheme.chart,
            type: 'arcdiagram',
            height: height
        },
        title: { text: null },
        plotOptions: {
            arcdiagram: {
                linkOpacity: CHART_LINK_OPACITY,
            },
        },
        tooltip: {
            ...chartTheme.tooltip,
            headerFormat: '',
            nodeFormat: dataLabelFormat('{point.sum}', '{point.name}'),
            pointFormat: dataLabelFormat('{point.weight}', '{point.fromNode.name} → {point.toNode.name}')
        },
        series: [{
            keys: ['from', 'to', 'weight'],
            data: data,
            centeredLinks: true,
            colorByPoint: true,
            // Node names only. A link has no name of its own, so its default label is an internal id
            // that lands on top of the nodes; the weight is in the tooltip.
            dataLabels: {
                enabled: true,
                nodeFormat: '{point.name}',
                format: '',
                linkTextPath: { enabled: false }
            }
        }]
    };

    return (
        <div style={{ width: '100%', height: height }}>
            <PlusChart options={options} />
        </div>
    );
};

ArcDiagram.propTypes = {
    /** Array of [from, to, weight] arrays */
    data: PropTypes.arrayOf(PropTypes.array),
    /** Chart height */
    height: PropTypes.number
};

export default ArcDiagram;
