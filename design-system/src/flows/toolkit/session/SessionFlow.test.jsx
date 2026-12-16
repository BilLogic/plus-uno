import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GET_READY_TIPS, REFLECTION_SESSION, sessionViewOf, TODAYS_SESSIONS } from '../fixtures.js';
import SessionFlow, { FLOW_PATTERNS, SessionFlowBody } from './SessionFlow.jsx';

/**
 * The session view as a tutor drives it: the stages in the Sidebar and the
 * footer, the session switcher, the More menu's Request lead tutor and the
 * way out. Reflect is the Reflection flow's own body; its steps are tested
 * in its own files.
 */
afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const renderFlow = (props = {}) => render(
    <div style={{ blockSize: '100vh' }}>
        <SessionFlow {...props} />
    </div>
);

const nav = () => screen.getByRole('navigation', { name: 'Main' });
const stages = () => within(nav()).getByRole('list', { name: 'Session stages' });
const stage = (name) => within(stages()).getByRole('button', { name: new RegExp(`^${name}`) });
const footer = () => screen.getByRole('group', { name: 'Session stages' });
const title = (name) => screen.findByRole('heading', { level: 1, name });

describe('Flows › Toolkit › Session view', () => {
    it('declares its patterns', () => {
        expect(FLOW_PATTERNS).toEqual(expect.arrayContaining(['Navigation', 'Common actions']));
    });

    it('opens on Get ready with Back to Sessions, the switcher and the three stages', async () => {
        renderFlow();
        await title('Get ready');
        expect(within(nav()).getByRole('button', { name: 'Sessions' })).toBeInTheDocument();
        expect(within(nav()).getByRole('button', { name: 'Switch session: Lincoln Middle · Ms. Whitaker · today 3:30 PM' })).toBeInTheDocument();
        const rows = within(stages()).getAllByRole('button').map((b) => b.textContent);
        expect(rows).toEqual(['Get ready', 'Work with students', 'Reflect']);
        expect(stage('Get ready')).toHaveAttribute('aria-current', 'page');
        expect(within(stages()).queryByText('Done')).toBeNull();
    });

    it('moves between stages with Back and Next named after the neighbor, marking the ones moved past done', async () => {
        const user = userEvent.setup();
        renderFlow();
        await title('Get ready');
        expect(within(footer()).getByRole('link', { name: 'Save and exit' })).toBeInTheDocument();
        expect(within(footer()).getByRole('button', { name: 'Back' })).toBeDisabled();

        await user.click(within(footer()).getByRole('button', { name: 'Next: Work with students' }));
        const work = await title('Work with students');
        await waitFor(() => expect(work).toHaveFocus());
        expect(stage('Work with students')).toHaveAttribute('aria-current', 'page');
        expect(stage('Get ready')).toHaveTextContent('Done');
        expect(within(footer()).getByRole('button', { name: 'Next: Reflect' })).toBeInTheDocument();

        await user.click(within(footer()).getByRole('button', { name: 'Back: Get ready' }));
        await title('Get ready');
        expect(stage('Get ready')).toHaveTextContent('Done');
        expect(stage('Work with students')).not.toHaveTextContent('Done');
    });

    it('lets the tutor press any stage at any time; Reflect opens the reflection at Session information', async () => {
        const user = userEvent.setup();
        renderFlow();
        await title('Get ready');

        await user.click(stage('Reflect'));
        await title('Session information');
        expect(stage('Reflect')).toHaveAttribute('aria-current', 'page');
        expect(stage('Get ready')).toHaveTextContent('Done');
        expect(stage('Work with students')).toHaveTextContent('Done');
        expect(screen.queryByRole('button', { name: 'More' }), 'the menu is hidden on Reflect').toBeNull();

        await user.click(stage('Work with students'));
        await title('Work with students');
    });

    it('lists today\'s sessions in time order and keeps each one\'s place when the tutor switches', async () => {
        const user = userEvent.setup();
        renderFlow();
        await title('Get ready');
        await user.click(within(footer()).getByRole('button', { name: 'Next: Work with students' }));
        await title('Work with students');

        await user.click(within(nav()).getByRole('button', { name: /^Switch session/ }));
        const options = await screen.findAllByRole('menuitem');
        expect(options.map((o) => o.textContent)).toEqual([
            'Westview K-8 · Mr. Okafor · today 2:15 PM',
            'Lincoln Middle · Ms. Whitaker · today 3:30 PM',
        ]);
        await user.click(screen.getByRole('menuitem', { name: 'Westview K-8 · Mr. Okafor · today 2:15 PM' }));
        await title('Get ready');
        expect(within(nav()).getByRole('button', { name: 'Switch session: Westview K-8 · Mr. Okafor · today 2:15 PM' })).toBeInTheDocument();
        expect(stage('Get ready')).not.toHaveTextContent('Done');

        await user.click(within(nav()).getByRole('button', { name: /^Switch session/ }));
        await user.click(await screen.findByRole('menuitem', { name: 'Lincoln Middle · Ms. Whitaker · today 3:30 PM' }));
        await title('Work with students');
        expect(stage('Get ready')).toHaveTextContent('Done');
    });

    it('asks for a lead tutor from the More menu: Not now changes nothing, Request lead tutor leaves the tag', async () => {
        const user = userEvent.setup();
        const onRequestLead = vi.fn();
        renderFlow({ onRequestLead });
        await title('Get ready');

        await user.click(screen.getByRole('button', { name: 'More' }));
        const items = await screen.findAllByRole('menuitem');
        expect(items.map((i) => i.textContent)).toEqual(['Request lead tutor']);
        await user.click(items[0]);

        const help = await screen.findByRole('dialog', { name: 'Need help?' });
        expect(help).toHaveTextContent('Ask in the room first');
        expect(help).toHaveTextContent('Ask the lead in the main room or in the Zoom chat. They can see you there.');
        expect(help).toHaveTextContent('#in-session-support');
        expect(help).toHaveTextContent('Ask in the Slack channel. Leads and supervisors read it.');
        expect(help).toHaveTextContent('No lead on the call?');
        expect(help).toHaveTextContent('This posts to #in-session-support in Slack.');
        await user.click(within(help).getByRole('button', { name: 'Not now' }));
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Need help?' })).toBeNull());
        expect(screen.queryByText(/Lead tutor requested/)).toBeNull();
        expect(onRequestLead).not.toHaveBeenCalled();

        await user.click(screen.getByRole('button', { name: 'More' }));
        await user.click(await screen.findByRole('menuitem', { name: 'Request lead tutor' }));
        const again = await screen.findByRole('dialog', { name: 'Need help?' });
        await user.click(within(again).getByRole('button', { name: 'Request lead tutor' }));
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Need help?' })).toBeNull());

        const tag = screen.getByText('Lead tutor requested · 3:58 PM').closest('[tabindex="0"]');
        expect(tag).toHaveAccessibleDescription('Posted to #in-session-support at 3:58 PM.');
        await waitFor(() => expect(tag).toHaveFocus());
        expect(screen.queryByRole('button', { name: 'More' }), 'nothing is left to ask for').toBeNull();
        expect(onRequestLead).toHaveBeenCalledTimes(1);

        await user.click(within(footer()).getByRole('button', { name: 'Next: Work with students' }));
        await title('Work with students');
        expect(screen.getByText('Lead tutor requested · 3:58 PM')).toBeInTheDocument();
    });

    it('leaves by the Sidebar Back and by Save and exit', async () => {
        const user = userEvent.setup();
        const onLeave = vi.fn();
        renderFlow({ onLeave });
        await title('Get ready');
        await user.click(within(nav()).getByRole('button', { name: 'Sessions' }));
        await user.click(within(footer()).getByRole('link', { name: 'Save and exit' }));
        expect(onLeave).toHaveBeenCalledTimes(2);
    });

    it('keeps each session\'s reflection draft when the tutor leaves Reflect or switches session', async () => {
        const user = userEvent.setup();
        renderFlow();
        await title('Get ready');
        await user.click(stage('Reflect'));
        await title('Session information');
        const noRecording = () => screen.getByRole('switch', { name: 'I did not record this session' });
        await user.click(noRecording());
        expect(noRecording()).toBeChecked();

        await user.click(stage('Get ready'));
        await title('Get ready');
        await user.click(stage('Reflect'));
        await title('Session information');
        expect(noRecording()).toBeChecked();

        await user.click(within(nav()).getByRole('button', { name: /^Switch session/ }));
        await user.click(await screen.findByRole('menuitem', { name: 'Westview K-8 · Mr. Okafor · today 2:15 PM' }));
        await title('Get ready');
        await user.click(stage('Reflect'));
        await title('Session information');
        expect(noRecording()).not.toBeChecked();

        await user.click(within(nav()).getByRole('button', { name: /^Switch session/ }));
        await user.click(await screen.findByRole('menuitem', { name: 'Lincoln Middle · Ms. Whitaker · today 3:30 PM' }));
        await title('Session information');
        expect(noRecording()).toBeChecked();
    });

    it('hosted, reports its inner Sidebar with the current stage and a way to press a stage', async () => {
        const onSidebarChange = vi.fn();
        render(<SessionFlowBody onSidebarChange={onSidebarChange} />);
        await title('Get ready');
        const report = onSidebarChange.mock.calls.at(-1)[0];
        expect(report.activeId).toBe('get-ready');
        expect(report.inner.areaLabel).toBe('Sessions');
        expect(report.inner.label).toBe('Session stages');
        expect(report.inner.rows.map((r) => r.text)).toEqual(['Get ready', 'Work with students', 'Reflect']);
        expect(report.inner.switcher.value).toBe('lincoln-middle-nov-18');
        expect(report.toggleInPage).toBe(false);
    });

    it('calls onLearnMore when Learn more on the Get ready tip is clicked in standalone session view', async () => {
        const user = userEvent.setup();
        const onLearnMore = vi.fn();
        renderFlow({ onLearnMore });
        await title('Get ready');
        await user.click(screen.getByRole('button', { name: 'Learn more' }));
        expect(onLearnMore).toHaveBeenCalledWith(GET_READY_TIPS.lastFeedback);
    });

    it('resets failure attempt counters when a pop-up opens or closes, so a second student opened also fails first', async () => {
        const user = userEvent.setup();
        renderFlow({
            initialStage: 'work-with-students',
            fails: ['report'],
        });
        await title('Work with students');

        await user.click(screen.getByRole('button', { name: 'Notes and goals, Iris Calloway' }));
        const dialog1 = await screen.findByRole('dialog', { name: 'Iris Calloway' });
        await user.click(within(dialog1).getByRole('button', { name: 'More' }));
        await user.click(await screen.findByRole('menuitem', { name: 'Report a roster change' }));
        await user.click(screen.getByRole('radio', { name: 'Moved to another class' }));
        await user.type(screen.getByRole('textbox', { name: 'Which class now?' }), "Mr. Osei's class");
        await user.click(screen.getByRole('button', { name: /Send to/ }));

        expect(screen.getByText('Report wasn’t sent')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

        await user.click(screen.getByRole('button', { name: 'Notes and goals, Lena Duarte' }));
        const dialog2 = await screen.findByRole('dialog', { name: 'Lena Duarte' });
        await user.click(within(dialog2).getByRole('button', { name: 'More' }));
        await user.click(await screen.findByRole('menuitem', { name: 'Report a roster change' }));
        await user.click(screen.getByRole('radio', { name: 'Moved to another class' }));
        await user.type(screen.getByRole('textbox', { name: 'Which class now?' }), "Ms. Rivera's class");
        await user.click(screen.getByRole('button', { name: /Send to/ }));

        expect(screen.getByText('Report wasn’t sent')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }, 15000);
});

describe('sessionViewOf, the session a way in opens', () => {
    it('opens today\'s session for its tab', () => {
        expect(sessionViewOf({ id: TODAYS_SESSIONS[0].id })).toBe(TODAYS_SESSIONS[0]);
    });

    it('keeps the base session\'s start for a tab with no label and no row', () => {
        const opened = sessionViewOf({ id: 'somewhere-mon-nov-23' });
        expect(opened.id).toBe('somewhere-mon-nov-23');
        expect(opened.startLabel).toBe(REFLECTION_SESSION.startLabel);
        expect(opened.startLabel).not.toMatch(/undefined/);
    });

    it('dates a tab from its label', () => {
        const opened = sessionViewOf({ id: 'westview-mon-nov-23', label: 'Mon, Nov 23 · Mr. Okafor', school: 'Westview K-8' });
        expect(opened.school).toBe('Westview K-8');
        expect(opened.startLabel).toBe('Mon, Nov 23 2:15 PM');
    });
});
