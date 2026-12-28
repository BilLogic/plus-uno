/**
 * A load that fails is never announced as loaded. Every page or part that
 * announces its load is listed here; a new one fails the last test until it is.
 */
import React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { announce } from '@ui-sdk/core';

import { ClipPageBody } from '../training/clips/ClipPage.jsx';
import { clipContentOf, OPEN_CLIP_ID } from '../training/clips/clipFixtures.js';
import { SuggestClipBody } from '../training/clips/SuggestClipFlow.jsx';
import { LessonViewBody } from '../training/lessons/LessonView.jsx';
import { DRAWN_LESSON, DRAWN_QUESTION } from '../training/lessons/lessonFixtures.js';
import { HELPING_STUDENTS } from '../training/onboarding/moduleFixtures.js';
import { OnboardingModuleViewBody } from '../training/onboarding/OnboardingModuleView.jsx';
import ClipLibrarySection from '../training/clips/ClipLibrarySection.jsx';
import { LessonsPageBody } from '../training/lessons/LessonsPage.jsx';
import FeedbackPage from '../toolkit/feedback/FeedbackPage.jsx';
import ReflectionsPage from '../toolkit/reflections/ReflectionsPage.jsx';
import StudentTable from '../toolkit/session/StudentTable.jsx';

// A page whose status leaves with the skeleton speaks through ui-sdk's `announce`.
vi.mock('@ui-sdk/core', async (original) => ({ ...(await original()), announce: vi.fn() }));

afterEach(() => {
    cleanup();
    vi.mocked(announce).mockClear();
});

const byStatus = (Part) => (status) => <Part status={status} />;
const byState = (Page, ready) => (status) => <Page state={status === 'ready' ? ready : status} />;

const CASES = {
    'training/clips/ClipLibrarySection.jsx': byStatus(ClipLibrarySection),
    'training/clips/ClipPage.jsx': (status) => <ClipPageBody clip={clipContentOf(OPEN_CLIP_ID)} status={status} />,
    'training/clips/SuggestClipFlow.jsx': byStatus(SuggestClipBody),
    'training/lessons/LessonView.jsx': (status) => <LessonViewBody lesson={DRAWN_LESSON} question={DRAWN_QUESTION} status={status} />,
    'training/onboarding/OnboardingModuleView.jsx': (status) => <OnboardingModuleViewBody module={HELPING_STUDENTS} status={status} />,
    'training/lessons/LessonsPage.jsx': byStatus(LessonsPageBody),
    'toolkit/feedback/FeedbackPage.jsx': byState(FeedbackPage, 'current'),
    'toolkit/reflections/ReflectionsPage.jsx': byState(ReflectionsPage, 'owed'),
    'toolkit/session/StudentTable.jsx': byStatus(StudentTable),
};

/** Announce a load but cannot fail: neither takes an error state. */
const NO_ERROR_STATE = ['training/onboarding/OnboardingPage.jsx', 'toolkit/students/StudentsTable.jsx'];

const said = () => [...screen.queryAllByRole('status').map((node) => node.textContent), ...vi.mocked(announce).mock.calls.map(([words]) => words)].join(' ');
const settle = () => act(async () => {});

describe.each(Object.entries(CASES))('%s', (file, at) => {
    it('says it loaded after loading', async () => {
        const view = render(at('loading'));
        await settle();
        view.rerender(at('ready'));
        await settle();
        expect(said()).toMatch(/\bloaded\b/i);
    });

    it('does not say it loaded when the load fails', async () => {
        const view = render(at('loading'));
        await settle();
        view.rerender(at('error'));
        await settle();
        expect(screen.queryAllByRole('alert').length).toBeGreaterThan(0);
        expect(said()).not.toMatch(/\bloaded\b/i);
    });
});

it('lists every file that announces a load', () => {
    const sources = import.meta.glob(['../**/*.jsx', '!../**/*.test.jsx', '!../**/*.stories.jsx'], { eager: true, query: '?raw', import: 'default' });
    const announcing = Object.entries(sources)
        .filter(([, source]) => /<LoadStatus[\s/>]|useAnnounceLoaded\(/.test(source))
        .map(([path]) => path.replace(/^\.\.\//, ''));
    expect(announcing.sort()).toEqual([...Object.keys(CASES), ...NO_ERROR_STATE].sort());
});
