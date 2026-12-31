import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import FlowsOverview, { stepName } from '@/flows/FlowsOverview.jsx';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';
import { readSelection, writeSelection } from '@/flows/flowAddress.js';
import { ALL_FLOWS, scenariosOf } from '@/flows/flowRecords.js';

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
        expect(screen.getByRole('treeitem', { name: 'Call off a session' })).toHaveAttribute('aria-selected', 'true');
        await vi.waitFor(() => expect(frame()).toBe('screens-toolkit-sessions-overview--call-off-form'), { timeout: 20000 });
        expect(document.querySelectorAll('[data-scaled-screen-frame]')).toHaveLength(1);
        expect(screen.getByText(FLOW.steps[1].text)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Open the Flow' })).toHaveAttribute('href', `./?path=/docs/${FLOW.docsId}`);

        fireEvent.click(screen.getByRole('button', { name: /^3/ }));
        await vi.waitFor(() => expect(frame()).toBe('screens-toolkit-sessions-overview--call-off-sent'));
        expect(window.location.search).toBe(`?path=/docs/flows-overview--docs&flow=${FLOW.id}&step=3`);
    }, 30000);

    it('opens the branches that hold a variant or exception the address names', () => {
        const other = ALL_FLOWS.find((f) => f.kind !== 'Happy path'
            && ALL_FLOWS.some((h) => h.phase === f.phase && h.scenario === f.scenario && h.kind === 'Happy path'));
        window.history.replaceState(null, '', `/?path=/docs/flows-overview--docs&flow=${other.id}&step=1`);
        render(<FlowsOverview />);
        expect(screen.getByRole('treeitem', { name: other.scenario })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('treeitem', { name: 'Variants and exceptions' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('treeitem', { name: other.name })).toHaveAttribute('aria-selected', 'true');
    });

    it('keeps one scenario open at a time and names the Flows not built', () => {
        window.history.replaceState(null, '', '/');
        render(<FlowsOverview />);
        fireEvent.click(screen.getByRole('tab', { name: 'Onboarding' }));
        const [first, second] = scenariosOf('Onboarding');
        const branch = (scenario) => screen.getByRole('treeitem', { name: scenario.name });
        expect(branch(first)).toHaveAttribute('aria-expanded', 'true');
        fireEvent.click(screen.getByText(second.name));
        expect(branch(second)).toHaveAttribute('aria-expanded', 'true');
        expect(branch(first)).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByTestId('not-built-Onboarding')).toHaveTextContent('research and photo consent');
    });

    it('shows "Done when" with the last step only', () => {
        render(<FlowsOverview />);
        expect(screen.queryByText('Done when:')).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /^3/ }));
        expect(screen.getByText('Done when:')).toBeInTheDocument();
    });

    it('brings the Flow into view only where it sits under the list', async () => {
        const scrolled = vi.fn();
        const top = vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function offsetTop() {
            return this.classList.contains('flows-overview__view') ? 600 : 0;
        });
        const before = Element.prototype.scrollIntoView;
        Element.prototype.scrollIntoView = function scrollIntoView() { scrolled(this.className); };
        try {
            render(<FlowsOverview />);
            await vi.waitFor(() => expect(scrolled).toHaveBeenCalledWith('flows-overview__view'));
            scrolled.mockClear();
            top.mockReturnValue(0);
            fireEvent.click(screen.getByRole('treeitem', { name: 'Call off a session' }));
            await new Promise((resolve) => { requestAnimationFrame(resolve); });
            expect(scrolled).not.toHaveBeenCalled();
        } finally {
            top.mockRestore();
            Element.prototype.scrollIntoView = before;
        }
    });

    it('says "Done when" once, also before a quoted name', () => {
        expect(doneWhenLine('Done when "I did not record" is on.')).toBe('"I did not record" is on.');
        expect(doneWhenLine('Done when the Flag appears.')).toBe('The Flag appears.');
    });

    it('gives every step of a Flow its own name', async () => {
        const stories = import.meta.glob('../flows/*/*.stories.jsx');
        const namesByFlow = {};
        for (const load of Object.values(stories)) {
            const props = (await load()).default.parameters?.docs?.page?.()?.props;
            if (props?.flow) namesByFlow[props.flow.id] = props.screenStories;
        }
        const repeated = ALL_FLOWS.filter((flow) => {
            const names = flow.steps.map((step) => stepName(namesByFlow[flow.id], step));
            return new Set(names).size !== names.length;
        });
        expect(repeated.map((flow) => flow.id)).toEqual([]);
    }, 60000);

    it('reads the selection where Storybook may move it, and keeps the rest of the address', () => {
        expect(readSelection({ search: '?path=/docs/flows-overview--docs', hash: '#top&flow=a&step=3' })).toEqual({ flowId: 'a', step: 3 });
        const replaceState = vi.fn();
        writeSelection({ location: { pathname: '/', search: '?path=/docs/flows-overview--docs&flow=a&step=3', hash: '' }, history: { replaceState } }, 'b', 1);
        expect(replaceState).toHaveBeenCalledWith(undefined, '', '/?path=/docs/flows-overview--docs&flow=b&step=1');
    });

    it('names a step after its story, in sentence case', () => {
        const step = { screen: 'Sessions', state: 'ChooseACSV' };
        expect(stepName({}, step)).toBe('Choose ACSV');
        expect(stepName({ ChooseACSV: { name: 'Choose a CSV' } }, step)).toBe('Choose a CSV');
    });
});
