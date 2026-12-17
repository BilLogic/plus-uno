import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import ToolkitOverview, {
    TOOLKIT_BLUEPRINT_SCENARIOS,
    TOOLKIT_FLOWS,
    TOOLKIT_ROLES,
} from '@/screens/toolkit/ToolkitOverview.jsx';
import { TOOLKIT_SCREENS } from '@/storybook-docs/flow-parts/toolkitScreens.js';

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

/** Verifies every anatomy selector resolves to a rendered DOM element. */
const assertAnatomySelectors = (anatomy) => {
    expect(anatomy.length).toBeGreaterThan(0);
    for (const item of anatomy) {
        expect(item.label).toBeTruthy();
        expect(item.selector).toBeTruthy();
        const el = document.querySelector(item.selector);
        expect(el, `Expected selector "${item.selector}" for "${item.label}" to find an element`).toBeInTheDocument();
    }
};

describe('Screens › Toolkit › Overview', () => {
    it('renders purpose, roles, blueprint scenarios, flows table, and screens table', () => {
        render(<ToolkitOverview />);

        expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Roles' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Blueprint scenarios' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Screens' })).toBeInTheDocument();

        expect(screen.getByText(/Toolkit is where tutors and lead tutors manage their sessions, students, reflections, and coaching/)).toBeInTheDocument();
        expect(screen.queryByText(/Feedback delivers the tutor's two-week wrap/)).toBeNull();
        expect(screen.queryByText(/On Sessions they see/)).toBeNull();
        expect(screen.queryByText(/Every board is built from DS components/)).toBeNull();

        const rolesSection = document.querySelector('section[aria-labelledby="heading-roles"]');
        for (const role of TOOLKIT_ROLES) {
            expect(within(rolesSection).getByText(role)).toBeInTheDocument();
        }

        const scenariosSection = document.querySelector('section[aria-labelledby="heading-blueprint-scenarios"]');
        for (const scenario of TOOLKIT_BLUEPRINT_SCENARIOS) {
            expect(within(scenariosSection).getByText(scenario)).toBeInTheDocument();
        }
    });

    it('lists every Toolkit Screen in order with a link to its Screens/Toolkit docs page', () => {
        render(<ToolkitOverview />);
        const screensSection = document.querySelector('section[aria-labelledby="heading-screens"]');
        const rows = Array.from(screensSection.querySelectorAll('tbody tr'));
        expect(rows).toHaveLength(TOOLKIT_SCREENS.length);
        expect(rows.map((r) => r.querySelector('td').textContent)).toEqual([
            'Sessions',
            'Session view',
            'Reflection',
            'No-show',
            'Report what happened',
            'Reflections',
            'Students',
            'Feedback',
        ]);

        for (const s of TOOLKIT_SCREENS) {
            const link = within(screensSection).getByRole('link', { name: `Screens › Toolkit › ${s.name}` });
            expect(link).toHaveAttribute('href', `./?path=/docs/${s.docsId}`);
        }
    });

    it('lists all 41 Toolkit Flows across Pre-session, In-session, and Post-session with links', () => {
        render(<ToolkitOverview />);
        const flowsSection = document.querySelector('section[aria-labelledby="heading-flows"]');
        const rows = Array.from(flowsSection.querySelectorAll('tbody tr'));
        expect(rows).toHaveLength(41);
        expect(TOOLKIT_FLOWS).toHaveLength(41);

        for (const flow of TOOLKIT_FLOWS) {
            const link = within(flowsSection).getByRole('link', {
                name: `Flows › ${flow.phase} › ${flow.name}`,
            });
            expect(link).toHaveAttribute('href', `./?path=/docs/${flow.docsId}`);
        }
    });

    it('links to the five original Pre-session Sessions Flow pages', () => {
        render(<ToolkitOverview />);
        const flowsSection = document.querySelector('section[aria-labelledby="heading-flows"]');
        expect(within(flowsSection).getByRole('link', { name: 'Flows › Pre-session › Pick up a fill-in' })).toHaveAttribute(
            'href',
            './?path=/docs/flows-pre-session-pick-up-a-fill-in--docs',
        );
        expect(within(flowsSection).getByRole('link', { name: 'Flows › Pre-session › Sign up for a weekly slot' })).toHaveAttribute(
            'href',
            './?path=/docs/flows-pre-session-sign-up-for-a-weekly-slot--docs',
        );
        expect(within(flowsSection).getByRole('link', { name: 'Flows › Pre-session › Call off a session' })).toHaveAttribute(
            'href',
            './?path=/docs/flows-pre-session-call-off-a-session--docs',
        );
        expect(within(flowsSection).getByRole('link', { name: 'Flows › Pre-session › Ask for a swap' })).toHaveAttribute(
            'href',
            './?path=/docs/flows-pre-session-ask-for-a-swap--docs',
        );
        expect(within(flowsSection).getByRole('link', { name: 'Flows › Pre-session › Sync sessions to my calendar' })).toHaveAttribute(
            'href',
            './?path=/docs/flows-pre-session-sync-sessions-to-my-calendar--docs',
        );
    });

    it('covers Pre-session, In-session, and Post-session counts matching the Toolkit flow map', () => {
        const countByPhase = (phase) => TOOLKIT_FLOWS.filter((f) => f.phase === phase).length;
        expect(countByPhase('Pre-session')).toBe(12);
        expect(countByPhase('In-session')).toBe(13);
        expect(countByPhase('Post-session')).toBe(16);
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
