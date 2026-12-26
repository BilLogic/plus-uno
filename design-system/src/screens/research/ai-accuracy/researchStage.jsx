import React, { useMemo } from 'react';

import { LIVE, totalOf, ALL_AREAS } from '@/flows/research/ai-accuracy/accuracyModel.js';
import { AREA_NOTES, AREAS, DECISIONS, EXPERIMENTS, NOW, REPORTS, RESEARCHER_ACCOUNT, REVIEWERS, SEVERITY, SPOT_CHECK, WEEKS } from '@/flows/research/ai-accuracy/fixtures.js';
import { useResearch } from '@/flows/research/ai-accuracy/useResearch.jsx';

const LAST_WEEK = DECISIONS.filter((d) => d.configuration === LIVE && d.week === WEEKS[WEEKS.length - 1]);
const weekOf = (area) => (area === ALL_AREAS ? totalOf(LAST_WEEK) : LAST_WEEK.find((d) => d.area === area));

/**
 * One table of AI accuracy on its own, with the state the page would hand it.
 * `reports` and `experiments` replace the fixtures'.
 */
export const staged = (Table) => {
    const Staged = ({ reports = REPORTS, experiments = EXPERIMENTS, ...props }) => {
        const research = useResearch({ reports, experiments, sample: SPOT_CHECK, researcher: RESEARCHER_ACCOUNT.name, now: NOW });
        const given = useMemo(() => ({ weekOf, areas: AREAS, reviewers: REVIEWERS, decisions: DECISIONS, severity: SEVERITY, weeks: WEEKS, notes: AREA_NOTES }), []);
        return <Table {...given} {...props} research={research} />;
    };
    Staged.displayName = Table.name;
    // The Part page reads the Part's own properties from what it draws.
    Staged.propTypes = Table.propTypes;
    Staged.__docgenInfo = Table.__docgenInfo;
    return Staged;
};
