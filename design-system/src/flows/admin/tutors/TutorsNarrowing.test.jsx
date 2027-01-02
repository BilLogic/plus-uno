/**
 * The Tutors list's search and filters pick the people a bulk action reaches.
 * Every tutor is chosen, then Copy emails and Remind must act on exactly the
 * tutors the records say match, whatever page of the table they are on.
 */
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    ALL_FILTERS, ALL_TUTORS, MISSING_OPTIONS, NEXT_SESSION_OPTIONS, ONBOARDING_STEPS_TOTAL,
    ONBOARDING_TUTORS, ROLE_OPTIONS, STATUS_OPTIONS, UNIVERSITY_OPTIONS, VIEW_OPTIONS,
} from './fixtures.js';
import { TutorsPageBody } from './TutorsPage.jsx';

afterEach(cleanup);

const TUTORS = [...ALL_TUTORS, ...ONBOARDING_TUTORS.filter((tutor) => !ALL_TUTORS.some((other) => other.id === tutor.id))];

const inView = {
    'my-tutors': (t) => t.isMine,
    'all-tutors': () => true,
    onboarding: (t) => t.isMine && (t.status === 'Onboarding' || t.onboardingSteps < ONBOARDING_STEPS_TOTAL),
};
const schoolOf = (t) => t.nextSession.split(' · ')[1] ?? '';
const owes = (t) => t.missing !== '—';
const matches = {
    status: (t, value) => t.status === value,
    role: (t, value) => t.role === value,
    missing: (t, value) => (value === 'Any' ? owes(t) : t.missing.toLowerCase().includes(value.toLowerCase())),
    university: (t, value) => t.university === value,
    nextSession: (t, value) => t.nextSession === value,
};
const expected = (view, filters = {}, search = '') => TUTORS.filter((t) => inView[view](t)
    && Object.entries(filters).every(([key, value]) => matches[key](t, value))
    && [t.name, schoolOf(t)].some((text) => text.toLowerCase().includes(search.trim().toLowerCase())));

/** Who Copy emails and Remind reach with every tutor chosen. */
const reached = async ({ view, filters = {}, search = '' }) => {
    const onCopyEmails = vi.fn();
    const onRemindSelected = vi.fn();
    render(
        <TutorsPageBody
            tutors={TUTORS}
            view={view}
            filters={{ ...ALL_FILTERS, ...filters }}
            search={search}
            selectedRowKeys={TUTORS.map((t) => t.id)}
            onCopyEmails={onCopyEmails}
            onRemindSelected={onRemindSelected}
        />,
    );
    const copy = screen.queryByRole('button', { name: 'Copy emails' });
    if (copy) fireEvent.click(copy);
    const remind = screen.queryByRole('button', { name: /^Remind, \d+$/ });
    if (remind) fireEvent.click(remind);
    const emails = onCopyEmails.mock.calls[0]?.[0].split(', ') ?? [];
    const reminded = onRemindSelected.mock.calls[0]?.[0] ?? [];
    cleanup();
    return { emails: emails.sort(), reminded: [...reminded].sort() };
};

const should = (view, filters, search) => {
    const list = expected(view, filters, search);
    return { emails: list.map((t) => t.plusEmail).sort(), reminded: list.filter(owes).map((t) => t.id).sort() };
};

const OPTIONS = { status: STATUS_OPTIONS, role: ROLE_OPTIONS, missing: MISSING_OPTIONS, university: UNIVERSITY_OPTIONS, nextSession: NEXT_SESSION_OPTIONS };
const PICKS = Object.entries(OPTIONS).flatMap(([key, options]) => options.filter((o) => o.value !== 'All').map((o) => [key, o.value]));
const LABELS = { status: 'Status', role: 'Role', missing: 'Missing', university: 'University', nextSession: 'Next session' };
const SCHOOLS = [...new Set(TUTORS.map(schoolOf).filter(Boolean))];

describe.each(VIEW_OPTIONS.map((o) => o.value))('Tutors list, %s view', (view) => {
    // University is offered only on All tutors.
    const picks = PICKS.filter(([key]) => key !== 'university' || view === 'all-tutors');

    it.each(picks)('reaches only who matches %s: %s', async (key, value) => {
        expect(await reached({ view, filters: { [key]: value } })).toEqual(should(view, { [key]: value }));
    });

    it('reaches only who matches a school or a name searched', async () => {
        const [first] = expected(view);
        for (const search of [...SCHOOLS, ` ${first.surname.toUpperCase()} `, first.firstName, first.name]) {
            expect(await reached({ view, search }), search).toEqual(should(view, {}, search));
        }
    });

    if (view !== 'all-tutors') {
        it('ignores a university left chosen on All tutors', async () => {
            expect(await reached({ view, filters: { university: 'Pitt' } })).toEqual(should(view));
        });
    }

    it('keeps a search and a filter together', async () => {
        const search = SCHOOLS[0];
        expect(await reached({ view, search, filters: { missing: 'Any' } })).toEqual(should(view, { missing: 'Any' }, search));
    });
});

// The menus themselves: a choice in one has to reach the filter it names.
it.each(Object.keys(OPTIONS))('filters by what is chosen in the %s menu', async (key) => {
    for (const { label, value } of OPTIONS[key].filter((o) => o.value !== 'All')) {
        const onFilterChange = vi.fn();
        render(<TutorsPageBody tutors={TUTORS} view="all-tutors" onFilterChange={onFilterChange} />);
        fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${LABELS[key]}: All$`) }));
        // A screen reader names the open list, not only its button.
        expect(await screen.findByRole('listbox', { name: LABELS[key] })).toBeTruthy();
        fireEvent.click(await screen.findByRole('option', { name: label }));
        expect(onFilterChange, label).toHaveBeenLastCalledWith({ ...ALL_FILTERS, [key]: value });
        cleanup();
    }
});
