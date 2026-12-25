import React from 'react';
import PropTypes from 'prop-types';
import PlusChart from '@/dataviz/PlusChart';
import chartTheme, { CHART_LINK_OPACITY } from '@/dataviz/chartTheme';
import { dataLabelFormat } from '@/dataviz/chartFormat';

const SANKEY_NODE_WIDTH = 20;
const SANKEY_LABEL_OFFSET = 8;

const buildNodes = (data) => {
    if (!data?.length) return undefined;
    const incomingMap = new Map();
    const allIds = new Set();
    for (const [from, to] of data) {
        if (!from || !to) continue;
        allIds.add(from);
        allIds.add(to);
        if (!incomingMap.has(to)) incomingMap.set(to, []);
        incomingMap.get(to).push(from);
    }
    const cols = new Map();
    const getColumn = (id, visited = new Set()) => {
        if (cols.has(id)) return cols.get(id);
        if (visited.has(id)) return 0;
        visited.add(id);
        const incoming = incomingMap.get(id) || [];
        if (incoming.length === 0) {
            cols.set(id, 0);
            return 0;
        }
        const col = Math.max(...incoming.map((f) => getColumn(f, visited))) + 1;
        cols.set(id, col);
        return col;
    };
    for (const id of allIds) getColumn(id);
    const maxCol = Math.max(...cols.values(), 0);

    return Array.from(allIds).map((id) => {
        const isLastCol = cols.get(id) === maxCol;
        const xOffset = isLastCol
            ? -(SANKEY_NODE_WIDTH + SANKEY_LABEL_OFFSET)
            : SANKEY_NODE_WIDTH + SANKEY_LABEL_OFFSET;
        return {
            id,
            dataLabels: {
                align: isLastCol ? 'right' : 'left',
                x: xOffset,
                padding: 0,
            },
        };
    });
};

/**
 * SankeyDiagram Component
 * Displays flow and relationships between entities.
 * Width of links represents flow volume.
 */
const SankeyDiagram = ({
    data = [],
    height = 400
}) => {
    const options = {
        ...chartTheme,
        chart: {
            ...chartTheme.chart,
            type: 'sankey',
            height: height
        },
        title: { text: null },
        plotOptions: {
            sankey: {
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
            type: 'sankey',
            keys: ['from', 'to', 'weight'],
            colorByPoint: true,
            data: data,
            nodes: buildNodes(data)
        }]
    };

    return (
        <div style={{ width: '100%', height: height }}>
            <PlusChart options={options} />
        </div>
    );
};

SankeyDiagram.propTypes = {
    /** Array of flow data [from, to, weight] */
    data: PropTypes.arrayOf(PropTypes.array),
    /** Chart height in pixels */
    height: PropTypes.number
};

export default SankeyDiagram;
