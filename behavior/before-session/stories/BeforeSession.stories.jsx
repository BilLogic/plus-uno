import React, { useState } from 'react';

import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import StudentsPage from '@/flows/toolkit/students/StudentsPage.jsx';
import HomePage from '@/flows/home/HomePage.jsx';
import AppFlow from '@/flows/app/AppFlow.jsx';
import ToDoSection from '@/flows/home/ToDoSection.jsx';
import TodayCard from '@/flows/home/TodayCard.jsx';
import { SESSIONS_DEFAULT_NOW, SESSIONS_PAGE, TUTOR } from '@/flows/toolkit/fixtures.js';
import * as home from '@/flows/home/fixtures.js';
import * as todayCards from '@/screens/home/home/TodayCard.stories.jsx';
import { JOURNEY_ASSIGNED, JOURNEY_LESSONS } from '@/flows/training/lessons/fixtures.js';

/**
 * The shipped screens with nothing pressing them: the shipped stories run a
 * `play` on load, which would move focus before a script does.
 *
 * A script sets `window.probe` before the page loads:
 *   props    props for the screen
 *   replies  per callback, how the "server" answers: { ms, fail }
 *   calendar Calendar sync's own two calls: { copyMs: [first, second…], copyFails, appleMs, appleOpens }
 * and reads `window.calls`, every callback in order. `window.setProps` changes
 * props later, the way another person's change would arrive, and
 * `window.SESSIONS_PAGE` is the data Sessions reads, for a row that another
 * tutor takes while it is on screen (change it, then call `setProps({})`).
 */
const HANDLERS = {
    sessions: ['onTakeSession', 'onUndoTake', 'onSignUp', 'onSlotFilled', 'onAddToCalendar', 'onCallOff', 'onWithdrawCallOff', 'onOpenSession', 'onStartReflection', 'onUpload', 'onOpenReflection', 'onInbox'],
    home: ['onOpenSession', 'onJoinZoom', 'onBackToSession', 'onSelectSession', 'onWriteReflection', 'onStartLesson', 'onTodoAction', 'onSeeAllSessions', 'onAllStudents', 'onMoreGroup', 'onNoticeAction', 'onDismissNotice', 'onRetry', 'onSeeAllClips', 'onSelectClip', 'onTakeFillIn', 'onSignUpSessions', 'onSeeInSessions', 'onContinueModule', 'onEditProfile', 'onOpenSlack', 'onMarkAllRead', 'onSelectSidebarItem', 'onClaimCertificate', 'onCopyCertificateLink', 'onDownloadCertificate', 'onAddCertificateToLinkedIn'],
    students: ['onOpenStudent', 'onStudentActions', 'onInbox'],
    app: ['onOpenSession', 'onJoinZoom', 'onSignOut', 'onInbox'],
};

const calls = [];
window.calls = calls;
const handlersOf = (kind) => Object.fromEntries((HANDLERS[kind] ?? []).map((name) => [name, (row, details) => {
    calls.push({ name, id: row?.id, details: details && !details.nativeEvent ? JSON.parse(JSON.stringify(details)) : undefined });
    const reply = window.probe?.replies?.[name];
    if (!reply) return undefined;
    return new Promise((resolve, reject) => {
        setTimeout(() => (reply.fail ? reject(new Error('Save failed')) : resolve()), reply.ms ?? 0);
    });
}]));

window.SESSIONS_PAGE = SESSIONS_PAGE;

const wait = (ms = 0) => new Promise((resolve) => { setTimeout(resolve, ms); });
const calendarSync = () => {
    const probe = window.probe?.calendar;
    if (!probe) return undefined;
    const times = [...(probe.copyMs ?? [])];
    return {
        copy: async () => {
            calls.push({ name: 'copy' });
            await wait(times.shift());
            if (probe.copyFails) throw new Error('Clipboard refused');
        },
        openApple: async () => {
            calls.push({ name: 'openApple' });
            await wait(probe.appleMs);
            return Boolean(probe.appleOpens);
        },
    };
};

const Live = ({ Part, kind, base }) => {
    const [props, setProps] = useState(() => ({ ...base, ...window.probe?.props }));
    const [handlers] = useState(() => ({ ...handlersOf(kind), ...(kind === 'sessions' && window.probe?.calendar ? { calendarSync: calendarSync() } : {}) }));
    window.setProps = (next) => setProps((now) => ({ ...now, ...next }));
    return <div style={{ blockSize: '100vh' }}><Part {...handlers} {...props} /></div>;
};

const story = (Part, kind, base = {}) => ({ render: () => <Live Part={Part} kind={kind} base={base} /> });

export default { title: 'Probe', parameters: { layout: 'fullscreen', browserFrame: 'none' } };

export const Sessions = story(SessionsPage, 'sessions', { now: SESSIONS_DEFAULT_NOW, defaultFormat: 'list' });
export const Students = story(StudentsPage, 'students');
export const Home = story(HomePage, 'home', { now: home.DEFAULT_NOW, session: home.HOME_SESSION_DEFAULT, account: TUTOR, lessonsLeft: 3 });
export const HomeLead = story(HomePage, 'home', { now: home.LEAD_DEFAULT_NOW, session: home.LEAD_HOME_SESSION, account: home.LEAD_ACCOUNT, isLead: true });
export const HomeNotice = story(HomePage, 'home', { now: home.DEFAULT_NOW, session: home.HOME_SESSION_DEFAULT, account: TUTOR, notice: 'fillin' });
export const HomeCertificate = story(HomePage, 'home', { now: home.DEFAULT_NOW, session: home.HOME_SESSION_DEFAULT, account: TUTOR, todoItems: home.CERTIFICATE_EARNED_TODO_ITEMS });
export const App = story(AppFlow, 'app', { initialSignedIn: true, lessons: JOURNEY_LESSONS, assigned: JOURNEY_ASSIGNED, reflectionsState: 'owed', inboxCount: 3 });
export const AppTwoSessions = story(AppFlow, 'app', { initialSignedIn: true, homeSession: todayCards.TwoSessionsToday.args.session, now: todayCards.TwoSessionsToday.args.now ?? home.DEFAULT_NOW });
export const ToDo = story(ToDoSection, 'home');
export const TwoSessions = story(TodayCard, 'home', todayCards.TwoSessionsToday.args);
