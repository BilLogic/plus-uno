import React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import CalendarSyncModal, { TOOLTIP_GOOGLE } from './toolkit/sessions/CalendarSyncModal.jsx';
import AdminSessionsPage from './admin/sessions/SessionsPage.jsx';
import TodayCard from './home/TodayCard.jsx';
import { DEFAULT_NOW, HOME_SESSION_DEFAULT } from './home/fixtures.js';
import TutorsPage from './admin/tutors/TutorsPage.jsx';
import { ALL_TUTORS } from './admin/tutors/fixtures.js';

/**
 * A Tooltip goes on the element that is named: the control, or the image an
 * icon is. A wrapper around it has no role, so ui-sdk warns that the trigger
 * has no name and a screen reader is told of no tip.
 */

afterEach(cleanup);

const tooltipWarnings = async (ui) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
        render(ui);
        await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
        return warn.mock.calls.map(([first]) => String(first)).filter((text) => /^\[ui-sdk\] tooltip/.test(text));
    } finally {
        warn.mockRestore();
    }
};

describe('Calendar sync', () => {
    it('puts each calendar\'s tip on its button, which names and describes it', async () => {
        expect(await tooltipWarnings(<CalendarSyncModal show onClose={() => {}} feedHref="https://example.org/feed.ics" helpHref="https://example.org/help" />)).toEqual([]);
        const google = screen.getAllByRole('button').find((button) => button.getAttribute('data-calendar') === 'google');
        expect(google).toHaveAccessibleDescription(TOOLTIP_GOOGLE);
        expect(google).toHaveAccessibleName(/GCal/);
    });
});

describe('Approvals', () => {
    it('puts the weekly change tip on the repeat icon, which is named for it', async () => {
        const warnings = await tooltipWarnings(<AdminSessionsPage defaultTab="approvals" />);
        expect(screen.getAllByRole('img', { name: 'Weekly change' }).length).toBeGreaterThan(0);
        expect(warnings).toEqual([]);
    });
});

describe('Home', () => {
    it('names each day tile and the session bar by the text their tips repeat', async () => {
        const warnings = await tooltipWarnings(<TodayCard now={DEFAULT_NOW} session={HOME_SESSION_DEFAULT} />);
        expect(screen.getByTestId('day-tile-today')).toHaveAccessibleName(/^Thu 19: /);
        expect(warnings).toEqual([]);
    });
});

describe('Tutors, Onboarding', () => {
    it('names the box around each progress bar by the steps left its tip gives', async () => {
        const warnings = await tooltipWarnings(<TutorsPage tutors={ALL_TUTORS} defaultView="onboarding" />);
        expect(screen.getAllByRole('group', { name: /steps left before sign-up$/ }).length).toBeGreaterThan(0);
        expect(warnings).toEqual([]);
    });
});
