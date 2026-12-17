import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import ToolkitKeyFlows, { KEY_FLOWS } from './ToolkitKeyFlows.jsx';
import ToolkitOverview from './ToolkitOverview.jsx';

import { ANATOMY as DueBannerAnatomy, PartPageStory as DueBannerStory } from '@/screens/toolkit/reflections/ReflectionDueCard.stories.jsx';
import { ANATOMY as ChartsAnatomy, PartPageStory as ChartsStory } from '@/screens/toolkit/reflections/ReflectionChartsCard.stories.jsx';
import { ANATOMY as ReflectionsTableAnatomy, PartPageStory as ReflectionsTableStory } from '@/screens/toolkit/reflections/ReflectionsTable.stories.jsx';
import { ANATOMY as SessionsListAnatomy, PartPageStory as SessionsListStory } from '@/screens/toolkit/sessions/SessionsTable.stories.jsx';
import { ANATOMY as NoShowAnatomy, PartPageStory as NoShowStory } from '@/screens/toolkit/no-show/NoShowModal.stories.jsx';
import { ANATOMY as ReportAnatomy, PartPageStory as ReportStory } from '@/screens/toolkit/report-what-happened/ReportCard.stories.jsx';
import { ANATOMY as SessionInfoAnatomy, PartPageStory as SessionInfoStory } from '@/screens/toolkit/reflection/SessionInfoCard.stories.jsx';
import { ANATOMY as RecordingUploadAnatomy, PartPageStory as RecordingUploadStory } from '@/screens/toolkit/reflection/RecordingUploadSection.stories.jsx';
import { ANATOMY as StudentQuestionsAnatomy, PartPageStory as StudentQuestionsStory } from '@/screens/toolkit/reflection/StudentQuestionsSection.stories.jsx';
import { ANATOMY as NoteCleanupAnatomy, PartPageStory as NoteCleanupStory } from '@/screens/toolkit/reflection/NoteCleanup.stories.jsx';
import { ANATOMY as AIFollowUpAnatomy, PartPageStory as AIFollowUpStory } from '@/screens/toolkit/reflection/AIFollowUp.stories.jsx';
import { ANATOMY as WholeSessionAnatomy, PartPageStory as WholeSessionStory } from '@/screens/toolkit/reflection/WholeSessionSection.stories.jsx';
import { ANATOMY as FormFeedbackAnatomy, PartPageStory as FormFeedbackStory } from '@/screens/toolkit/reflection/FormFeedbackSection.stories.jsx';
import { ANATOMY as RosterRecapAnatomy, PartPageStory as RosterRecapStory } from '@/screens/toolkit/reflection/RosterRecapSection.stories.jsx';
import { ANATOMY as SubmittedConfirmationAnatomy, PartPageStory as SubmittedConfirmationStory } from '@/screens/toolkit/reflection/SubmittedModal.stories.jsx';
import { ANATOMY as StudentsListAnatomy, PartPageStory as StudentsListStory } from '@/screens/toolkit/students/StudentsTable.stories.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const assertAnatomySelectors = (anatomy) => {
    expect(anatomy.length).toBeGreaterThan(0);
    for (const item of anatomy) {
        expect(item.label).toBeTruthy();
        expect(item.selector).toBeTruthy();
        const el = document.querySelector(item.selector);
        expect(el, `Expected selector "${item.selector}" for "${item.label}" to find an element`).toBeInTheDocument();
    }
};

describe('Flows › Toolkit › ToolkitOverview', () => {
    it('renders the overview with screens, parts, and declared patterns', () => {
        render(<ToolkitOverview />);

        expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Screens' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Flow-local parts' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Patterns' })).toBeInTheDocument();

        expect(screen.queryByText(/Every board is built from DS components/)).toBeNull();

        const screensSection = document.querySelector('section[aria-labelledby="heading-screens"]');
        const screenNames = Array.from(screensSection.querySelectorAll('h3')).map((h) => h.textContent);
        expect(screenNames[0]).toBe('Sessions');
        expect(within(screensSection).getByText('Reflections')).toBeInTheDocument();
        expect(within(screensSection).getByText('Reflection')).toBeInTheDocument();
        expect(within(screensSection).getByText('No-show')).toBeInTheDocument();
        expect(within(screensSection).getByText('Report what happened')).toBeInTheDocument();
        expect(within(screensSection).getByText('Students')).toBeInTheDocument();
        expect(screenNames[1]).toBe('Session view');

        const screenDescriptions = Array.from(screensSection.querySelectorAll('p')).map((p) => p.textContent);
        expect(screenDescriptions).toHaveLength(7);
        screenDescriptions.forEach((desc) => {
            expect(desc[0]).toBe(desc[0].toUpperCase());
            expect(desc).not.toMatch(/onOpen|onWriteReflection/);
            expect(desc).not.toMatch(/lives in memory/i);
        });

        const partsSection = document.querySelector('section[aria-labelledby="heading-parts"]');
        expect(within(partsSection).getByText('Reflection due card')).toBeInTheDocument();
        expect(within(partsSection).getByText('Reflection charts card')).toBeInTheDocument();
        expect(within(partsSection).getByText('Reflections table')).toBeInTheDocument();
        expect(within(partsSection).getByText('Sessions table')).toBeInTheDocument();
        expect(within(partsSection).getByText('No-show modal')).toBeInTheDocument();
        expect(within(partsSection).getByText('Report card')).toBeInTheDocument();
        expect(within(partsSection).getByText('Session info card')).toBeInTheDocument();
        expect(within(partsSection).getByText('Recording upload section')).toBeInTheDocument();
        expect(within(partsSection).getByText('Student questions section')).toBeInTheDocument();
        expect(within(partsSection).getByText('AI note cleanup')).toBeInTheDocument();
        expect(within(partsSection).getByText('AI question block')).toBeInTheDocument();
        expect(within(partsSection).getByText('Whole session section')).toBeInTheDocument();
        expect(within(partsSection).getByText('Form feedback section')).toBeInTheDocument();
        expect(within(partsSection).getByText('Roster recap section')).toBeInTheDocument();
        expect(within(partsSection).getByText('Submitted modal')).toBeInTheDocument();
    });

    const EXPECTED_PARTS = [
        'Reflection due card',
        'Reflection charts card',
        'Reflections table',
        'Sessions table',
        'No-show modal',
        'Report card',
        'Session info card',
        'Recording upload section',
        'Student questions section',
        'AI note cleanup',
        'AI question block',
        'Whole session section',
        'Form feedback section',
        'Roster recap section',
        'Submitted modal',
        'Students table',
    ];

    it('lists every flow-local part in the Toolkit flow', () => {
        render(<ToolkitOverview />);
        const partsSection = document.querySelector('section[aria-labelledby="heading-parts"]');
        EXPECTED_PARTS.forEach((partName) => {
            expect(within(partsSection).getByText(partName)).toBeInTheDocument();
        });
        expect(within(partsSection).queryByText('Students paging'), 'the table pages the Students list itself').toBeNull();
    });
});

describe('Flows › Toolkit › ToolkitKeyFlows', () => {
    it('renders all key flows walks pointing at flow stories', () => {
        render(<ToolkitKeyFlows />);

        expect(screen.getByRole('heading', { level: 1, name: 'Key flows' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Walks' })).toBeInTheDocument();

        for (const flow of KEY_FLOWS) {
            expect(screen.getByText(flow.title)).toBeInTheDocument();
            // Two walks can open in the same Flow, so the link is the one with this walk's story.
            const links = screen.getAllByRole('link', { name: `Open walk in ${flow.linkText.replace(/Open in | →/g, '')}` });
            expect(links.map((link) => link.getAttribute('href'))).toContain(`./?path=/story/${flow.storyId}`);
        }
    });

    it('walks the session view from the board: running a session, its first step', () => {
        render(<ToolkitKeyFlows />);
        expect(screen.getByText('As a tutor, I want to prepare in Zoom, mark attendance and engagement, write notes, and run goal check-ins so that my session data carries into Reflect.')).toBeInTheDocument();
        expect(screen.queryByText(/Report an issue/)).toBeNull();
        expect(screen.getByRole('link', { name: 'Open walk in Session view' })).toHaveAttribute('href', './?path=/story/screens-toolkit-session-view-states--whole-flow');
    });

    it('links to Sessions Flow pages: five pre-session flows', () => {
        render(<ToolkitKeyFlows />);
        expect(screen.getByRole('link', { name: 'Pick up a fill-in' })).toHaveAttribute(
            'href',
            './?path=/docs/flows-pre-session-pick-up-a-fill-in--docs',
        );
        expect(screen.getByRole('link', { name: 'Sign up for a weekly slot' })).toHaveAttribute(
            'href',
            './?path=/docs/flows-pre-session-sign-up-for-a-weekly-slot--docs',
        );
        expect(screen.getByRole('link', { name: 'Call off a session' })).toHaveAttribute(
            'href',
            './?path=/docs/flows-pre-session-call-off-a-session--docs',
        );
        expect(screen.getByRole('link', { name: 'Ask for a swap' })).toHaveAttribute(
            'href',
            './?path=/docs/flows-pre-session-ask-for-a-swap--docs',
        );
        expect(screen.getByRole('link', { name: 'Sync sessions to my calendar' })).toHaveAttribute(
            'href',
            './?path=/docs/flows-pre-session-sync-sessions-to-my-calendar--docs',
        );
    });
});

describe('Flows › Toolkit › Parts', () => {
    it('renders Due banner Part page and all anatomy selectors resolve', () => {
        render(<DueBannerStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="due-banner"]')).toBeInTheDocument();
        expect(thePart.querySelector('[role="meter"]')).toBeInTheDocument();
        expect(thePart.querySelector('[data-testid="due-banner-meter-label"]')).toBeInTheDocument();

        const liveFrame = document.querySelector('[data-part-live]');
        expect(liveFrame).toHaveStyle({ display: 'block' });
        expect(liveFrame.firstElementChild).toHaveStyle({ width: '100%' });

        assertAnatomySelectors(DueBannerAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);

        const propsTable = screen.getByTestId('part-properties');
        const rows = propsTable.querySelectorAll('tbody tr');
        const onWriteRow = Array.from(rows).find((r) => r.textContent.includes('onWriteReflection'));
        expect(onWriteRow.querySelectorAll('td')[2].textContent).toBe('—');
    });

    it('renders Charts Part page and all anatomy selectors resolve', () => {
        render(<ChartsStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="charts-section"]')).toBeInTheDocument();

        assertAnatomySelectors(ChartsAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('renders Reflections table Part page and all anatomy selectors resolve', () => {
        render(<ReflectionsTableStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="reflections-table"]')).toBeInTheDocument();

        assertAnatomySelectors(ReflectionsTableAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('renders Sessions list Part page and all anatomy selectors resolve', () => {
        render(<SessionsListStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="sessions-open"]')).toBeInTheDocument();

        assertAnatomySelectors(SessionsListAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('renders No-show Part page and all anatomy selectors resolve', () => {
        render(<NoShowStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="no-show-form"]')).toBeInTheDocument();

        assertAnatomySelectors(NoShowAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);

        const propsTable = screen.getByTestId('part-properties');
        const rows = propsTable.querySelectorAll('tbody tr');
        const sessionRow = Array.from(rows).find((r) => r.textContent.includes('session'));
        expect(sessionRow.querySelectorAll('td')[2].textContent).toBe('—');
    });

    it('renders Report what happened Part page and all anatomy selectors resolve', () => {
        render(<ReportStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="report-form"]')).toBeInTheDocument();

        assertAnatomySelectors(ReportAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('renders Session information Part page and all anatomy selectors resolve', () => {
        render(<SessionInfoStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="session-info-section"]')).toBeInTheDocument();

        assertAnatomySelectors(SessionInfoAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('renders Recording upload Part page and all anatomy selectors resolve', () => {
        render(<RecordingUploadStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="recording-upload"]')).toBeInTheDocument();

        assertAnatomySelectors(RecordingUploadAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('renders Student questions Part page and all anatomy selectors resolve', () => {
        render(<StudentQuestionsStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="student-questions-item"]')).toBeInTheDocument();

        assertAnatomySelectors(StudentQuestionsAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('renders AI note cleanup Part page and all anatomy selectors resolve', () => {
        render(<NoteCleanupStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('.plus-ai-note')).toBeInTheDocument();
        expect(within(thePart).getByText('Core component')).toBeInTheDocument();

        assertAnatomySelectors(NoteCleanupAnatomy);

        const builtFromSection = document.querySelector('section[aria-labelledby="heading-built-from"]');
        expect(within(builtFromSection).getByText('AiNoteCleanup')).toBeInTheDocument();

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('renders AI follow-up question Part page and all anatomy selectors resolve', () => {
        render(<AIFollowUpStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('.plus-ai-question')).toBeInTheDocument();
        expect(within(thePart).getByText('Core component')).toBeInTheDocument();

        assertAnatomySelectors(AIFollowUpAnatomy);

        const builtFromSection = document.querySelector('section[aria-labelledby="heading-built-from"]');
        expect(within(builtFromSection).getByText('AiQuestionBlock')).toBeInTheDocument();

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(within(rulesSection).getByText('No rules declared')).toBeInTheDocument();
    });

    it('renders Whole session questions Part page and all anatomy selectors resolve', () => {
        render(<WholeSessionStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="whole-session-section"]')).toBeInTheDocument();

        assertAnatomySelectors(WholeSessionAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('renders Form feedback Part page and all anatomy selectors resolve', () => {
        render(<FormFeedbackStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="form-feedback-section"]')).toBeInTheDocument();

        assertAnatomySelectors(FormFeedbackAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('renders Roster changes you sent Part page and all anatomy selectors resolve', () => {
        render(<RosterRecapStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="roster-recap-section"]')).toBeInTheDocument();

        assertAnatomySelectors(RosterRecapAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(within(rulesSection).getByText('No rules declared')).toBeInTheDocument();
    });

    it('renders Submitted modal Part page and all anatomy selectors resolve', () => {
        render(<SubmittedConfirmationStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[role="dialog"]')).toBeInTheDocument();

        assertAnatomySelectors(SubmittedConfirmationAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('renders Students list Part page and all anatomy selectors resolve', () => {
        render(<StudentsListStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="students-list"]')).toBeInTheDocument();

        assertAnatomySelectors(StudentsListAnatomy);

        const rulesSection = document.querySelector('section[aria-labelledby="heading-rules"]');
        expect(rulesSection.querySelectorAll('li').length).toBeGreaterThan(0);
    });
});
