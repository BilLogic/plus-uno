/**
 * A filter whose views split a list: every row is in exactly one of them, and
 * in "All" where there is one. A view that drops a row, or shows another
 * view's, fails here. One record stands for each kind of row the fixtures hold.
 * Add a filtered list here when it is built.
 */
import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import EscalationsTable from '../admin/sessions/EscalationsTable.jsx';
import { ESCALATIONS } from '../admin/sessions/escalationFixtures.js';
import { NOW } from '../admin/sessions/scheduleFixtures.js';
import RosterTable from '../admin/students/RosterTable.jsx';
import { STUDENTS } from '../admin/students/studentFixtures.js';
import ExperimentsTable from '../research/ai-accuracy/ExperimentsTable.jsx';
import ReportsTable from '../research/ai-accuracy/ReportsTable.jsx';
import { EXPERIMENTS, REPORTS } from '../research/ai-accuracy/fixtures.js';
import { REFLECTIONS_PAGE } from '../toolkit/fixtures.js';
import ReflectionsTable from '../toolkit/reflections/ReflectionsTable.jsx';
import { LessonsPageBody } from '../training/lessons/LessonsPage.jsx';
import { RETURNING_LESSONS } from '../training/lessons/fixtures.js';

afterEach(cleanup);

/** The first record of each kind, with names that don't repeat. */
const sample = (records, kind, name) => {
    const kinds = new Set();
    const names = new Set();
    return records.filter((record) => {
        const fresh = !kinds.has(String(kind(record))) && !names.has(name(record));
        if (fresh) {
            kinds.add(String(kind(record)));
            names.add(name(record));
        }
        return fresh;
    });
};

const research = (reports, runs) => ({
    reports, runs, runById: (id) => runs.find((run) => run.id === id), formOf: () => ({}), setForm: () => {},
    settle: () => {}, discard: () => {}, saveExperiment: () => {}, isSaving: () => false,
});

const LISTS = [
    {
        list: 'Reflections',
        records: sample(
            Object.values(REFLECTIONS_PAGE).flatMap((page) => page.reflections ?? []),
            (r) => [r.owed, r.missed, r.didNotHappen, r.due === 'Overdue'],
            (r) => r.date,
        ),
        name: (r) => r.date,
        parts: ['to-write', 'submitted'],
        all: 'all',
        at: (view, records) => <ReflectionsTable reflections={records} view={view} />,
    },
    {
        list: 'Roster',
        records: sample(STUDENTS, (s) => [s.status, Boolean(s.group), s.school], (s) => s.name),
        name: (s) => s.name,
        parts: ['active', 'off'],
        all: 'all',
        at: (status, records) => <RosterTable students={records} now={NOW} defaultFilters={{ status }} />,
    },
    {
        list: 'Escalations',
        records: sample(ESCALATIONS, (e) => [Boolean(e.closed), e.concern, e.owner], (e) => e.about),
        name: (e) => e.about,
        parts: ['open', 'closed'],
        at: (status, records) => <EscalationsTable escalations={records} supervisor="Sam Rivera" now={NOW} defaultFilters={{ status, scope: 'all' }} />,
    },
    {
        list: 'Reports',
        records: sample(REPORTS, (r) => [r.status, r.area], (r) => r.title),
        name: (r) => r.title,
        parts: ['open', 'closed'],
        at: (status, records) => <ReportsTable research={research(records, EXPERIMENTS)} defaultStatus={status} />,
    },
    {
        list: 'Experiments',
        records: sample(EXPERIMENTS, (r) => [r.status, r.area], (r) => r.change),
        name: (r) => r.change,
        parts: [...new Set(EXPERIMENTS.map((r) => r.status))],
        all: 'all',
        at: (status, records) => <ExperimentsTable research={research([], records)} defaultStatus={status} />,
    },
    {
        list: 'Lessons',
        records: sample(RETURNING_LESSONS, (l) => [l.status], (l) => l.title),
        name: (l) => l.title,
        parts: ['todo', 'done'],
        all: 'all',
        at: (filter, records) => <LessonsPageBody lessons={records} filter={filter} />,
        // The card above the list offers the lesson in progress whatever the filter.
        listIn: (container) => container.querySelector('[role="tablist"][aria-label="Filter lessons"]').closest('section'),
    },
];

const shows = (ui, text, within = (container) => container) => {
    const { container } = render(ui);
    const found = within(container).textContent.includes(text);
    cleanup();
    return found;
};

describe.each(LISTS)('$list views', ({ records, name, parts, all, at, listIn: within }) => {
    it('puts every kind of row in exactly one view', () => {
        expect(records.length).toBeGreaterThan(1);
        const wrong = records
            .map((record) => ({ row: name(record), in: parts.filter((view) => shows(at(view, records), name(record), within)) }))
            .filter((found) => found.in.length !== 1);
        expect(wrong).toEqual([]);
    });

    if (all) {
        it('shows every row under All', () => {
            expect(records.filter((record) => !shows(at(all, records), name(record), within)).map(name)).toEqual([]);
        });
    }
});
