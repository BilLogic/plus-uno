import React from 'react';
import PropTypes from 'prop-types';

import { useWindowNarrow } from '@/lib/pageWidth';
import {
    Accordion,
    ButtonItem,
    DropdownMenu,
    Heading,
    IconButton,
    RowAction,
    StatusTag,
    Tile,
} from '@/components';
import { ROSTER_CHANGES } from './WrapUpStep.fixtures.js';

/**
 * An optional section on the Wrap-up step listing move requests and preferred-name edits sent during the session, with their status. A move still waiting keeps Edit and Withdraw in its "…" menu; a saved change has Undo.
 */
const RosterRecapSection = ({
    rosterChanges = ROSTER_CHANGES,
    supervisor = 'Sam R.',
    open = true,
    inAccordion = false,
    onToggle,
    value = 'wrap-up-roster',
    summary,
    ...props
}) => {
    const isNarrow = useWindowNarrow();
    const summaryText = summary ?? `Optional · ${rosterChanges.length} today`;
    const hasMoves = rosterChanges.some((row) => row.status === 'pending');
    const hasNameChanges = rosterChanges.some((row) => row.status === 'saved');
    const helperText = [
        hasMoves ? `${supervisor} decides on moves.` : null,
        hasNameChanges ? 'Name changes are already saved.' : null,
    ].filter(Boolean).join(' ');

    const item = (
        <Accordion.Item
            data-testid="roster-recap-section"
            value={value}
            elemBefore={<Tile icon="user" size={32} data-testid="roster-recap-icon" />}
            header="Roster changes you sent"
            summary={summaryText}
            {...props}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                {helperText ? (
                    <p data-testid="roster-recap-helper" className="body-sm" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                        {helperText}
                    </p>
                ) : null}
                <ul aria-label="Roster changes" style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    {rosterChanges.map((itemRow) => (
                        <li key={itemRow.id} data-testid="roster-recap-change-row" style={{ display: 'flex', flexWrap: isNarrow ? 'wrap' : 'nowrap', alignItems: 'center', gap: 'var(--inline-md)' }}>
                            {/* Under 768 the words take their own line, over the status and buttons. */}
                            <span style={{ display: 'flex', flexDirection: 'column', flex: isNarrow ? '1 1 100%' : '1 1 auto', minInlineSize: 0 }}>
                                <span className="body-default">{itemRow.student}</span>
                                <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{itemRow.change}</span>
                            </span>
                            {itemRow.status === 'pending' ? (
                                <>
                                    <StatusTag appearance="warning">Pending</StatusTag>
                                    <span style={{ flex: 'none' }}>
                                    <RowAction
                                        menu={(
                                            <DropdownMenu
                                                placement="bottom-end"
                                                trigger={<IconButton icon="ellipsis" label={`More for ${itemRow.student}`} appearance="subtle" spacing="compact" />}
                                            >
                                                <ButtonItem>Edit</ButtonItem>
                                                <ButtonItem data-agent-confirm={`Withdraws the roster change for ${itemRow.student}\nTakes it back from ${supervisor}`}>Withdraw</ButtonItem>
                                            </DropdownMenu>
                                        )}
                                    />
                                    </span>
                                </>
                            ) : (
                                <>
                                    <StatusTag appearance="success">Saved</StatusTag>
                                    <span style={{ flex: 'none' }}>
                                        <RowAction word="Undo" label={`Undo the name change for ${itemRow.student}`} data-agent-confirm={`Undoes the roster change for ${itemRow.student}\nPuts back what tutors saw before`} />
                                    </span>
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
        <Accordion value={open ? [value] : []} onValueChange={onToggle}>
            {item}
        </Accordion>
    );
};

RosterRecapSection.propTypes = {
    /** The move requests and name changes sent in the session: `id`, `student`, `change` and `status`. */
    rosterChanges: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.string.isRequired,
            student: PropTypes.string.isRequired,
            change: PropTypes.string.isRequired,
            status: PropTypes.oneOf(['pending', 'saved']).isRequired,
        }),
    ),
    /** Who a waiting move request is with. */
    supervisor: PropTypes.string,
    /** Whether the section is open, when it stands alone. */
    open: PropTypes.bool,
    /** Renders only the Accordion item, for a list the page already has. */
    inAccordion: PropTypes.bool,
    /** Called with the open sections when this one opens or closes. */
    onToggle: PropTypes.func,
    /** The item’s value in its Accordion. */
    value: PropTypes.string,
    /** Replaces the line shown beside the title. */
    summary: PropTypes.node,
};

export default RosterRecapSection;
