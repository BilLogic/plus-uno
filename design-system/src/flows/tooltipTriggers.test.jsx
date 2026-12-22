import React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import CalendarSyncModal, { TOOLTIP_GOOGLE } from './toolkit/sessions/CalendarSyncModal.jsx';
import AdminSessionsPage from './admin/sessions/SessionsPage.jsx';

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
        const warnings = await tooltipWarnings(<AdminSessionsPage />);
        expect(screen.getAllByRole('img', { name: 'Weekly change' }).length).toBeGreaterThan(0);
        expect(warnings).toEqual([]);
    });
});
