import React from 'react';
import PropTypes from 'prop-types';

import {
    Accordion,
    Button,
    Heading,
    StatusTag,
    Tile,
} from '@/components';
import { ROSTER_CHANGES } from './WrapUpStep.fixtures.js';

/**
 * An optional section on the Wrap-up step listing move requests and preferred-name edits sent during the session, with their status and edit or undo actions.
 */
const RosterRecapSection = ({
    rosterChanges = ROSTER_CHANGES,
    supervisor = 'Sam R.',
    isOpen = true,
    inAccordion = false,
    onToggle,
    eventKey = 'wrap-up-roster',
    summary,
    ...props
}) => {
    const summaryText = summary ?? `Optional · ${rosterChanges.length} today`;

    const item = (
        <Accordion.Item
            data-testid="roster-recap-section"
            eventKey={eventKey}
            elemBefore={<Tile icon="user" size={32} data-testid="roster-recap-icon" />}
            header="Roster changes you sent"
            summary={summaryText}
            {...props}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                <p data-testid="roster-recap-helper" className="body-sm" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                    {`${supervisor} decides on each one. Nothing here changes when you submit or exit.`}
                </p>
                <ul aria-label="Roster changes" style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    {rosterChanges.map((itemRow) => (
                        <li key={itemRow.id} data-testid="roster-recap-change-row" style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                            <span style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minInlineSize: 0 }}>
                                <span className="body-default">{itemRow.student}</span>
                                <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{itemRow.change}</span>
                            </span>
                            {itemRow.status === 'pending' ? (
                                <>
                                    <StatusTag appearance="warning">Pending</StatusTag>
                                    <Button appearance="subtle" spacing="compact" text="Edit" />
                                    <Button appearance="subtle" spacing="compact" text="Withdraw" />
                                </>
                            ) : (
                                <>
                                    <StatusTag appearance="success">Saved</StatusTag>
                                    <Button appearance="subtle" spacing="compact" text="Undo" />
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        </Accordion.Item>
    );

    if (inAccordion) return item;

    return (
        <Accordion activeKey={isOpen ? [eventKey] : []} onSelect={onToggle}>
            {item}
        </Accordion>
    );
};

RosterRecapSection.propTypes = {
    rosterChanges: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.string.isRequired,
            student: PropTypes.string.isRequired,
            change: PropTypes.string.isRequired,
            status: PropTypes.oneOf(['pending', 'saved']).isRequired,
        }),
    ),
    supervisor: PropTypes.string,
    isOpen: PropTypes.bool,
    inAccordion: PropTypes.bool,
    onToggle: PropTypes.func,
    eventKey: PropTypes.string,
    summary: PropTypes.node,
};

export default RosterRecapSection;
