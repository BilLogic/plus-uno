import { describe, expect, it } from 'vitest';
import { pageFor } from './pageFor';

describe('pageFor: the browser bar names the page a story shows', () => {
    it.each([
        ['Screens/Login/Overview', 'Login', '/login'],
        ['Screens/Login/Before you start', 'Before you start', '/login/before-you-start'],
        ['Screens/Home/Overview', 'Home', '/app/home'],
        ['Screens/Toolkit/Sessions/Overview', 'Sessions', '/app/sessions'],
        ['Screens/Toolkit/Reflections/Overview', 'Reflections', '/app/reflections'],
        ['Screens/Toolkit/Reflections/Report what happened', 'Report what happened', '/app/reflections/report-what-happened'],
        ['Screens/Training/Lessons/Detail', 'Lessons', '/app/lessons'],
        ['Screens/Admin/Tutors/Overview', 'Tutors', '/app/admin/tutors'],
        ['Screens/Admin/Sessions/Overview', 'Sessions', '/app/admin/sessions'],
    ])('reads %s as %s at %s', (storyTitle, title, path) => {
        expect(pageFor(storyTitle)).toEqual({ title, path });
    });

    it('falls back to the app itself for a story with no known page', () => {
        for (const storyTitle of ['Components/Containers/Frame', 'Flows/Onboarding/Employment & Access/Journey', 'Screens', 'Screens/Overview', '', undefined]) {
            expect(pageFor(storyTitle), String(storyTitle)).toEqual({ title: '', path: '/app' });
        }
    });

    it('lets parameters.browserPage override the name, the path or both', () => {
        const storyTitle = 'Screens/Admin/Tutors/Detail';
        expect(pageFor(storyTitle, { browserPage: { title: 'Ada Park' } })).toEqual({ title: 'Ada Park', path: '/app/admin/tutors' });
        expect(pageFor(storyTitle, { browserPage: { path: '/app/admin/tutors/ada-park' } })).toEqual({ title: 'Tutors', path: '/app/admin/tutors/ada-park' });
        expect(pageFor('Components/Containers/Frame', { browserPage: { title: 'Students', path: '/app/students' } })).toEqual({ title: 'Students', path: '/app/students' });
    });
});
