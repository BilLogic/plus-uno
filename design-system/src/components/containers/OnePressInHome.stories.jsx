import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { expect, fn, waitFor, within } from 'storybook/test';

import HomePage from '@/flows/home/HomePage.jsx';
import { CERTIFICATE_EARNED_TODO_ITEMS, HOME_NOTICES } from '@/flows/home/fixtures.js';
import { TUTOR } from '@/flows/toolkit/fixtures.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { holdKey, inTestRunner, pressAt, pressTwice } from '@/storybook-docs/lib/test-viewport.js';

/**
 * One press does one thing on Home: a notice's Take session is sent once and
 * its next action waits for a press of its own, and Claim certificate opens
 * the certificate without sharing it. The presses are real ones, because the
 * browser decides where the second half of one lands.
 *
 * Run: npx vitest run --project=storybook design-system/src/components/containers/OnePressInHome.stories.jsx
 */

/** Home as a host runs it: the taken notice takes the place of the open one as soon as it is taken. */
const TakingHome = ({ onNoticeAction, ...args }) => {
    const [notice, setNotice] = useState('fillin');
    return <HomePage {...args} notice={notice} onNoticeAction={(pressed) => { onNoticeAction(pressed); setNotice('filltaken'); }} />;
};
TakingHome.propTypes = { onNoticeAction: PropTypes.func };

export default {
    title: 'Components/Containers/One press on Home',
    component: HomePage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: { account: TUTOR, onNoticeAction: fn(), onAddCertificateToLinkedIn: fn(), onDownloadCertificate: fn() },
    render: (args) => <div style={{ blockSize: '100vh' }}><HomePage {...args} /></div>,
};

/** Longer than a double press: a second press on its own. */
const SLOWLY = 700;
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const center = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};
const twice = async (el, how, gap = 150) => {
    await newPress(500);
    if (how === 'key') el.focus();
    await pressTwice(how, gap, ...center(el));
    await wait(400);
};
/** A test of real presses, which only the runner can make. */
const pressed = (play) => async (context) => {
    if (!inTestRunner()) return;
    const canvas = within(context.canvasElement);
    await canvas.findByRole('heading', { level: 1 });
    await play({ ...context, canvas });
};
const noticeAction = (canvas, name) => within(canvas.getByTestId('home-notice')).getByText(name);

const sendsOnce = (how, gap) => pressed(async ({ canvas, args }) => {
    args.onNoticeAction.mockReset().mockImplementation(() => wait(2000));
    await twice(noticeAction(canvas, 'Take session'), how, gap);
    await expect(args.onNoticeAction).toHaveBeenCalledTimes(1);
    // Once it has settled, a press counts again, as after a send that failed.
    await wait(2000);
    await pressAt(...center(noticeAction(canvas, 'Take session')));
    await waitFor(() => expect(args.onNoticeAction).toHaveBeenCalledTimes(2));
});
export const NoticeDoubleClick = { args: { notice: 'fillin' }, play: sendsOnce('mouse') };
export const NoticePressedAgainWhileSending = { args: { notice: 'fillin' }, play: sendsOnce('mouse', SLOWLY) };
export const NoticeDoubleTap = { args: { notice: 'fillin' }, play: sendsOnce('tap') };
export const NoticeEnterAgainWhileSending = { args: { notice: 'fillin' }, play: sendsOnce('key', SLOWLY) };

const staysOnHome = (how) => pressed(async ({ canvas, args }) => {
    args.onNoticeAction.mockReset();
    await twice(noticeAction(canvas, 'Take session'), how);
    await expect(args.onNoticeAction.mock.calls.map(([notice]) => notice.id), 'See in Sessions was not pressed').toEqual(['fillin']);
    await expect(noticeAction(canvas, 'See in Sessions')).toBeVisible();
});
const renderTaking = (args) => <div style={{ blockSize: '100vh' }}><TakingHome {...args} /></div>;
export const TakenNoticeDoubleClick = { render: renderTaking, play: staysOnHome('mouse') };
export const TakenNoticeDoubleTap = { render: renderTaking, play: staysOnHome('tap') };
export const TakenNoticeEnterTwice = { render: renderTaking, play: staysOnHome('key') };

/** Another notice comes in while the last one is still sending. Its action has the same words, and is its own. */
const NEXT_NOTICE = { ...HOME_NOTICES.fillin, id: 'fillin-next', title: 'Mon Dec 7, 12:50–1:50 PM', description: 'Fill-in open · Carver Middle' };
const TwoNotices = ({ onNoticeAction, ...args }) => {
    const [notice, setNotice] = useState('fillin');
    return <HomePage {...args} notice={notice} onNoticeAction={(taken) => { onNoticeAction(taken); setNotice(NEXT_NOTICE); return wait(5000); }} />;
};
TwoNotices.propTypes = { onNoticeAction: PropTypes.func };
export const NextNoticeWhileSending = {
    render: (args) => <div style={{ blockSize: '100vh' }}><TwoNotices {...args} /></div>,
    play: pressed(async ({ canvas, args }) => {
        args.onNoticeAction.mockReset();
        await newPress(500);
        await pressAt(...center(noticeAction(canvas, 'Take session')));
        await canvas.findByText('Fill-in open · Carver Middle');
        await expect(canvas.getByTestId('home-notice').getBoundingClientRect().height, 'the page under it stays put').toBeGreaterThan(60);
        await newPress(600);
        await pressAt(...center(noticeAction(canvas, 'Take session')));
        await waitFor(() => expect(args.onNoticeAction.mock.calls.map(([notice]) => notice.id)).toEqual(['fillin', 'fillin-next']));
    }),
};

const opensOnly = (press) => pressed(async ({ canvas, args }) => {
    args.onAddCertificateToLinkedIn.mockReset();
    await press(canvas.getByRole('button', { name: 'Claim certificate' }));
    await expect(args.onAddCertificateToLinkedIn, 'nothing is shared').not.toHaveBeenCalled();
});
const CERTIFICATE = { todoItems: CERTIFICATE_EARNED_TODO_ITEMS };
const isOpenOnClose = async () => {
    const dialog = within(await within(document.body).findByRole('dialog', { name: 'You earned your certificate' }));
    await waitFor(() => expect(dialog.getByRole('button', { name: 'Close' })).toHaveFocus());
};
export const CertificateEnterTwice = { args: CERTIFICATE, play: opensOnly(async (claim) => { await twice(claim, 'key', 200); await isOpenOnClose(); }) };
export const CertificateDoubleClick = { args: CERTIFICATE, play: opensOnly(async (claim) => { await twice(claim, 'mouse'); await isOpenOnClose(); }) };
/** Too far apart to be one double press: the second Enter closes it, and still shares nothing. */
export const CertificateEnterAgainLater = { args: CERTIFICATE, play: opensOnly((claim) => twice(claim, 'key', SLOWLY)) };
export const CertificateEnterHeld = {
    args: CERTIFICATE,
    play: opensOnly(async (claim) => {
        await newPress(500);
        claim.focus();
        await holdKey('Enter', 1200);
        await isOpenOnClose();
    }),
};
