import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ANATOMY as DueBannerAnatomy, PartPageStory as DueBannerStory } from '@/screens/toolkit/reflections/ReflectionDueCard.stories.jsx';
import ReflectionDueCard from '@/flows/toolkit/reflections/ReflectionDueCard.jsx';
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

/** The page draws the part several times: each copy's fields keep their own labels. */
const expectEveryBoxNamed = () => {
    const boxes = screen.getAllByRole('textbox');
    expect(boxes.length).toBeGreaterThan(2);
    for (const box of boxes) expect(box).toHaveAccessibleName();
};

describe('Flows › Toolkit › Parts', () => {
    it('renders Due banner Part page and all anatomy selectors resolve', () => {
        render(<DueBannerStory.render />);

        const thePart = document.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(thePart.querySelector('[data-testid="due-banner"]')).toBeInTheDocument();
        const meter = thePart.querySelector('[role="meter"]');
        expect(meter).toBeInTheDocument();
        expect(meter).toHaveClass('plus-progressbar');
        expect(within(thePart).getByRole('meter', { name: 'Written within 24 hours' })).toBe(meter);
        expect(meter).toHaveAttribute('aria-valuetext', '4 of 8');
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
        expect(onWriteRow.querySelectorAll('td')[2].textContent).toContain('Handler called when the "Write reflection"');
    });

    it('renders Due banner on-time meter with 0 of 0 without dividing by zero or NaN', () => {
        render(
            <ReflectionDueCard
                owedCount={0}
                onTime={{ written: 0, of: 0 }}
            />,
        );
        const meter = screen.getByRole('meter', { name: 'Written within 24 hours' });
        expect(meter).toHaveClass('plus-progressbar');
        expect(meter).toHaveAttribute('aria-valuenow', '0');
        expect(meter).toHaveAttribute('aria-valuemax', '1');
        expect(meter).toHaveAttribute('aria-valuetext', '0 of 0');
        expect(meter.querySelector('.plus-progressbar-fill').style.width).toBe('0%');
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
        expect(sessionRow.querySelectorAll('td')[2].textContent).toContain('The session the tutor was not marked');
    });

    it('renders Report what happened Part page and all anatomy selectors resolve', () => {
        render(<ReportStory.render />);
        expectEveryBoxNamed();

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
        expectEveryBoxNamed();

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
