import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import SessionFlow from './SessionFlow.jsx';

/**
 * Toolkit › Session view: the tutor's view of one session, from Get ready to
 * Reflect. The Sidebar's inner mode has Back to Sessions, the session
 * switcher listing the sessions the tutor signed up for today, in time
 * order, and the stages Get ready, Work with students and Reflect. Every
 * stage can be pressed at any time, and each one the tutor has moved past
 * shows a tick. The foot has Save and exit, then Back and Next named after
 * the stage each leads to. Each stage's title row has a More menu with
 * Request lead tutor, which opens Need help?: where to ask first, and a way
 * to post the request; once sent, a "Lead tutor requested" tag with its time
 * takes the menu's place. Reflect opens the Reflection flow at Session
 * information, with the same stages in the Sidebar and no More menu.
 * Choosing another session in the switcher shows it where the tutor left
 * it. Data lives in memory and resets on reload.
 *
 * One story per drawn board (6.2 the tutor's session switcher) and per
 * Need help? state (the menu open, the request popup, the request sent),
 * each ending on its state, and the whole flow. A story with a play is a
 * test: `SessionView.test.jsx` runs each one on jsdom, and the Storybook run
 * in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/session/SessionView.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/Session view',
    component: SessionFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        onLeave: fn(),
        onRequestLead: fn(),
    },
    render: (args) => (
        <div style={{ blockSize: '100vh' }}>
            <SessionFlow {...args} />
        </div>
    ),
};

const pageTitle = (canvas, name) => canvas.findByRole('heading', { level: 1, name });
const nav = (canvas) => canvas.getByRole('navigation', { name: 'Main' });
const stage = (canvas, name) => within(within(nav(canvas)).getByRole('list', { name: 'Session stages' }))
    .getByRole('button', { name: new RegExp(`^${name}`) });
const footer = (canvas) => canvas.getByRole('group', { name: 'Session stages' });
/** Menus and popups draw in the page's layer, outside the story's canvas. */
const page = (canvasElement) => within(canvasElement.ownerDocument.body);

/** Opens the More menu and picks Request lead tutor: the Need help? popup. */
const openNeedHelp = async (canvasElement) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'More' }));
    await userEvent.click(await page(canvasElement).findByRole('menuitem', { name: 'Request lead tutor' }));
    return page(canvasElement).findByRole('dialog', { name: 'Need help?' });
};

/**
 * The whole flow: the session opens on Get ready with Back disabled; Next
 * moves through Work with students to Reflect, which is the reflection at
 * Session information; Get ready and Work with students show their ticks; a
 * stage pressed in the Sidebar goes straight there.
 */
export const WholeFlow = {
    name: 'Whole flow',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        await expect(stage(canvas, 'Get ready')).toHaveAttribute('aria-current', 'page');
        await expect(within(footer(canvas)).getByRole('button', { name: 'Back' })).toBeDisabled();

        await userEvent.click(within(footer(canvas)).getByRole('button', { name: 'Next: Work with students' }));
        await pageTitle(canvas, 'Work with students');
        await expect(stage(canvas, 'Get ready')).toHaveTextContent('Done');
        await expect(within(footer(canvas)).getByRole('button', { name: 'Back: Get ready' })).toBeEnabled();

        await userEvent.click(within(footer(canvas)).getByRole('button', { name: 'Next: Reflect' }));
        await pageTitle(canvas, 'Session information');
        await expect(stage(canvas, 'Work with students')).toHaveTextContent('Done');
        await expect(canvas.queryByRole('button', { name: 'More' }), 'Reflect has no More menu').toBeNull();

        await userEvent.click(stage(canvas, 'Get ready'));
        await pageTitle(canvas, 'Get ready');
        await expect(stage(canvas, 'Get ready')).toHaveAttribute('aria-current', 'page');
    },
};

/**
 * Board 6.2, Session switcher: tutor. On Work with students, the switcher is
 * open on the sessions the tutor signed up for today, in time order, today's
 * Lincoln Middle session chosen.
 */
export const SessionSwitcherTutor = {
    name: 'Session switcher: tutor',
    args: { initialStage: 'work-with-students' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await userEvent.click(within(nav(canvas)).getByRole('button', { name: 'Switch session: Lincoln Middle · Ms. Whitaker · today 3:30' }));
        const options = await page(canvasElement).findAllByRole('menuitem');
        await expect(options.map((o) => o.textContent)).toEqual([
            'Westview K-8 · Mr. Okafor · today 2:15',
            'Lincoln Middle · Ms. Whitaker · today 3:30',
        ]);
    },
};

/** Test: choosing Westview K-8 shows it on Get ready; Lincoln Middle comes back on Work with students. */
export const TestSwitchSessions = {
    name: 'Test: switch sessions and back',
    tags: ['!dev'],
    args: { initialStage: 'work-with-students' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await userEvent.click(within(nav(canvas)).getByRole('button', { name: /^Switch session/ }));
        await userEvent.click(await page(canvasElement).findByRole('menuitem', { name: 'Westview K-8 · Mr. Okafor · today 2:15' }));
        await pageTitle(canvas, 'Get ready');
        await expect(stage(canvas, 'Get ready')).not.toHaveTextContent('Done');
        // The first menu has finished closing before the switcher opens again.
        await waitFor(() => expect(page(canvasElement).queryByRole('menu')).toBeNull());

        await userEvent.click(within(nav(canvas)).getByRole('button', { name: /^Switch session/ }));
        await userEvent.click(await page(canvasElement).findByRole('menuitem', { name: 'Lincoln Middle · Ms. Whitaker · today 3:30' }));
        await pageTitle(canvas, 'Work with students');
        await expect(stage(canvas, 'Get ready')).toHaveTextContent('Done');
    },
};

/** Need help?, the menu open: More beside the stage's title holds one item, Request lead tutor. */
export const NeedHelpMenuOpen = {
    name: 'Need help?: menu open',
    args: { initialStage: 'work-with-students' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await userEvent.click(canvas.getByRole('button', { name: 'More' }));
        const items = await page(canvasElement).findAllByRole('menuitem');
        await expect(items.map((i) => i.textContent)).toEqual(['Request lead tutor']);
    },
};

/** Need help?, the request popup: under the title, where to ask first and Request lead tutor, with Not now. */
export const NeedHelpRequest = {
    name: 'Need help?: request',
    args: { initialStage: 'work-with-students' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        const help = await openNeedHelp(canvasElement);
        await expect(help).toHaveTextContent('Ask in the room first');
        await expect(help).toHaveTextContent('Ask the lead in the main room or in the Zoom chat. They can see you there.');
        await expect(help).toHaveTextContent('Ask in the Slack channel. Leads and supervisors read it.');
        await expect(help).toHaveTextContent('This posts to #in-session-support in Slack.');
        await expect(within(help).getByRole('button', { name: 'Not now' })).toBeInTheDocument();
        await expect(within(help).getByRole('button', { name: 'Request lead tutor' })).toBeInTheDocument();
        await expect(args.onRequestLead).not.toHaveBeenCalled();
    },
};

/** Test: Not now closes Need help? with nothing sent, and focus back on More. */
export const TestNotNow = {
    name: 'Test: Not now sends nothing',
    tags: ['!dev'],
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        const help = await openNeedHelp(canvasElement);
        await userEvent.click(within(help).getByRole('button', { name: 'Not now' }));
        await waitFor(() => expect(page(canvasElement).queryByRole('dialog', { name: 'Need help?' })).toBeNull());
        await waitFor(() => expect(canvas.getByRole('button', { name: 'More' })).toHaveFocus());
        await expect(canvas.queryByText(/Lead tutor requested/)).toBeNull();
        await expect(args.onRequestLead).not.toHaveBeenCalled();
    },
};

/** Test: Request lead tutor sends the request; the tag takes the menu's place and focus. */
export const TestRequestLead = {
    name: 'Test: request a lead tutor',
    tags: ['!dev'],
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        const help = await openNeedHelp(canvasElement);
        await userEvent.click(within(help).getByRole('button', { name: 'Request lead tutor' }));
        await waitFor(() => expect(page(canvasElement).queryByRole('dialog', { name: 'Need help?' })).toBeNull());
        const tag = canvas.getByText('Lead tutor requested · 3:58').closest('[tabindex="0"]');
        await waitFor(() => expect(tag).toHaveFocus());
        await expect(tag).toHaveAccessibleDescription('Posted to #in-session-support at 3:58.');
        await expect(canvas.queryByRole('button', { name: 'More' })).toBeNull();
        await expect(args.onRequestLead).toHaveBeenCalledTimes(1);
    },
};

/** Need help?, the request sent: "Lead tutor requested" with its time beside the title, in place of the menu. */
export const NeedHelpRequested = {
    name: 'Need help?: lead tutor requested',
    args: { initialStage: 'work-with-students', initialLeadRequestedAt: '3:58' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        const tag = canvas.getByText('Lead tutor requested · 3:58').closest('[tabindex="0"]');
        await expect(tag).toHaveAccessibleDescription('Posted to #in-session-support at 3:58.');
        await expect(canvas.queryByRole('button', { name: 'More' })).toBeNull();
    },
};

/** The lines an element's visible text runs to: the distinct line boxes its text sits on, hidden text left out. */
const linesOf = (el) => {
    const doc = el.ownerDocument;
    const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const tops = new Set();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim() || node.parentElement.closest('.visually-hidden')) continue;
        const range = doc.createRange();
        range.selectNodeContents(node);
        [...range.getClientRects()].filter((r) => r.width > 0).forEach((r) => tops.add(Math.round(r.top)));
    }
    return tops.size;
};

/** What the page gets wrong: a footer action clipped or on more than one line, a title row that wraps, a page wider than the screen. */
const pageFaults = (canvasElement, canvas) => {
    const actions = within(footer(canvas)).getAllByRole('link').concat(within(footer(canvas)).getAllByRole('button'));
    const clipped = actions
        .filter((el) => el.scrollWidth > el.clientWidth || linesOf(el) > 1)
        .map((el) => `action: ${el.textContent.trim()}`);
    const title = canvas.getByRole('heading', { level: 1 });
    const beside = canvas.queryByRole('button', { name: 'More' }) ?? canvas.queryByText(/^Lead tutor requested/);
    const top = (el) => Math.round(el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2);
    const row = beside && Math.abs(top(beside) - top(title)) > 4 ? [`title row wraps: ${beside.textContent.trim() || 'More'}`] : [];
    const surface = canvasElement.querySelector('.plus-frame__surface');
    const wide = surface && surface.scrollWidth > surface.clientWidth ? ['page wider than the screen'] : [];
    return [...clipped, ...row, ...wide, ...(linesOf(title) > 1 ? ['title on more than one line'] : [])];
};

/** Test stories: run by the test runners, kept out of the sidebar. */
const TEST = ['!dev'];

/** Measures on a 1280 screen, in the page's own fonts, once the Sidebar is docked open beside the page. */
const AT_1280 = {
    tags: [...TEST, 'measures-layout'],
    render: (args) => (
        <div style={{ inlineSize: 1280, blockSize: 800 }}>
            <SessionFlow {...args} />
        </div>
    ),
};

const readyToMeasure = async (canvasElement, name) => {
    const canvas = within(canvasElement);
    await pageTitle(canvas, name);
    await canvasElement.ownerDocument.fonts?.ready;
    await expect(nav(canvas).closest('[inert]'), 'the Sidebar is live').toBeNull();
    await expect(within(nav(canvas)).getByRole('button', { name: 'Sessions' }), 'the Sidebar is open, Back to Sessions showing').toBeVisible();
    return canvas;
};

/**
 * On a 1280 screen with the Sidebar open: on each stage before Reflect, the
 * title row stays one line with More beside it, and again with the
 * "Lead tutor requested" tag; every action in the foot reads whole on one line.
 */
export const TestFitsAt1280 = {
    ...AT_1280,
    name: 'Test: the session view fits at 1280',
    play: async ({ canvasElement }) => {
        let canvas = await readyToMeasure(canvasElement, 'Get ready');
        await expect(pageFaults(canvasElement, canvas), 'Get ready').toEqual([]);
        await userEvent.click(within(footer(canvas)).getByRole('button', { name: 'Next: Work with students' }));
        canvas = await readyToMeasure(canvasElement, 'Work with students');
        await expect(pageFaults(canvasElement, canvas), 'Work with students').toEqual([]);
        const help = await openNeedHelp(canvasElement);
        await userEvent.click(within(help).getByRole('button', { name: 'Request lead tutor' }));
        await canvas.findByText('Lead tutor requested · 3:58');
        await expect(pageFaults(canvasElement, canvas), 'Lead tutor requested').toEqual([]);
    },
};
