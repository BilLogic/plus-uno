import React, { useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Heading } from '@/components';
import { useDocsIndex, pagesUnder, groupBy } from './docsIndex.js';
import { PickerGrid, PickerStatus, PickerTile } from './PickerGrid.jsx';
import { CHART_SPECIMENS } from './chartSpecimens.jsx';
import { useNear } from './useNear.js';

/**
 * The charts a screen or component of the product draws. chartsPicker.test.js
 * reads the sources and fails when this list is wrong.
 */
export const IN_PRODUCT = ['Bar chart', 'Bullet chart', 'Dot rows', 'Line chart', 'Stacked bar chart'];

/** The question each sidebar group answers, and where to start. */
const QUESTIONS = {
    Comparison: 'Which is bigger? Start with a bar chart, or a bullet chart against a target.',
    Correlation: 'Do two measures move together? Start with a scatter chart.',
    Distribution: 'How is it spread? Start with a histogram, or a heatmap across two categories.',
    'Flow & relationships': 'Where does it go, or what connects? A Sankey diagram, a funnel or a network graph.',
    'Part-to-whole': 'What share of the whole? A donut chart for a few parts, a treemap for many.',
    Temporal: 'How does it change over time? Start with a line chart, or a sparkline inside a table row.',
};

/** How much larger than its tile a chart is drawn before it is scaled down, so axes leave the plot its room. */
const STAGE = 1.75;
/** Pictures made of text, which stay at their own size. */
const ACTUAL_SIZE = new Set(['Dot rows', 'Sparkline']);
/** A radar chart under 500px wide shrinks its web to half. */
const WIDE_STAGE = { 'Radar chart': 2.4 };
/** Charts whose stage labels would be cut short at this size. */
const NO_LABELS = new Set(['Funnel chart', 'Pyramid chart']);

/** A chart drawn once its tile nears the viewport. */
const ChartPicture = ({ draw, scale, noLabels }) => {
    const ref = useRef(null);
    const near = useNear(ref);
    const [height, setHeight] = useState(0);

    useLayoutEffect(() => {
        const node = ref.current;
        if (!node || typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(() => setHeight(node.clientHeight));
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    return (
        <div ref={ref} className={`plus-picker__chart${noLabels ? ' plus-picker__chart--no-labels' : ''}`}>
            {near && height ? (
                <div
                    key={height}
                    className="plus-picker__chart-stage"
                    style={scale > 1 ? { inlineSize: `${scale * 100}%`, transform: `scale(${1 / scale})` } : undefined}
                >
                    {draw(Math.round(height * scale))}
                </div>
            ) : null}
        </div>
    );
};

ChartPicture.propTypes = { draw: PropTypes.func.isRequired, scale: PropTypes.number.isRequired, noLabels: PropTypes.bool };

/** Every chart page, by group, the ones the product draws first and marked. */
export const ChartsPicker = () => {
    const { entries, failed } = useDocsIndex();
    if (!entries) return <PickerStatus failed={failed} />;
    const pages = pagesUnder(entries, 'Data visualizations').filter((page) => page.path.length > 1);
    const inProduct = (page) => IN_PRODUCT.includes(page.path[1]);

    return groupBy(pages, (page) => page.path[0]).map(([group, inGroup]) => (
        <div key={group}>
            <Heading as="h3" size="sm">{group}</Heading>
            {QUESTIONS[group] ? <p>{QUESTIONS[group]}</p> : null}
            <PickerGrid>
                {[...inGroup.filter(inProduct), ...inGroup.filter((page) => !inProduct(page))].map((page) => {
                    const name = page.path[1];
                    const draw = CHART_SPECIMENS[name];
                    return (
                        <PickerTile
                            key={page.id}
                            id={page.id}
                            name={name}
                            tag={inProduct(page) ? 'In the product' : undefined}
                            picture={draw ? <ChartPicture draw={draw} scale={ACTUAL_SIZE.has(name) ? 1 : WIDE_STAGE[name] ?? STAGE} noLabels={NO_LABELS.has(name)} /> : null}
                        />
                    );
                })}
            </PickerGrid>
        </div>
    ));
};

export default ChartsPicker;
