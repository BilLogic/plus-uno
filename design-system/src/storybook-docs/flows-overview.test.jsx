import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import FlowsOverview, { stepName } from '@/flows/FlowsOverview.jsx';
import { readSelection, writeSelection } from '@/flows/flowAddress.js';
import { ALL_FLOWS } from '@/flows/flowRecords.js';

const FLOW = ALL_FLOWS.find((f) => f.id === 'pre-session-call-off-a-session');

const INDEX = {
    entries: {
        [FLOW.docsId]: {
            id: FLOW.docsId,
            type: 'docs',
            importPath: './design-system/src/flows/pre-session/CallOffASession.stories.jsx',
        },
    },
};

const frame = () => document.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id');

describe('Flows overview', () => {
    beforeEach(() => {
        vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => INDEX })));
        window.history.replaceState(null, '', `/?path=/docs/flows-overview--docs&flow=${FLOW.id}&step=2`);
    });
    afterEach(() => {
        cleanup();
        vi.unstubAllGlobals();
        window.history.replaceState(null, '', '/');
    });

    it('opens on the Flow and step the address names, showing that step only', async () => {
        render(<FlowsOverview />);
        expect(screen.getByRole('tab', { name: /Pre-session/ })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('option', { name: /^Call off a session\s*3 steps/ })).toHaveAttribute('aria-selected', 'true');
        await vi.waitFor(() => expect(frame()).toBe('screens-toolkit-sessions-overview--call-off-form'), { timeout: 20000 });
        expect(document.querySelectorAll('[data-scaled-screen-frame]')).toHaveLength(1);
        expect(screen.getByText(FLOW.steps[1].text)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Open the Flow' })).toHaveAttribute('href', `./?path=/docs/${FLOW.docsId}`);

        fireEvent.click(screen.getByRole('button', { name: /^3/ }));
        await vi.waitFor(() => expect(frame()).toBe('screens-toolkit-sessions-overview--call-off-sent'));
        expect(window.location.search).toBe(`?path=/docs/flows-overview--docs&flow=${FLOW.id}&step=3`);
    }, 30000);

    it('counts the Flows of each phase and names the ones not built', () => {
        window.history.replaceState(null, '', '/');
        render(<FlowsOverview />);
        fireEvent.click(screen.getByRole('tab', { name: /Onboarding/ }));
        const count = ALL_FLOWS.filter((f) => f.phase === 'Onboarding').length;
        expect(screen.getAllByRole('option')).toHaveLength(count);
        expect(screen.getByTestId('not-built-Onboarding')).toHaveTextContent('research and photo consent');
    });

    it('reads the selection where Storybook may move it, and keeps the rest of the address', () => {
        expect(readSelection({ search: '?path=/docs/x', hash: '#top&flow=a&step=3' })).toEqual({ flowId: 'a', step: 3 });
        const replaceState = vi.fn();
        writeSelection({ location: { pathname: '/', search: '?path=/docs/x&flow=a&step=3', hash: '' }, history: { replaceState } }, 'b', 1);
        expect(replaceState).toHaveBeenCalledWith(undefined, '', '/?path=/docs/x&flow=b&step=1');
    });

    it('names a step after its story, in sentence case', () => {
        const step = { screen: 'Sessions', state: 'ChooseACSV' };
        expect(stepName({}, step)).toBe('Choose ACSV');
        expect(stepName({ ChooseACSV: { name: 'Choose a CSV' } }, step)).toBe('Choose a CSV');
    });
});
