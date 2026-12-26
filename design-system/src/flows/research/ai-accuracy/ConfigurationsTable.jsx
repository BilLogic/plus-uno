import React from 'react';
import PropTypes from 'prop-types';

import { Code, DynamicTable, EmptyState, Table } from '@/components';

import { loadingTable, LoadFailed } from '../../admin/sessions/tableStates.jsx';
import { row } from '../../admin/sessions/panelPieces.jsx';
import { monthDay } from '../../toolkit/sessions/slotDates.js';
import { standingOf } from './accuracyModel.js';
import { RunStatus } from './pieces.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Empty', 'Loading', 'Errors', 'Read-only'];

// Column widths, in steps of the smallest width token: "R-11", the longest model name, "Temperature",
// "v14-i", "Rule set". Used takes the width left.
const WIDTH = {
    configuration: 'calc(var(--width-500) * 1.5)',
    model: 'calc(var(--width-500) * 2)',
    value: 'calc(var(--width-500) * 1.25)',
    used: 'calc(var(--width-500) * 2.5)',
};

const HEAD = {
    cells: [
        { key: 'configuration', content: 'Configuration', width: WIDTH.configuration },
        { key: 'model', content: 'Model', width: WIDTH.model },
        { key: 'temperature', content: 'Temperature', width: WIDTH.value, align: 'number' },
        { key: 'prompt', content: 'Prompt', width: WIDTH.value },
        { key: 'ruleSet', content: 'Rule set', width: WIDTH.value },
        { key: 'used', content: 'Used', minWidth: WIDTH.used },
    ],
};

/** Live first, then what runs now, then the newest. */
const RANK = { live: 0, running: 1, finished: 2, 'not-shipped': 3 };

/** When it ran. What runs now carries its status as a tag. */
const Used = ({ run }) => {
    if (run.status !== 'live' && run.status !== 'running') return standingOf(run);
    return (
        <span style={row}>
            <RunStatus status={run.status} />
            <span>{`since ${monthDay(run.liveSince ?? run.startedAt)}`}</span>
        </span>
    );
};

Used.propTypes = { run: PropTypes.object.isRequired };

/**
 * Configurations: the model, temperature, prompt and rule set of every run the
 * AI pipeline recorded, Live first. Read only: each row leads to its
 * experiment. A draft has not run, so it is not here.
 */
const ConfigurationsTable = ({ research, onOpenRun = () => {}, status = 'ready', onRetry }) => {
    const rows = research.runs.filter((run) => run.setup && run.status !== 'draft')
        .sort((a, b) => RANK[a.status] - RANK[b.status] || b.startedAt.localeCompare(a.startedAt));
    return (
        <div data-testid="configurations">
            <Table title="Configurations" isTitleHidden isLoading={status === 'loading'}>
                <DynamicTable
                    label="Configurations"
                    noun="configurations"
                    {...(status === 'loading' ? loadingTable(HEAD) : {
                        head: HEAD,
                        rows: rows.map((run) => ({
                            key: run.id,
                            href: `#experiment-${run.id}`,
                            onOpen: () => onOpenRun(run.id),
                            cells: [
                                { key: run.id, content: run.id },
                                { key: run.setup.model, content: <Code>{run.setup.model}</Code> },
                                { key: run.setup.temperature, content: run.setup.temperature.toFixed(1) },
                                { key: run.setup.prompt, content: run.setup.prompt },
                                { key: run.setup.ruleSet, content: run.setup.ruleSet },
                                { key: run.startedAt, content: <Used run={run} /> },
                            ],
                        })),
                    })}
                    state={{ loading: undefined, error: 'error', ready: rows.length === 0 ? 'empty' : undefined }[status]}
                    errorView={<LoadFailed what="Configurations" onRetry={onRetry} />}
                    emptyView={<EmptyState spacing="compact" header="No configurations yet" description="Configurations appear here once the AI pipeline records a run." />}
                />
            </Table>
        </div>
    );
};

ConfigurationsTable.propTypes = {
    /** What `useResearch` returns: a configuration is an experiment's setup. */
    research: PropTypes.shape({ runs: PropTypes.arrayOf(PropTypes.object).isRequired }).isRequired,
    /** Called with the experiment's id when a row is opened. */
    onOpenRun: PropTypes.func,
    /** Whether the configurations are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
};

export default ConfigurationsTable;
