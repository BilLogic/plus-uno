import React from 'react';
import PropTypes from 'prop-types';

import { AiIcon, BarChart, Button, Card, Heading, StatusTag } from '@/components';
import { CHART_TRACK_THICKNESS } from '@/dataviz';

import { dateLabel, dateOf } from '../../toolkit/sessions/slotDates.js';
import { column, Person, row, subtle } from '../sessions/panelPieces.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Common actions', 'Generative AI', 'Indicators'];

const ROW_HEIGHT = 28;
const day = (iso) => dateLabel(dateOf(iso));

/** A list drawn without bullets, one gap apart. */
export const LIST = { ...column('var(--stack-md)'), margin: 0, padding: 0, listStyle: 'none' };

/** The evidence behind a point: one bar for each week or school, its count at the end of the row. */
export const PointChart = ({ chart: { label, rows } }) => (
    <figure role="group" aria-label={label} style={{ ...column(), margin: 0, maxInlineSize: 'var(--container-sm)' }}>
        <figcaption className="body-sm" style={subtle}>{label}</figcaption>
        <BarChart
            horizontal
            sort={false}
            showLegend={false}
            showValueAxis={false}
            height={rows.length * ROW_HEIGHT}
            pointWidth={CHART_TRACK_THICKNESS}
            categories={rows.map(([name]) => name)}
            series={[{ name: 'Flags', data: rows.map(([, value]) => value) }]}
            endLabels={rows.map(([, value]) => String(value))}
        />
    </figure>
);

PointChart.propTypes = { chart: PropTypes.shape({ label: PropTypes.string.isRequired, rows: PropTypes.array.isRequired }).isRequired };

/** Who a point is from. */
export const PointSource = ({ source }) => (
    <span className="body-sm" style={{ ...row, ...subtle, gap: 'var(--inline-sm)' }}>
        {source === 'AI' && <AiIcon size={12} />}
        {source === 'AI' ? 'Suggested by AI' : 'Added by you'}
    </span>
);

PointSource.propTypes = { source: PropTypes.string.isRequired };

/** One talking point with its evidence. A suggestion is added or dismissed; one on the agenda is edited or removed. */
export const PointCard = ({ point, isSuggested = false, headingLevel = 3, onAdd, onDismiss, onEdit, onRemove }) => (
    <Card surface={isSuggested ? 'sunken' : 'default'} data-point={point.id}>
        <div style={column('var(--stack-md)')}>
            <Heading as={`h${headingLevel}`} size="xs">{point.text}</Heading>
            {point.chart && <PointChart chart={point.chart} />}
            {point.note && <span className="body-sm" style={subtle}>{point.note}</span>}
            <PointSource source={point.source} />
            {point.waitsOn && <span className="body-sm" style={subtle}>{`${point.waitsOn.tutor} has until ${day(point.waitsOn.until)} to say whether it can be shown.`}</span>}
            <div style={{ ...row, flexWrap: 'wrap' }}>
                {isSuggested && !point.waitsOn && <Button appearance="default" spacing="compact" text="Add to agenda" aria-label={`Add to agenda: ${point.text}`} onClick={onAdd} />}
                {isSuggested && <Button appearance="subtle" spacing="compact" text="Dismiss" aria-label={`Dismiss: ${point.text}`} onClick={onDismiss} />}
                {!isSuggested && onEdit && <Button appearance="subtle" spacing="compact" text="Edit" aria-label={`Edit: ${point.text}`} onClick={onEdit} />}
                {!isSuggested && onRemove && <Button appearance="subtle" spacing="compact" text="Remove" aria-label={`Remove: ${point.text}`} onClick={onRemove} />}
            </div>
        </div>
    </Card>
);

PointCard.propTypes = {
    point: PropTypes.object.isRequired,
    /** A suggestion that isn't on the agenda yet. */
    isSuggested: PropTypes.bool,
    headingLevel: PropTypes.number,
    onAdd: PropTypes.func,
    onDismiss: PropTypes.func,
    onEdit: PropTypes.func,
    onRemove: PropTypes.func,
};

/** Last week's actions, each done or not. One that isn't can go on to this week, once. */
export const LastWeekList = ({ actions, isCarried, onCarry }) => (
    <ul style={LIST}>
        {actions.map((action) => (
            <li key={action.id} data-last={action.id} style={{ ...row, flexWrap: 'wrap', justifyContent: 'space-between' }}>
                <div style={{ ...column(), flex: '1 1 var(--width-1500)' }}>
                    <span className="body-default">{action.text}</span>
                    <span className="body-sm" style={subtle}>{[`${action.lead}, due ${day(action.due)}.`, action.note].filter(Boolean).join(' ')}</span>
                </div>
                <div style={row}>
                    <StatusTag appearance={action.isDone ? 'success' : 'warning'}>{action.isDone ? 'Done' : 'Not done'}</StatusTag>
                    {!action.isDone && onCarry && (isCarried(action)
                        ? <span className="body-sm" style={subtle}>On this week’s list</span>
                        : <Button appearance="default" spacing="compact" text="Carry to this week" aria-label={`Carry to this week: ${action.text}`} onClick={() => onCarry(action)} />)}
                </div>
            </li>
        ))}
    </ul>
);

LastWeekList.propTypes = {
    actions: PropTypes.arrayOf(PropTypes.object).isRequired,
    isCarried: PropTypes.func,
    /** Called with the action to carry. Left out where the list is only read. */
    onCarry: PropTypes.func,
};

/** This week's actions, grouped by the lead who takes them on. */
export const ActionsByLead = ({ actions, leads, headingLevel = 3, onEdit, onRemove }) => (
    <div style={column('var(--stack-xl)')}>
        {leads.filter((lead) => actions.some((action) => action.lead === lead.name)).map((lead) => (
            <div key={lead.name} style={column('var(--stack-md)')}>
                <Heading as={`h${headingLevel}`} size="xs"><Person name={lead.name} suffix={`, ${lead.school}`} /></Heading>
                <ul style={LIST}>
                    {actions.filter((action) => action.lead === lead.name).map((action) => (
                        <li key={action.id} data-action={action.id} style={{ ...row, flexWrap: 'wrap', justifyContent: 'space-between' }}>
                            <div style={{ ...column(), flex: '1 1 var(--width-1500)' }}>
                                <span className="body-default">{action.text}</span>
                                <span className="body-sm" style={subtle}>{`Due ${day(action.due)}`}</span>
                            </div>
                            {onEdit && (
                                <div style={row}>
                                    <Button appearance="subtle" spacing="compact" text="Edit" aria-label={`Edit: ${action.text}`} onClick={() => onEdit(action)} />
                                    <Button appearance="subtle" spacing="compact" text="Remove" aria-label={`Remove: ${action.text}`} onClick={() => onRemove(action)} />
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        ))}
    </div>
);

ActionsByLead.propTypes = {
    actions: PropTypes.arrayOf(PropTypes.object).isRequired,
    leads: PropTypes.arrayOf(PropTypes.object).isRequired,
    headingLevel: PropTypes.number,
    /** Left out where the list is only read. */
    onEdit: PropTypes.func,
    onRemove: PropTypes.func,
};

/**
 * What a debrief is made of, for its draft and for presenting: last week's
 * actions, a talking point with its evidence, and this week's actions by lead.
 */
const DebriefSections = ({ held }) => (
    <div style={column('var(--stack-2xl)')}>
        <LastWeekList actions={held.lastWeek} isCarried={held.isCarried} />
        {held.agenda.map((point) => <PointCard key={point.id} point={point} />)}
        <ActionsByLead actions={held.actions} leads={held.leads} />
    </div>
);

DebriefSections.propTypes = { held: PropTypes.object.isRequired };

export default DebriefSections;
