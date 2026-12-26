import React from 'react';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import AiAccuracyPage, { RESEARCH_FLAGS } from './AiAccuracyPage.jsx';
import AiAccuracyView from './AiAccuracyView.jsx';
import { EXPERIMENTS, REPORTS, SPOT_CHECK } from './fixtures.js';
import useResearchSession from './useResearchSession.js';

const NEW_REPORT = 'Camera on flags point at the student tile';
const DRAFT = {
    ...EXPERIMENTS[0], id: 'R-12', status: 'draft', change: 'Prompt v15', area: 'Camera on', decided: 0, agreed: 0, setup: undefined, pace: undefined, startedAt: undefined, reportId: undefined,
};

/** A promise with its ends outside, for a save that is still on its way. */
const deferred = () => {
    const ends = {};
    const promise = new Promise((resolve, reject) => Object.assign(ends, { resolve, reject }));
    return { promise, ...ends };
};
const flags = () => within(screen.getByTestId(RESEARCH_FLAGS));
const panel = async (name) => within(await screen.findByRole('complementary', { name }));
const button = (within_, name) => within_.getByRole('button', { name });
const openReport = async (user, title = NEW_REPORT) => {
    await user.click(screen.getByRole('link', { name: title }));
    return panel('Report');
};
const openTab = (user, name) => user.click(screen.getByRole('tab', { name }));

/** The app's side of it: the session is held above a view that comes and goes. */
const App = ({ isHere, ...options }) => {
    const [host, setHost] = React.useState(null);
    const session = useResearchSession(options);
    return <div ref={setHost}>{isHere && <AiAccuracyView session={session} host={host} />}</div>;
};

describe('Flows › Research › AI accuracy page', () => {
    // A save that fails is told in a Flag and to the page's error handling, which jsdom would fail the test for.
    let reportError;
    beforeEach(() => {
        reportError = globalThis.reportError;
        globalThis.reportError = vi.fn();
    });
    afterEach(() => {
        cleanup();
        document.body.innerHTML = '';
        globalThis.reportError = reportError;
    });

    it('opens on Reports under one h1, new first, with their count in the Sidebar', () => {
        render(<AiAccuracyPage />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Reports', 'Agreement', 'Experiments', 'Configurations']);
        const table = within(screen.getByRole('table', { name: 'Open reports' }));
        expect(table.getAllByRole('link')[0]).toHaveTextContent(NEW_REPORT);
    });

    it('creates one experiment from a report, however often it is pressed, and never settles the report too', async () => {
        const user = userEvent.setup();
        const save = deferred();
        const onCreateExperiment = vi.fn(() => save.promise);
        render(<AiAccuracyPage onCreateExperiment={onCreateExperiment} />);
        const report = await openReport(user);
        await user.dblClick(button(report, 'Create experiment'));
        expect(onCreateExperiment).toHaveBeenCalledTimes(1);
        expect(button(report, 'Not an AI issue')).toBeDisabled();
        expect(report.queryByRole('button', { name: 'More actions' })).toBeNull();
        await act(async () => save.resolve({ id: 'R-20' }));
        expect(await report.findByRole('button', { name: 'Open R-20' })).toHaveFocus();
        await user.click(button(report, 'Open R-20'));
        expect(await (await panel('Experiment')).findByRole('heading', { name: /^R-20: / })).toBeInTheDocument();
    });

    it('sends a waiting choice before the experiment that follows it', async () => {
        const user = userEvent.setup();
        const sent = [];
        render(<AiAccuracyPage onSettleReport={(_report, action) => { sent.push(action); }} onCreateExperiment={() => { sent.push('create'); }} />);
        const report = await openReport(user);
        await user.click(button(report, 'More actions'));
        await user.click(await screen.findByRole('menuitem', { name: 'Watch for now' }));
        expect(sent).toEqual([]);
        await user.click(button(report, 'Create experiment'));
        await waitFor(() => expect(sent).toEqual(['watch', 'create']));
    });

    it('puts a report back when closing it did not save, and tries again on request', async () => {
        const user = userEvent.setup();
        const onSettleReport = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue();
        render(<AiAccuracyPage onSettleReport={onSettleReport} />);
        const report = await openReport(user);
        await user.click(button(report, 'Not an AI issue'));
        expect(screen.queryByRole('link', { name: NEW_REPORT })).toBeNull();
        await user.click(flags().getByRole('button', { name: /^Dismiss/ }));
        expect(await flags().findByText('The report didn’t change')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: NEW_REPORT })).toBeInTheDocument();
        await user.click(button(flags(), 'Try again'));
        await waitFor(() => expect(screen.queryByRole('link', { name: NEW_REPORT })).toBeNull());
    });

    it('keeps what another researcher chose first, and says so', async () => {
        const user = userEvent.setup();
        const onSettleReport = vi.fn();
        const { rerender } = render(<AiAccuracyPage onSettleReport={onSettleReport} />);
        await user.click(button(await openReport(user), 'Not an AI issue'));
        const theirs = REPORTS.map((r) => (r.title === NEW_REPORT ? { ...r, status: 'watching' } : r));
        rerender(<AiAccuracyPage onSettleReport={onSettleReport} reports={theirs} />);
        expect(await flags().findByText('Another researcher changed this report first')).toBeInTheDocument();
        expect(within(screen.getByRole('link', { name: NEW_REPORT }).closest('tr')).getByText('Watching')).toBeInTheDocument();
        expect(onSettleReport).not.toHaveBeenCalled();
    });

    it('leaves what the person opened alone when a new experiment is saved behind them', async () => {
        const user = userEvent.setup();
        const save = deferred();
        render(<AiAccuracyPage defaultTab="experiments" onCreateExperiment={() => save.promise} />);
        await user.click(screen.getByRole('button', { name: 'New experiment' }));
        const form = await panel('Experiment');
        await user.click(form.getByRole('combobox', { name: 'Area' }));
        await user.click(await screen.findByRole('option', { name: 'Camera on' }));
        await user.type(form.getByRole('textbox', { name: 'Change' }), 'Prompt v16');
        await user.click(form.getByRole('combobox', { name: 'Reviewers' }));
        await user.click((await screen.findAllByRole('option'))[0]);
        await user.keyboard('{Escape}');
        await user.click(button(form, 'Create experiment'));
        await user.click(screen.getByRole('link', { name: /^Temperature 0.4/ }));
        expect(await screen.findByRole('heading', { name: /^R-9: / })).toBeInTheDocument();
        await act(async () => save.resolve({ id: 'R-30' }));
        expect(await flags().findByText('R-30 is a draft')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: /^R-9: / })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Prompt v16' })).toBeInTheDocument();
    });

    it('keeps an edit that did not save, and shows a later change by someone else', async () => {
        const user = userEvent.setup();
        const onEditExperiment = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue();
        const page = (experiments) => <AiAccuracyPage defaultTab="experiments" experiments={experiments} onEditExperiment={onEditExperiment} />;
        const { rerender } = render(page([DRAFT, ...EXPERIMENTS]));
        await user.click(screen.getByRole('link', { name: 'Prompt v15' }));
        await user.click(button(await panel('Experiment'), 'Edit R-12'));
        const change = screen.getByRole('textbox', { name: 'Change' });
        await user.type(change, ' b');
        await user.click(button(await panel('Experiment'), 'Save'));
        expect(await flags().findByText('The draft didn’t save')).toBeInTheDocument();
        expect(change).toHaveValue('Prompt v15 b');
        await user.click(button(await panel('Experiment'), 'Save'));
        expect(await screen.findByRole('link', { name: 'Prompt v15 b' })).toBeInTheDocument();
        rerender(page([{ ...DRAFT, change: 'Prompt v15 c' }, ...EXPERIMENTS]));
        expect(await screen.findByRole('link', { name: 'Prompt v15 c' })).toBeInTheDocument();
    });

    it('brings a discarded draft back when that did not save', async () => {
        const user = userEvent.setup();
        render(<AiAccuracyPage defaultTab="experiments" experiments={[DRAFT, ...EXPERIMENTS]} onDiscardExperiment={() => Promise.reject(new Error('offline'))} />);
        await user.click(screen.getByRole('link', { name: 'Prompt v15' }));
        await user.click(button(await panel('Experiment'), 'Discard draft'));
        expect(screen.queryByRole('link', { name: 'Prompt v15' })).toBeNull();
        await waitFor(() => expect(screen.getByRole('link', { name: EXPERIMENTS[0].change })).toHaveFocus());
        await user.click(flags().getByRole('button', { name: /^Dismiss/ }));
        expect(await flags().findByText('R-12 wasn’t discarded')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Prompt v15' })).toBeInTheDocument();
    });

    it('brings a flag whose rating did not save back to the spot-check, rating kept', async () => {
        const user = userEvent.setup();
        const onRate = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue();
        const sample = SPOT_CHECK.filter((flag) => !flag.rated).slice(0, 2);
        render(<AiAccuracyPage sample={sample} onRate={onRate} defaultTab="agreement" />);
        await user.click(screen.getByRole('button', { name: 'Spot-check' }));
        const check = await panel('Spot-check');
        await user.click(check.getByRole('radio', { name: /^Good/ }));
        await user.dblClick(button(check, 'Save and next'));
        expect(onRate).toHaveBeenCalledTimes(1);
        expect(await flags().findByText(`Your rating of the ${sample[0].area} flag didn’t save`)).toBeInTheDocument();
        await user.click(button(check, 'Skip'));
        expect(check.getByRole('radio', { name: /^Good/ })).toBeChecked();
        await user.click(button(flags(), 'Try again'));
        await waitFor(() => expect(check.getByText('1 of 2 rated')).toBeInTheDocument());
        await user.click(check.getByRole('radio', { name: /^Poor/ }));
        await user.click(button(check, 'Save'));
        expect(await check.findByText('1 good, 0 acceptable, 1 poor.')).toBeInTheDocument();
    });

    it('sends what still waits when the page is left', async () => {
        const user = userEvent.setup();
        const onSettleReport = vi.fn();
        const { unmount } = render(<AiAccuracyPage onSettleReport={onSettleReport} />);
        await user.click(button(await openReport(user), 'Not an AI issue'));
        unmount();
        expect(onSettleReport).toHaveBeenCalledTimes(1);
        expect(onSettleReport.mock.calls[0][1]).toBe('close');
    });

    it('closes a Panel with its tab, and keeps the tab’s filters', async () => {
        const user = userEvent.setup();
        render(<AiAccuracyPage />);
        await user.type(screen.getByRole('searchbox', { name: 'Search reports' }), 'camera');
        await openReport(user);
        await openTab(user, 'Experiments');
        await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Report' })).toBeNull());
        await openTab(user, 'Reports');
        expect(screen.getByRole('searchbox', { name: 'Search reports' })).toHaveValue('camera');
    });

    it('sends what waits when the area is left, and keeps the tab and a draft for the way back', async () => {
        const user = userEvent.setup();
        const onSettleReport = vi.fn();
        const { rerender } = render(<App isHere onSettleReport={onSettleReport} />);
        await user.click(button(await openReport(user), 'Not an AI issue'));
        await openTab(user, 'Experiments');
        await user.click(screen.getByRole('button', { name: 'New experiment' }));
        await user.type(screen.getByRole('textbox', { name: 'Change' }), 'Prompt v16');
        rerender(<App isHere={false} onSettleReport={onSettleReport} />);
        expect(onSettleReport).toHaveBeenCalledTimes(1);
        rerender(<App isHere onSettleReport={onSettleReport} />);
        expect(screen.getByRole('tab', { name: 'Experiments' })).toHaveAttribute('aria-selected', 'true');
        await user.click(screen.getByRole('button', { name: 'New experiment' }));
        expect(screen.getByRole('textbox', { name: 'Change' })).toHaveValue('Prompt v16');
        await openTab(user, 'Reports');
        expect(screen.queryByRole('link', { name: NEW_REPORT })).toBeNull();
    });
});
