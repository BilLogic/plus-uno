import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { DynamicTable, ROW_ACTION_WIDTH, RowAction, StatusTag, Table } from '@/components';

import { subtle } from '../sessions/panelPieces.jsx';
import { aboutOf, askOf, OUTCOMES, sentWord, undoOf } from './studentModel.js';

const ROWS_PER_PAGE = 5;

// In steps of the smallest width token: "Hawthorne Middle", "With the data team" and "Sam Rivera".
const WIDTH = {
    about: 'calc(var(--width-500) * 2.25)',
    outcome: 'calc(var(--width-500) * 2.25)',
    by: 'calc(var(--width-500) * 1.875)',
};

const HEAD = {
    cells: [
        { key: 'about', content: 'Student', width: WIDTH.about },
        { key: 'ask', content: 'Request', minWidth: WIDTH.about },
        { key: 'outcome', content: 'Decision', width: WIDTH.outcome },
        { key: 'by', content: 'Decided', width: WIDTH.by },
        { key: 'undo', content: 'Undo', isLabelHidden: true, width: ROW_ACTION_WIDTH },
    ],
};

/** A line under the request: the reason it was declined, how much of an update went in, or why it can't be taken back. */
const detailOf = (decision, undo) => [
    decision.reason,
    decision.outcome === 'applied' && `${decision.include.length} of ${decision.request.changes.length} applied`,
    !undo.can && undo.why,
].filter(Boolean).join(' · ');

/** What was decided lately, newest first, each with Undo while it can still be taken back. */
const DecidedTable = ({ decisions, students, now, onUndo }) => {
    const [page, setPage] = useState(1);
    const lastPage = Math.max(1, Math.ceil(decisions.length / ROWS_PER_PAGE));
    return (
        <Table title="Recently decided">
            <DynamicTable
                label="Recently decided"
                head={HEAD}
                rows={decisions.map((decision) => {
                    const undo = undoOf(decision, decisions, now);
                    const about = aboutOf(decision.request, students);
                    const detail = detailOf(decision, undo);
                    return {
                        key: decision.id,
                        cells: [
                            { key: about, content: about },
                            {
                                key: 'ask',
                                overflow: 'wrap',
                                content: (
                                    <span style={{ display: 'flex', flexDirection: 'column' }}>
                                        <span>{askOf(decision.request)}</span>
                                        {detail && <span className="body-sm" style={subtle}>{detail}</span>}
                                    </span>
                                ),
                            },
                            { key: decision.outcome, content: <StatusTag appearance={OUTCOMES[decision.outcome].appearance}>{OUTCOMES[decision.outcome].label}</StatusTag> },
                            { key: decision.at, content: decision.by, secondary: sentWord(decision.at, now) },
                            {
                                key: 'undo',
                                content: undo.can ? (
                                    <RowAction
                                        word="Undo"
                                        label={`Undo: ${OUTCOMES[decision.outcome].label}, ${askOf(decision.request)}, ${about}`}
                                        onClick={() => onUndo?.(decision)}
                                        data-agent-confirm={`Takes back the decision on ${about}\nPuts every record back as it was`}
                                    />
                                ) : null,
                            },
                        ],
                    };
                })}
                noun="decisions"
                rowsPerPage={ROWS_PER_PAGE}
                page={Math.min(page, lastPage)}
                onPageChange={setPage}
            />
        </Table>
    );
};

DecidedTable.propTypes = {
    /** Every decision that stands, newest first. */
    decisions: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** Every student as they are now. */
    students: PropTypes.arrayOf(PropTypes.object).isRequired,
    now: PropTypes.string.isRequired,
    /** Called with the decision to take back. */
    onUndo: PropTypes.func,
};

export default DecidedTable;
