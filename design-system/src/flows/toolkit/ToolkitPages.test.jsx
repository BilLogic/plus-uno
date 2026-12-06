import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import ToolkitKeyFlows, { KEY_FLOWS } from './ToolkitKeyFlows.jsx';
import ToolkitOverview from './ToolkitOverview.jsx';

import { PartPageStory as DueBannerStory } from './reflections/DueBanner.stories.jsx';
import { PartPageStory as ChartsStory } from './reflections/Charts.stories.jsx';
import { PartPageStory as ReflectionsTableStory } from './reflections/ReflectionsTable.stories.jsx';
import { PartPageStory as NoShowStory } from './no-show/NoShowForm.stories.jsx';
import { PartPageStory as ReportStory } from './report/ReportForm.stories.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › ToolkitOverview', () => {
    it('renders the overview with screens, parts, and declared patterns', () => {
        render(<ToolkitOverview />);

        expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Screens' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Flow-local parts' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Patterns' })).toBeInTheDocument();

        // Canvas-only sentences removed from overview lede
        expect(screen.queryByText(/Every board is built from DS components/)).toBeNull();

        const screensSection = document.querySelector('section[aria-labelledby="heading-screens"]');
        expect(within(screensSection).getByText('Reflections')).toBeInTheDocument();
        expect(within(screensSection).getByText('Reflection')).toBeInTheDocument();
        expect(within(screensSection).getByText('No-show')).toBeInTheDocument();
        expect(within(screensSection).getByText('Report what happened')).toBeInTheDocument();

        const screenDescriptions = Array.from(screensSection.querySelectorAll('p')).map((p) => p.textContent);
        expect(screenDescriptions).toHaveLength(4);
        screenDescriptions.forEach((desc) => {
            expect(desc[0]).toBe(desc[0].toUpperCase());
            expect(desc).not.toMatch(/onOpen|onWriteReflection/);
            expect(desc).not.toMatch(/lives in memory/i);
        });

        const partsSection = document.querySelector('section[aria-labelledby="heading-parts"]');
        expect(within(partsSection).getByText('Due banner')).toBeInTheDocument();
        expect(within(partsSection).getByText('Charts')).toBeInTheDocument();
        expect(within(partsSection).getByText('Reflections table')).toBeInTheDocument();
        expect(within(partsSection).getByText('No-show')).toBeInTheDocument();
        expect(within(partsSection).getByText('Report what happened')).toBeInTheDocument();
    });
});

describe('Flows › Toolkit › ToolkitKeyFlows', () => {
    it('renders all key flows walks pointing at flow stories', () => {
        render(<ToolkitKeyFlows />);

        expect(screen.getByRole('heading', { level: 1, name: 'Key flows' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Walks' })).toBeInTheDocument();

        for (const flow of KEY_FLOWS) {
            expect(screen.getByText(flow.title)).toBeInTheDocument();
            expect(screen.getByText(flow.description)).toBeInTheDocument();
            const link = screen.getByRole('link', { name: `Open ${flow.title} in ${flow.linkText.replace(/Open in | →/g, '')}` });
            expect(link).toBeInTheDocument();
            expect(link).toHaveAttribute('href', `./?path=/story/${flow.storyId}`);
        }
    });
});

describe('Flows › Toolkit › Parts', () => {
    it('renders Due banner Part page with part, anatomy legend count, and rules count', () => {
        render(<DueBannerStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="due-banner"]')).toBeInTheDocument();
        expect(thePart.querySelector('[role="meter"]')).toBeInTheDocument();
        expect(thePart.querySelector('[data-testid="due-banner-meter-label"]')).toBeInTheDocument();

        const liveFrame = document.querySelector('[data-part-live]');
        expect(liveFrame).toHaveStyle({ display: 'block' });
        expect(liveFrame.firstElementChild).toHaveStyle({ width: '100%' });

        const legend = screen.getByRole('list', { name: 'Anatomy legend' });
        expect(within(legend).getAllByRole('listitem')).toHaveLength(6);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li')).toHaveLength(1);

        const propsTable = screen.getByTestId('part-properties');
        const rows = propsTable.querySelectorAll('tbody tr');
        const onWriteRow = Array.from(rows).find((r) => r.textContent.includes('onWriteReflection'));
        expect(onWriteRow.querySelectorAll('td')[2].textContent).toBe('—');
    });

    it('renders Charts Part page with part, anatomy legend count, and rules count', () => {
        render(<ChartsStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="charts-section"]')).toBeInTheDocument();

        const legend = screen.getByRole('list', { name: 'Anatomy legend' });
        expect(within(legend).getAllByRole('listitem')).toHaveLength(9);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li')).toHaveLength(2);
    });

    it('renders Reflections table Part page with part, anatomy legend count, and rules count', () => {
        render(<ReflectionsTableStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="reflections-table"]')).toBeInTheDocument();

        const legend = screen.getByRole('list', { name: 'Anatomy legend' });
        expect(within(legend).getAllByRole('listitem')).toHaveLength(7);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li')).toHaveLength(2);
    });

    it('renders No-show Part page with part, anatomy legend count, and rules count', () => {
        render(<NoShowStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="no-show-form"]')).toBeInTheDocument();

        const legend = screen.getByRole('list', { name: 'Anatomy legend' });
        expect(within(legend).getAllByRole('listitem')).toHaveLength(4);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li')).toHaveLength(3);

        const propsTable = screen.getByTestId('part-properties');
        const rows = propsTable.querySelectorAll('tbody tr');
        const sessionRow = Array.from(rows).find((r) => r.textContent.includes('session'));
        expect(sessionRow.querySelectorAll('td')[2].textContent).toBe('—');
    });

    it('renders Report what happened Part page with part, anatomy legend count, and rules count', () => {
        render(<ReportStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="report-form"]')).toBeInTheDocument();

        const legend = screen.getByRole('list', { name: 'Anatomy legend' });
        expect(within(legend).getAllByRole('listitem')).toHaveLength(5);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li')).toHaveLength(6);
    });
});
