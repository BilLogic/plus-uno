/**
 * Every Flow record, from the six phase records files. The Flow page reads it to find the Flows that share a
 * scenario and path, and the Flows overview reads it to list each phase's scenarios with their Flows.
 */
import * as application from './application/applicationFlows.js';
import * as onboarding from './onboarding/onboardingFlows.js';
import * as preSession from './pre-session/preSessionFlows.js';
import * as inSession from './in-session/inSessionFlows.js';
import * as postSession from './post-session/postSessionFlows.js';
import * as programAdministration from './program-administration/programAdministrationFlows.js';

/** The blueprint phases, in order, each with what happens in it and its records module. */
export const PHASES = [
    {
        name: 'Application',
        summary: 'Potential tutors discover PLUS, interview, and receive an offer to join the PLUS team.',
        records: application,
    },
    {
        name: 'Onboarding',
        summary: 'The tutor goes through required onboarding before joining a tutoring session.',
        records: onboarding,
    },
    {
        name: 'Pre-session',
        summary: "A session's roster and materials are settled before it runs: the semester schedule, the call-offs and fill-ins that change it, and the resources the tutor picks out.",
        records: preSession,
    },
    {
        name: 'In-session',
        summary: 'Tutors, the lead tutor and the classroom teacher run the live session together, from opening the room to signing it off.',
        records: inSession,
    },
    {
        name: 'Post-session',
        summary: 'The tutor closes out the session (reflection, hours, and anything they need to raise), keeps learning, and the cycle returns to Pre-session for the next one.',
        records: postSession,
    },
    {
        name: 'Program Administration',
        summary: 'Supervisors run the program alongside every other phase: monitoring tutors and managing sessions, students and groups.',
        records: programAdministration,
    },
];

/** The scenario label for a Flow that has no blueprint scenario. */
export const NO_SCENARIO = 'No blueprint scenario';

const isFlow = (value) => value && typeof value === 'object' && Array.isArray(value.steps) && value.name;

/** Every Flow record with its phase, in file order. */
export const ALL_FLOWS = PHASES.flatMap(({ name, records }) =>
    Object.values(records).filter(isFlow).map((flow) => ({ ...flow, phase: name })),
);

/** A phase's scenarios in first-seen order, "No blueprint scenario" last, each with its Flows. */
export const scenariosOf = (phase, flows = ALL_FLOWS) => {
    const scenarios = [];
    for (const flow of flows.filter((f) => f.phase === phase)) {
        let group = scenarios.find((s) => s.name === flow.scenario);
        if (!group) {
            group = { name: flow.scenario, flows: [] };
            scenarios.push(group);
        }
        group.flows.push(flow);
    }
    return [...scenarios.filter((s) => s.name !== NO_SCENARIO), ...scenarios.filter((s) => s.name === NO_SCENARIO)];
};

/** The other Flows on the same scenario and path. A Flow with no path has none: a scenario alone is too wide to relate. */
export const relatedFlowsOf = (flow, flows = ALL_FLOWS) =>
    flow.path
        ? flows.filter((f) => f.id !== flow.id && f.scenario === flow.scenario && f.path === flow.path)
        : [];
