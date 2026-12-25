import React from 'react';
import PropTypes from 'prop-types';
import PlusChart from '@/dataviz/PlusChart';
import chartTheme, { CHART_LINK_OPACITY, CHART_SPACING_COMPACT } from '@/dataviz/chartTheme';
import { dataLabelFormat } from '@/dataviz/chartFormat';

/**
 * DependencyWheel Component
 * Circular diagram showing dependencies between items.
 */
const DependencyWheel = ({
    data = [],
    height = 500
}) => {
    const options = {
        ...chartTheme,
        chart: {
            ...chartTheme.chart,
            type: 'dependencywheel',
            height: height,
            events: {
                render() {
                    const series = this.series?.[0];
                    if (!series?.nodes) return;
                    const dist = series.options.dataLabels?.distance || 0;
                    for (const node of series.nodes) {
                        const isUpper = node.angle < 0 || node.angle > Math.PI;
                        const text = node.dataLabel?.element?.querySelector('text') || node.dataLabel?.element;
                        if (text) {
                            text.setAttribute('dy', isUpper ? -5 : 5);
                        }
                        if (node.dataLabelPath && node.shapeArgs) {
                            const { r = 0, start = 0, end = 0 } = node.shapeArgs;
                            // jsdom has no text measuring, so fall back to a typical label length there.
                            const textLen = text?.getComputedTextLength?.() || 60;
                            const pathR = r + dist;
                            const minAngle = (textLen + 30) / pathR;
                            const currentSpan = Math.abs(end - start);
                            if (currentSpan < minAngle) {
                                const mid = (start + end) / 2;
                                const newStart = mid - minAngle / 2;
                                const newEnd = mid + minAngle / 2;
                                node.dataLabelPath.attr({
                                    start: isUpper ? newStart : newEnd,
                                    end: isUpper ? newEnd : newStart,
                                });
                            }
                        }
                    }
                }
            }
        },
        title: { text: null },
        plotOptions: {
            dependencywheel: {
                linkOpacity: CHART_LINK_OPACITY,
            },
        },
        series: [{
            type: 'dependencywheel',
            keys: ['from', 'to', 'weight'],
            colorByPoint: true,
            data: data,
            size: '90%',
            dataLabels: {
                textPath: {
                    enabled: true,
                    attributes: { dy: 5 }
                },
                distance: CHART_SPACING_COMPACT
            }
        }],
        tooltip: {
            ...chartTheme.tooltip,
            headerFormat: '',
            nodeFormat: dataLabelFormat('{point.sum}', '{point.name}'),
            pointFormat: dataLabelFormat('{point.weight}', '{point.fromNode.name} → {point.toNode.name}')
        }
    };

    return (
        <div style={{ width: '100%', height: height }}>
            <PlusChart options={options} />
        </div>
    );
};

DependencyWheel.propTypes = {
    /** Array of [from, to, weight] */
    data: PropTypes.arrayOf(PropTypes.array),
    /** Chart height */
    height: PropTypes.number
};

export default DependencyWheel;
