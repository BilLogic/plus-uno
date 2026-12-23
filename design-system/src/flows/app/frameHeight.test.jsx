import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import AppFlow from './AppFlow.jsx';
import SessionsPage from '../admin/sessions/SessionsPage.jsx';
import TutorsFlow from '../admin/tutors/TutorsFlow.jsx';
import HomePage from '../home/HomePage.jsx';
import SupervisorHomePage from '../home/SupervisorHomePage.jsx';
import LessonsFlow from '../training/lessons/LessonsFlow.jsx';
import OnboardingFlow from '../training/onboarding/OnboardingFlow.jsx';

afterEach(cleanup);

/**
 * A Frame takes its parent's height and scrolls its Page area. One wrapper
 * around it with no height lets the Frame grow as tall as its page: the window
 * then scrolls, and the Sidebar goes with it.
 */
describe('Every wrapper around a Frame passes on the window\'s height', () => {
    it.each([
        ['the connected app', <AppFlow initialSignedIn hasAccepted initialArea="home" />],
        ['Home', <HomePage />],
        ['Home as a supervisor', <SupervisorHomePage />],
        ['Lessons', <LessonsFlow />],
        ['Onboarding', <OnboardingFlow />],
        ['Sessions as a supervisor', <SessionsPage />],
        ['Tutors as a supervisor', <TutorsFlow />],
    ])('%s', (_name, app) => {
        const { container } = render(app);
        const frame = container.querySelector('.plus-frame');
        expect(frame).not.toBeNull();
        const wrappers = [];
        for (let node = frame.parentElement; node !== container; node = node.parentElement) wrappers.push(node);
        expect(wrappers.length).toBeGreaterThan(0);
        expect(wrappers.map((node) => node.style.getPropertyValue('block-size'))).toEqual(wrappers.map(() => '100%'));
    });
});
