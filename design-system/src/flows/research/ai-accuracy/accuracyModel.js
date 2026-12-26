import { formatTime } from '../../shared/sessionTimes.js';
import { dateLabel, monthDay, toDate } from '../../toolkit/sessions/slotDates.js';

/** The arithmetic behind Research › AI accuracy: rates, changes over time, and what an experiment's counts can show. */

export const ALL = 'all';
export const ALL_AREAS = 'All areas';
export const LIVE = 'live';

/** Below this rate an area says Low agreement. */
export const LOW_AGREEMENT = 50;
/** Fewer decided flags than this in a week is a small sample: no verdict, and no color on its change. */
export const SMALL_SAMPLE = 10;
/** An experiment stops once this many of its flags are decided. */
export const STOP_AT = 30;
/** The most experiment flags one reviewer gets in a week. */
export const REVIEWS_A_WEEK = 15;
/** How many weeks a trend covers. */
const TREND_WEEKS = 4;

/** The share supervisors agreed with, as a whole percent, or null when nothing was decided. */
export const rateOf = ({ decided, agreed }) => (decided > 0 ? Math.round((agreed / decided) * 100) : null);

const sum = (rows, key) => rows.reduce((total, r) => total + r[key], 0);

/** Decisions added together, their reasons too. */
export const totalOf = (rows) => ({
    decided: sum(rows, 'decided'),
    agreed: sum(rows, 'agreed'),
    missed: sum(rows, 'missed'),
    reasons: rows.reduce((all, r) => {
        Object.entries(r.reasons).forEach(([reason, count]) => { all[reason] = (all[reason] ?? 0) + count; });
        return all;
    }, {}),
});

/** The reason given most often, as `[reason, count]`, or null when there is none. */
export const topReason = (reasons) => Object.entries(reasons)
    .reduce((top, entry) => (entry[1] > (top?.[1] ?? 0) ? entry : top), null);

/** One row for each area: a week's counts, and how its rate moved over four weeks. */
export const areaRows = ({ decisions, areas, weeks, week, configuration }) => {
    const at = weeks.indexOf(week);
    const firstWeek = weeks[Math.max(0, at - TREND_WEEKS + 1)];
    const find = (area, monday) => decisions.find((d) => d.configuration === configuration && d.area === area && d.week === monday);
    return areas.map((area) => {
        const now = find(area, week) ?? { decided: 0, agreed: 0, missed: 0, reasons: {} };
        const from = firstWeek === week ? undefined : find(area, firstWeek);
        const rate = rateOf(now);
        const rateBefore = from ? rateOf(from) : null;
        return {
            id: area,
            area,
            ...now,
            rate,
            rateBefore,
            change: rate === null || rateBefore === null ? null : rate - rateBefore,
            isSmall: now.decided < SMALL_SAMPLE,
            isLow: now.decided >= SMALL_SAMPLE && rate < LOW_AGREEMENT,
            isChangeSmall: now.decided < SMALL_SAMPLE || (from?.decided ?? 0) < SMALL_SAMPLE,
        };
    });
};

/** The four figures over the table, for one week and configuration. */
export const summaryOf = ({ decisions, severity, weeks, week, configuration }) => {
    const inWeek = (monday) => totalOf(decisions.filter((d) => d.configuration === configuration && d.week === monday));
    const now = inWeek(week);
    const before = weeks.indexOf(week) > 0 ? inWeek(weeks[weeks.indexOf(week) - 1]) : { decided: 0, agreed: 0 };
    const rate = rateOf(now);
    const rateBefore = rateOf(before);
    return {
        ...now,
        rate,
        rateBefore,
        change: rate === null || rateBefore === null ? null : rate - rateBefore,
        isChangeSmall: now.decided < SMALL_SAMPLE || before.decided < SMALL_SAMPLE,
        notViolation: now.decided - now.agreed,
        top: topReason(now.reasons),
        severityChanged: severity.find((s) => s.configuration === configuration && s.week === week)?.changed ?? 0,
    };
};

/**
 * Whether two rates differ by more than chance would explain, at 95%. With 30
 * flags on a side that takes a gap of about 24 points, so most changes don't.
 */
export const isClearGap = (a, b) => {
    if (!a.decided || !b.decided) return false;
    const pooled = (a.agreed + b.agreed) / (a.decided + b.decided);
    const error = Math.sqrt(pooled * (1 - pooled) * (1 / a.decided + 1 / b.decided));
    return error > 0 && Math.abs(a.agreed / a.decided - b.agreed / b.decided) / error >= 1.96;
};

/** An experiment's rate beside Live's on the same areas and days. */
export const compared = (run) => {
    const rate = rateOf(run);
    const live = rateOf(run.baseline);
    return { rate, live, change: rate === null || live === null ? null : rate - live, isClear: isClearGap(run, run.baseline) };
};

/** How many more recordings a run needs, and the school days they take: rounded, because it is a guess. */
export const forecastOf = ({ decided, pace }) => {
    if (!pace) return null;
    const flags = Math.max(0, STOP_AT - decided);
    const recordings = Math.round((flags * pace.recordingsPerFlag) / 10) * 10;
    return { flags, recordings, days: Math.max(1, Math.round(recordings / pace.recordingsPerDay)) };
};

export const RUN_STATUS = {
    draft: { label: 'Draft', appearance: 'neutral' },
    running: { label: 'Running', appearance: 'info' },
    finished: { label: 'Finished', appearance: 'discovery' },
    live: { label: 'Live', appearance: 'success' },
    'not-shipped': { label: 'Not shipped', appearance: 'neutral' },
};

/** "Running since Nov 12": where a run stands, in words. */
export const standingOf = ({ status, startedAt, endedAt, liveSince }) => {
    if (status === 'running') return `Running since ${monthDay(startedAt)}`;
    if (status === 'finished') return `Finished ${monthDay(endedAt)}`;
    if (status === 'live') return `Live since ${monthDay(liveSince)}`;
    if (status === 'not-shipped') return `Ended ${monthDay(endedAt)}, not shipped`;
    return 'Draft, not started';
};

/** Where a report stands, for its Status tag. `run` is the experiment it led to. */
export const reportStatus = (report, run) => {
    if (report.status === 'closed') return { label: report.closed.why === 'tested' ? `Tested in ${report.runId}` : 'Not an AI issue', appearance: 'neutral' };
    if (run) return run.status === 'draft' ? { label: `Draft in ${run.id}`, appearance: 'neutral' } : { label: `Testing in ${run.id}`, appearance: 'info' };
    if (report.status === 'watching') return { label: 'Watching', appearance: 'neutral' };
    return { label: 'New', appearance: 'discovery' };
};

/** "14 not a violation", "4 missed". */
export const flagsLine = ({ kind, flags }) => `${flags} ${kind === 'missed' ? 'missed' : 'not a violation'}`;

/** "Nov 13", the day a day or moment falls on. */
export const shortDay = (iso) => monthDay(iso.slice(0, 10));

/** "Thu, Nov 12 at 4:05 PM". */
export const momentOf = (iso) => `${dateLabel(toDate(iso))} at ${formatTime(iso)}`;

/** The number after the highest run's: what a new experiment is called when the server doesn't say. */
export const nextRunId = (runs) => `R-${Math.max(0, ...runs.map(({ id }) => Number(id.slice(2)) || 0)) + 1}`;

export const EMPTY_FORM = { area: '', change: '', reviewers: [] };

/** What a report prefills its experiment with. */
export const formFromReport = (report) => ({ area: report.area, change: report.suggestion, reviewers: report.reviewers ?? [report.from] });

export const formFromRun = (run) => ({ area: run.area, change: run.change, reviewers: run.reviewers.map(({ name }) => name) });

/** What is missing from an experiment's form, by field. */
export const missingFrom = ({ area, change, reviewers }) => ({
    ...(area ? {} : { area: 'Choose an area' }),
    ...(change.trim() ? {} : { change: 'Say what the AI does differently' }),
    ...(reviewers.length > 0 ? {} : { reviewers: 'Choose at least one reviewer' }),
});
