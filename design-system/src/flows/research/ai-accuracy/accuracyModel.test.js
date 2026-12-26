import { describe, expect, it } from 'vitest';

import { areaRows, compared, forecastOf, isClearGap, missingFrom, nextRunId, rateOf, reportStatus, summaryOf } from './accuracyModel.js';
import { AREAS, DECISIONS, EXPERIMENTS, FINISHED_RUN, REASONS, REPORTS, SEVERITY, WEEKS } from './fixtures.js';

const LAST_WEEK = { decisions: DECISIONS, severity: SEVERITY, areas: AREAS, weeks: WEEKS, week: '2026-11-09', configuration: 'live' };
const rowFor = (area, options) => areaRows({ ...LAST_WEEK, ...options }).find((r) => r.area === area);

describe('Research › AI accuracy arithmetic', () => {
    it('gives every disagreement one reason', () => {
        DECISIONS.forEach(({ decided, agreed, reasons }) => {
            expect(REASONS.reduce((sum, reason) => sum + reasons[reason], 0)).toBe(decided - agreed);
        });
    });

    it('sums the week from its areas', () => {
        const rows = areaRows(LAST_WEEK);
        const summary = summaryOf(LAST_WEEK);
        expect(rows.reduce((sum, r) => sum + r.decided, 0)).toBe(summary.decided);
        expect(summary).toMatchObject({ decided: 104, agreed: 71, rate: 68, rateBefore: 66, change: 2, notViolation: 33, top: ['Wrong person', 14] });
    });

    it('calls an area low only on enough flags', () => {
        expect(rowFor('Camera on')).toMatchObject({ rate: 30, isLow: true, isSmall: false });
        const few = DECISIONS.map((d) => (d.area === 'Camera on' ? { ...d, decided: 9, agreed: 1 } : d));
        expect(rowFor('Camera on', { decisions: few })).toMatchObject({ rate: 11, isLow: false, isSmall: true });
    });

    it('has no rate, and no change, where nothing was decided', () => {
        expect(rateOf({ decided: 0, agreed: 0 })).toBeNull();
        expect(rowFor('Camera on', { configuration: 'R-11' })).toMatchObject({ rate: null, change: null, isLow: false });
        expect(summaryOf({ ...LAST_WEEK, configuration: 'R-11', week: '2026-11-02' })).toMatchObject({ decided: 0, rate: null, change: null, top: null });
    });

    it('compares the first week with nothing', () => {
        expect(rowFor('Camera on', { week: WEEKS[0] }).change).toBeNull();
        expect(summaryOf({ ...LAST_WEEK, week: WEEKS[0] }).rateBefore).toBeNull();
    });

    it('calls a gap clear only when chance would not explain it', () => {
        expect(isClearGap({ decided: 30, agreed: 22 }, { decided: 30, agreed: 23 })).toBe(false);
        expect(isClearGap({ decided: 30, agreed: 28 }, { decided: 30, agreed: 18 })).toBe(true);
        expect(isClearGap({ decided: 30, agreed: 30 }, { decided: 30, agreed: 30 })).toBe(false);
        expect(isClearGap({ decided: 0, agreed: 0 }, { decided: 30, agreed: 30 })).toBe(false);
        expect(compared(EXPERIMENTS[0])).toMatchObject({ rate: 89, live: 73, change: 16, isClear: false });
        expect(compared(FINISHED_RUN).isClear).toBe(true);
    });

    it('forecasts the recordings and days a run still needs', () => {
        expect(forecastOf(EXPERIMENTS[0])).toEqual({ flags: 12, recordings: 160, days: 2 });
        expect(forecastOf(EXPERIMENTS[1])).toBeNull();
    });

    it('says where a report stands', () => {
        const [fresh] = REPORTS;
        expect(reportStatus(fresh).label).toBe('New');
        expect(reportStatus(fresh, { id: 'R-12', status: 'draft' }).label).toBe('Draft in R-12');
        expect(reportStatus(fresh, { id: 'R-12', status: 'running' }).label).toBe('Testing in R-12');
        expect(REPORTS.filter((r) => r.status === 'closed').map((r) => reportStatus(r).label)).toEqual(['Tested in R-10', 'Not an AI issue']);
    });

    it('numbers a new run after the highest, and names what a form lacks', () => {
        expect(nextRunId(EXPERIMENTS)).toBe('R-12');
        expect(nextRunId([])).toBe('R-1');
        expect(Object.keys(missingFrom({ area: '', change: '  ', reviewers: [] }))).toEqual(['area', 'change', 'reviewers']);
        expect(missingFrom({ area: 'Camera on', change: 'x', reviewers: ['Sam Rivera'] })).toEqual({});
    });
});
