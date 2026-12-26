import React from 'react';
import PropTypes from 'prop-types';

import { Avatar, Card, ChangeTag, ProgressBar, Skeleton, StatusTag } from '@/components';

import { column, row, subtle } from '../../admin/sessions/panelPieces.jsx';
import { RUN_STATUS } from './accuracyModel.js';

/** The pieces the AI accuracy tabs share. */

/** A change in points. It takes a color only where the counts behind it are large enough to mean something. */
export const Change = ({ value, isSure = true, comparison }) => (
    <ChangeTag value={value} format="points" goodDirection={isSure ? 'up' : 'none'} comparison={comparison} />
);

Change.propTypes = {
    value: PropTypes.number,
    /** False when too few flags were decided to call the change good or bad. */
    isSure: PropTypes.bool,
    comparison: PropTypes.node,
};

const figure = { ...row, flexWrap: 'wrap', rowGap: 'var(--stack-sm)' };

/** One figure with its name over it and what it counts under it. */
export const Figure = ({ label, value, change, note }) => (
    <div style={column()}>
        <span className="body-sm" style={subtle}>{label}</span>
        <span style={figure}>
            <span className="metric-md">{value}</span>
            {change}
        </span>
        {note && <span className="body-sm" style={subtle}>{note}</span>}
    </div>
);

Figure.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.node.isRequired,
    change: PropTypes.node,
    note: PropTypes.node,
};

const TILES = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, var(--card-min-width-sm)), 1fr))', gap: 'var(--grid-gutter)' };

/** The figures over a table, one Card each, or their shapes while they load. */
export const Figures = ({ items, isLoading = false }) => (
    <div style={TILES} data-testid="figures">
        {items.map((item) => (
            <Card key={item.label}>
                {isLoading ? <Figure label={item.label} value={<Skeleton shape="text" width={64} />} note={<Skeleton shape="text" width={144} />} /> : <Figure {...item} />}
            </Card>
        ))}
    </div>
);

Figures.propTypes = {
    items: PropTypes.arrayOf(PropTypes.object).isRequired,
    isLoading: PropTypes.bool,
};

/** A measured share as a bar, then its words. The bar keeps one width so rows compare. */
export const Meter = ({ value, max = 100, label, words, children }) => (
    <span style={{ ...row, inlineSize: '100%' }}>
        <span style={{ flex: '0 1 var(--width-500)', minInlineSize: 'var(--inline-xl)' }} aria-hidden={words ? undefined : true}>
            <ProgressBar type="measurement" value={value} max={max} ariaLabel={label} getValueLabel={() => words} />
        </span>
        {children}
    </span>
);

Meter.propTypes = {
    value: PropTypes.number.isRequired,
    max: PropTypes.number,
    /** What the bar measures. */
    label: PropTypes.string.isRequired,
    /** The value in words, for a screen reader. */
    words: PropTypes.string.isRequired,
    children: PropTypes.node,
};

export const RunStatus = ({ status }) => <StatusTag appearance={RUN_STATUS[status].appearance}>{RUN_STATUS[status].label}</StatusTag>;

RunStatus.propTypes = { status: PropTypes.oneOf(Object.keys(RUN_STATUS)).isRequired };

/** What someone wrote, with who and where from. */
export const Quote = ({ from, text, source }) => (
    <Card>
        <div style={{ ...row, alignItems: 'flex-start' }}>
            <Avatar size={24} initials={from.split(' ').map((part) => part[0]).join('').slice(0, 2)} />
            <div style={column()}>
                <p className="body-default" style={{ margin: 0 }}>{`“${text}”`}</p>
                <span className="body-sm" style={subtle}>{source}</span>
            </div>
        </div>
    </Card>
);

Quote.propTypes = {
    from: PropTypes.string.isRequired,
    text: PropTypes.string.isRequired,
    /** Who wrote it and when or where. */
    source: PropTypes.string.isRequired,
};
