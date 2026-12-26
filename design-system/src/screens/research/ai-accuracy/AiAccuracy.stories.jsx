import React from 'react';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';

import { FINISHED_RUN, EXPERIMENTS, REPORTS, SPOT_CHECK } from '@/flows/research/ai-accuracy/fixtures.js';
import AiAccuracyPage, { RESEARCH_FLAGS } from '@/flows/research/ai-accuracy/AiAccuracyPage.jsx';

const DRAFT = {
    id: 'R-12',
    change: 'Prompt v15: judge the tutor’s tile only',
    area: 'Camera on',
    status: 'draft',
    createdBy: 'Kai Chen',
    createdAt: '2026-11-19T13:40',
    decided: 0,
    agreed: 0,
    baseline: { decided: 20, agreed: 6 },
    reviewers: [{ name: 'Dana Morris', reviewed: 0 }, { name: 'Sam Rivera', reviewed: 0 }],
    reportId: 'camera-on-student-tile',
};
const WITH_DRAFT = [DRAFT, ...EXPERIMENTS];
const DRAFTED_REPORTS = REPORTS.map((r) => (r.id === DRAFT.reportId ? { ...r, status: 'testing', runId: DRAFT.id } : r));
const ALL_BUT_ONE_RATED = SPOT_CHECK.map((flag, i) => (i === SPOT_CHECK.length - 1 ? flag : { ...flag, rated: flag.rated ?? { rating: 'good', note: '' } }));

const panelNamed = async (name) => within(await screen.findByRole('complementary', { name }));
const flagsNow = async () => within(await screen.findByTestId(RESEARCH_FLAGS));

/**
 * Research › AI accuracy: where a researcher sees how often supervisors agree
 * with the compliance AI and tries changes to it, in four tabs. Reports is
 * what supervisors say it gets wrong; Agreement how often they agree, by area,
 * with a spot-check of last week's flags; Experiments each change tried beside
 * Live; Configurations what each run was made of.
 *
 * One story per state a tab can rest in. Walkthroughs are `Test: …` stories
 * kept out of the picker. State lives in memory.
 */
export default {
    title: 'Screens/Research/AI accuracy/Overview',
    component: AiAccuracyPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        onTabChange: fn(),
        onRetry: fn(),
        onSettleReport: fn(),
        onCreateExperiment: fn(),
        onEditExperiment: fn(),
        onDiscardExperiment: fn(),
        onRate: fn(),
        onOpenMoment: fn(),
        onInbox: fn(),
    },
};

/** What supervisors say the AI gets wrong, the new one first. */
export const OpenReports = {
    name: 'Open reports',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const table = within(await canvas.findByRole('table', { name: 'Open reports' }));
        await expect(table.getAllByRole('link').map((link) => link.textContent)).toEqual([
            'Camera on flags point at the student tile',
            'Goodbyes in chat are missed',
            'Silence during iReady practice is not disengagement',
        ]);
        await expect(table.getByText('New')).toBeInTheDocument();
        await expect(table.getByText('Testing in R-11')).toBeInTheDocument();
        await expect(table.getByText('4 missed')).toBeInTheDocument();
    },
};

/** A new report, with the experiment it prefills. */
export const ReportOpen = {
    name: 'Report open',
    args: { reportsView: { defaultSelectedId: 'camera-on-student-tile' } },
    play: async () => {
        const panel = await panelNamed('Report');
        await expect(panel.getByText('Supervisors marked 14 of 20 Camera on flags as not a violation last week. 12 say Wrong person.')).toBeInTheDocument();
        await expect(panel.getByText('Live, 30% agreement')).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Create experiment' })).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Not an AI issue' })).toBeInTheDocument();
    },
};

/** A report whose fix is being tested: it leads to the experiment. */
export const ReportInTesting = {
    name: 'Report in testing',
    args: { reportsView: { defaultSelectedId: 'silence-during-iready' } },
    play: async () => {
        const panel = await panelNamed('Report');
        await expect(panel.getByRole('button', { name: 'Open R-11' })).toBeInTheDocument();
        await expect(panel.queryByRole('button', { name: 'Create experiment' })).toBeNull();
    },
};

/** A report closed as not an AI issue, with the way back. */
export const ReportClosed = {
    name: 'Report closed',
    args: { reportsView: { defaultStatus: 'closed', defaultSelectedId: 'late-joiners' } },
    play: async () => {
        const panel = await panelNamed('Report');
        await expect(panel.getByText('Closed by Kai Chen, Oct 30')).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Open again' })).toBeInTheDocument();
    },
};

export const NoReports = {
    name: 'No open reports',
    args: { reports: REPORTS.filter((r) => r.status === 'closed') },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByRole('heading', { name: 'No open reports' })).toBeInTheDocument();
    },
};

/** Last week's agreement: the figures, then one row for each area. */
export const Agreement = {
    name: 'Agreement by area',
    args: { defaultTab: 'agreement' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const figures = within(await canvas.findByTestId('figures'));
        await expect(figures.getByText('68%')).toBeInTheDocument();
        await expect(figures.getByText('71 of 104 decided flags')).toBeInTheDocument();
        await expect(figures.getByText('Most often Wrong person (14)')).toBeInTheDocument();
        const table = within(canvas.getByRole('table', { name: /^Agreement by area/ }));
        await expect(table.getAllByRole('link')[0]).toHaveTextContent('Conversational engagement');
        await expect(table.getAllByText('Low agreement')).toHaveLength(1);
        await expect(table.getAllByText('Small sample')).toHaveLength(2);
        await expect(canvas.getByText('2 of 10 rated')).toBeInTheDocument();
    },
};

/** Why supervisors disagreed on one area, and the report that says so. */
export const AreaOpen = {
    name: 'Area open',
    args: { defaultTab: 'agreement', agreementView: { defaultSelectedId: 'Camera on' } },
    play: async () => {
        const panel = await panelNamed('Area');
        await expect(panel.getByRole('heading', { name: 'Why 14 were not a violation' })).toBeInTheDocument();
        await expect(panel.getByRole('meter', { name: 'Wrong person' })).toHaveAttribute('aria-valuetext', '12 of 14');
        await expect(panel.getByRole('button', { name: 'Open the report' })).toBeInTheDocument();
    },
};

/** An experiment's own flags: three so far last week, too few to judge. */
export const AgreementOfAnExperiment = {
    name: 'Agreement of an experiment',
    args: { defaultTab: 'agreement', agreementView: { defaultConfiguration: 'R-11' } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('button', { name: 'Configuration: R-11' })).toBeInTheDocument();
        await expect(canvas.getAllByText('No flags decided')).toHaveLength(6);
    },
};

/** A week with no decided flags. */
export const NoFlagsDecided = {
    name: 'No flags decided',
    args: { defaultTab: 'agreement', agreementView: { defaultConfiguration: 'R-11', defaultWeek: '2026-11-02' } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Supervisors decided no R-11 flags in Nov 2 to 6.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Show Live' })).toBeInTheDocument();
    },
};

/** One flag of the week's sample to rate. */
export const SpotCheck = {
    name: 'Spot-check',
    args: { defaultTab: 'agreement', agreementView: { defaultSelectedId: 'spot-check' } },
    play: async () => {
        const panel = await panelNamed('Spot-check');
        await expect(panel.getByText('The AI said: “Left the breakout room without saying goodbye.”')).toBeInTheDocument();
        await expect(panel.getAllByRole('radio')).toHaveLength(3);
        await expect(panel.queryByRole('radio', { checked: true })).toBeNull();
    },
};

/** Every flag in the sample rated. */
export const SpotCheckDone = {
    name: 'Spot-check done',
    args: {
        defaultTab: 'agreement',
        agreementView: { defaultSelectedId: 'spot-check' },
        sample: SPOT_CHECK.map((flag) => ({ ...flag, rated: flag.rated ?? { rating: 'good', note: '' } })),
    },
    play: async () => {
        const panel = await panelNamed('Spot-check');
        await expect(panel.getByText('9 good, 0 acceptable, 1 poor.')).toBeInTheDocument();
    },
};

/** Every change tried, newest first. */
export const Experiments = {
    name: 'Experiments',
    args: { defaultTab: 'experiments', experiments: WITH_DRAFT, reports: DRAFTED_REPORTS },
    play: async ({ canvasElement }) => {
        const table = within(await within(canvasElement).findByRole('table', { name: 'Experiments' }));
        await expect(table.getAllByRole('link').map((link) => link.textContent)).toEqual(WITH_DRAFT.map((r) => r.change));
        await expect(table.getByText('Live 30%')).toBeInTheDocument();
    },
};

/** A run part of the way: both rates, and how long until it can be called. */
export const ExperimentRunning = {
    name: 'Experiment running',
    args: { defaultTab: 'experiments', experimentsView: { defaultSelectedId: 'R-11' } },
    play: async () => {
        const panel = await panelNamed('Experiment');
        await expect(panel.getByText('18 of 30 flags decided. The last 12 need about 160 more recordings, about 2 school days.')).toBeInTheDocument();
        await expect(panel.getByText('10 of 15 this week')).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'From Dana Morris’s report' })).toBeInTheDocument();
    },
};

/** All its flags decided, and a gap that chance would not explain. */
export const ExperimentFinished = {
    name: 'Experiment finished',
    args: { defaultTab: 'experiments', experiments: [FINISHED_RUN, ...EXPERIMENTS.slice(1)], experimentsView: { defaultSelectedId: 'R-11' } },
    play: async () => {
        const panel = await panelNamed('Experiment');
        await expect(panel.getByText('R-11 agrees more often than Live')).toBeInTheDocument();
    },
};

/** A run that ended with nothing to tell it from Live. */
export const NoClearDifference = {
    name: 'No clear difference',
    args: { defaultTab: 'experiments', experimentsView: { defaultSelectedId: 'R-10' } },
    play: async () => {
        const panel = await panelNamed('Experiment');
        await expect(panel.getByText('With 30 flags, a gap of 1 point can be chance.')).toBeInTheDocument();
    },
};

/** A draft: still to change or discard. */
export const ExperimentDraft = {
    name: 'Draft experiment',
    args: { defaultTab: 'experiments', experiments: WITH_DRAFT, reports: DRAFTED_REPORTS, experimentsView: { defaultSelectedId: 'R-12' } },
    play: async () => {
        const panel = await panelNamed('Experiment');
        await expect(panel.getByRole('button', { name: 'Edit R-12' })).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Discard draft' })).toBeInTheDocument();
    },
};

/** The form of an experiment that no report started. */
export const NewExperiment = {
    name: 'New experiment',
    args: { defaultTab: 'experiments', experimentsView: { defaultSelectedId: 'new' } },
    play: async () => {
        const panel = await panelNamed('Experiment');
        await expect(panel.getByRole('heading', { name: 'New experiment' })).toBeInTheDocument();
        await expect(panel.getByText('Follows the area')).toBeInTheDocument();
    },
};

export const NoExperiments = {
    name: 'No experiments',
    args: { defaultTab: 'experiments', experiments: [] },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByRole('heading', { name: 'No experiments yet' })).toBeInTheDocument();
    },
};

/** What each run was made of, Live first. */
export const Configurations = {
    name: 'Configurations',
    args: { defaultTab: 'configurations' },
    play: async ({ canvasElement }) => {
        const table = within(await within(canvasElement).findByRole('table', { name: 'Configurations' }));
        await expect(table.getAllByRole('link').map((link) => link.textContent)).toEqual(['R-8', 'R-11', 'R-10', 'R-9']);
        await expect(table.getByText('since Nov 9')).toBeInTheDocument();
    },
};

export const NoConfigurations = {
    name: 'No configurations',
    args: { defaultTab: 'configurations', experiments: [DRAFT] },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByRole('heading', { name: 'No configurations yet' })).toBeInTheDocument();
    },
};

/** The records on their way: the tabs, figures and filters keep their places. */
export const Loading = {
    name: 'Loading',
    args: { defaultTab: 'agreement', status: 'loading' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'AI accuracy' });
        await expect(canvas.queryByText('68%')).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Spot-check' })).toBeNull();
    },
};

export const CouldntLoad = {
    name: 'Couldn’t load',
    args: { defaultTab: 'agreement', status: 'error' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Try again' }));
        await expect(args.onRetry).toHaveBeenCalledTimes(1);
        await expect(canvas.queryByTestId('figures')).toBeNull();
    },
};

/* ---------- Walkthroughs ---------- */

/** A report becomes a draft, the draft shows in Experiments, and the count of new reports goes. */
export const TestReportToDraft = {
    name: 'Test: a report becomes a draft experiment',
    tags: ['!dev'],
    args: { onCreateExperiment: fn(async () => ({ id: 'R-14' })) },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('link', { name: 'Camera on flags point at the student tile' }));
        const panel = await panelNamed('Report');
        await userEvent.click(panel.getByRole('button', { name: 'Create experiment' }));
        await waitFor(() => expect(panel.getByRole('button', { name: 'Open R-14' })).toHaveFocus());
        await expect(args.onCreateExperiment).toHaveBeenCalledTimes(1);
        await expect(args.onCreateExperiment.mock.calls[0][0]).toMatchObject({ area: 'Camera on', change: 'Prompt v15: judge the tutor’s tile only', reviewers: ['Dana Morris', 'Sam Rivera'] });
        await expect(args.onCreateExperiment.mock.calls[0][1].id).toBe('camera-on-student-tile');
        await expect((await flagsNow()).getByText('R-14 is a draft')).toBeInTheDocument();
        await userEvent.click(panel.getByRole('button', { name: 'Open R-14' }));
        const run = await panelNamed('Experiment');
        await expect(run.getByText(/^Draft, not started/)).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: 'Experiments', selected: true })).toBeInTheDocument();
        // Discarding it frees the report again.
        await userEvent.click(run.getByRole('button', { name: 'Discard draft' }));
        await userEvent.click(canvas.getByRole('tab', { name: 'Reports' }));
        const reports = within(canvas.getByRole('table', { name: 'Open reports' }));
        await expect(reports.getByText('New')).toBeInTheDocument();
        await userEvent.click((await flagsNow()).getByRole('button', { name: 'Undo' }));
        await expect(await reports.findByText('Draft in R-14')).toBeInTheDocument();
        await expect(args.onDiscardExperiment).not.toHaveBeenCalled();
    },
};

/** An experiment that fails to save keeps its form, and Try again sends it. */
export const TestCreateFails = {
    name: 'Test: an experiment that did not save',
    tags: ['!dev'],
    args: { reportsView: { defaultSelectedId: 'camera-on-student-tile' }, onCreateExperiment: fn() },
    beforeEach: ({ args }) => {
        const real = globalThis.reportError;
        globalThis.reportError = () => {};
        args.onCreateExperiment.mockReset().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ id: 'R-12' });
        return () => { globalThis.reportError = real; };
    },
    play: async () => {
        const panel = await panelNamed('Report');
        await userEvent.click(panel.getByRole('button', { name: 'Create experiment' }));
        const flags = await flagsNow();
        await expect(await flags.findByText('The experiment wasn’t created')).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Create experiment' })).toBeEnabled();
        await userEvent.click(flags.getByRole('button', { name: 'Try again' }));
        await expect(await panel.findByRole('button', { name: 'Open R-12' })).toBeInTheDocument();
        // Read from the page: the group of Flags itself can leave and come back between the two.
        await waitFor(() => expect(screen.queryByText('The experiment wasn’t created')).toBeNull());
    },
};

/** Closing a report shows at once, and Undo opens it again without sending anything. */
export const TestCloseAndUndo = {
    name: 'Test: close a report, then undo',
    tags: ['!dev'],
    args: { reportsView: { defaultSelectedId: 'camera-on-student-tile' } },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const panel = await panelNamed('Report');
        await userEvent.click(panel.getByRole('button', { name: 'Not an AI issue' }));
        await waitFor(() => expect(panel.getByRole('button', { name: 'Open again' })).toHaveFocus());
        await expect(canvas.queryByRole('link', { name: 'Camera on flags point at the student tile' })).toBeNull();
        await userEvent.click((await flagsNow()).getByRole('button', { name: 'Undo' }));
        await expect(await canvas.findByRole('link', { name: 'Camera on flags point at the student tile' })).toBeInTheDocument();
        await expect(args.onSettleReport).not.toHaveBeenCalled();
    },
};

/** An empty form says what is missing and takes the person to the first of it. */
export const TestNewExperimentIncomplete = {
    name: 'Test: a new experiment sent incomplete',
    tags: ['!dev'],
    args: { defaultTab: 'experiments' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'New experiment' }));
        const panel = await panelNamed('Experiment');
        await userEvent.click(panel.getByRole('button', { name: 'Create experiment' }));
        await expect(await panel.findByText('Choose an area')).toBeInTheDocument();
        await expect(panel.getByText('Say what the AI does differently')).toBeInTheDocument();
        await expect(panel.getByText('Choose at least one reviewer')).toBeInTheDocument();
        await waitFor(() => expect(panel.getByRole('combobox', { name: 'Area' })).toHaveFocus());
        await expect(args.onCreateExperiment).not.toHaveBeenCalled();
        // What was typed is there after closing the Panel and opening it again.
        await userEvent.type(panel.getByRole('textbox', { name: 'Change' }), 'Ask for one quote');
        await userEvent.click(panel.getByRole('button', { name: 'Close' }));
        await userEvent.click(canvas.getByRole('button', { name: 'New experiment' }));
        await expect((await panelNamed('Experiment')).getByRole('textbox', { name: 'Change' })).toHaveValue('Ask for one quote');
    },
};

/** Save asks for a rating, Skip sends a flag to the end, and the last rating leaves the summary. */
export const TestSpotCheckToTheEnd = {
    name: 'Test: spot-check to the end',
    tags: ['!dev'],
    args: { defaultTab: 'agreement', agreementView: { defaultSelectedId: 'spot-check' }, sample: ALL_BUT_ONE_RATED },
    play: async ({ args }) => {
        const panel = await panelNamed('Spot-check');
        await expect(panel.getByText('9 of 10 rated')).toBeInTheDocument();
        await expect(panel.queryByRole('button', { name: 'Skip' })).toBeNull();
        await userEvent.click(panel.getByRole('button', { name: 'Save' }));
        await expect(await panel.findByText('Choose a rating, or skip this flag')).toBeInTheDocument();
        await expect(args.onRate).not.toHaveBeenCalled();
        await userEvent.click(panel.getByRole('radio', { name: 'Acceptable' }));
        // The page's one-press guard reads a second press on another control within half a second as a slip.
        await new Promise((resolve) => { setTimeout(resolve, 600); });
        await userEvent.click(panel.getByRole('button', { name: 'Save' }));
        await expect(await panel.findByRole('heading', { name: 'All 10 rated' })).toBeInTheDocument();
        await expect(args.onRate).toHaveBeenCalledTimes(1);
    },
};
