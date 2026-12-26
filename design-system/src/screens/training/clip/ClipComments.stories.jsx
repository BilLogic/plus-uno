import React from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ClipComments from '@/flows/training/clips/ClipComments.jsx';
import { COMMENTS } from '@/flows/training/clips/clipFixtures.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import * as stories from './ClipComments.stories.jsx';

export const ANATOMY = [
    { label: 'Comment box', selector: 'textarea', component: 'TextArea', description: '"Comment at 0:15": the moment is held once writing starts', side: 'top', at: 'middle' },
    { label: 'Post', selector: '.plus-clip-comments__form > button', component: 'Button', description: 'Try again after a comment that did not post', side: 'end', at: 'middle' },
    { label: 'Moment', selector: 'li:first-child .plus-clip-time', component: 'Button, link', description: 'Moves the video to it', side: 'start', at: 'middle' },
    { label: 'Like', selector: 'li:first-child button[aria-pressed]', component: 'Toggle, subtle', description: 'The count includes your own', side: 'bottom', at: 'start' },
];

export const RULES = [
    'A comment is about the moment where writing started, even if the clip plays on.',
    'A comment that does not post stays in the box with what to do.',
    'A tutor can delete their own comment, and Undo brings it back.',
    'Comments are read by everyone who opens the clip. Private words go by Slack or email.',
];

const DEFAULT_PROPS = {
    comments: COMMENTS,
    time: 15,
    onPost: fn(),
    onSeek: fn(),
    onLike: fn(),
    onDelete: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16878:190448"
        statePicker
        part="ClipComments"
        flow="Training"
        component={ClipComments}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * Comments on a clip, each at a moment of it, under the box that adds one.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/training/clip/ClipComments.stories.jsx
 */
export default {
    title: 'Screens/Training/Clips/Clip comments',
    component: ClipComments,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

const TEST = ['!dev'];

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'Clip comments',
    tags: TEST,
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // The Part page draws the part several times (the part, anatomy, states), so its names repeat.
                rules: [
                    { id: 'landmark-unique', enabled: false },
                    { id: 'duplicate-id', enabled: false },
                    { id: 'duplicate-id-aria', enabled: false },
                ],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('[data-testid="part-properties"]')).not.toBeNull();
        const anatomy = canvasElement.querySelector('section[aria-labelledby="heading-anatomy"]');
        for (const mark of ANATOMY) {
            await expect(anatomy.querySelector(mark.selector), `${mark.label}: its element exists`).not.toBeNull();
        }
    },
};

/* ---------- Declared state stories for the Part ---------- */

/** Four comments, one of them by a lead tutor. */
export const Thread = {
    name: 'Comments',
    tags: TEST,
    render: (args) => <ClipComments {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: '5 likes, like Diego A.’s comment' }));
        await expect(args.onLike).toHaveBeenCalledWith(expect.objectContaining({ id: 'diego' }), true);
        await userEvent.type(canvas.getByRole('textbox'), 'Trying this');
        await newPress();
        await userEvent.click(canvas.getByRole('button', { name: 'Post comment' }));
        await expect(args.onPost).toHaveBeenCalledWith({ text: 'Trying this', at: 15 });
    },
};

/** Your own comment has Delete in place of Like. */
export const Own = {
    name: 'Your own comment',
    tags: TEST,
    args: { comments: [{ id: 'own', author: 'Malik Reed', time: 'Just now', at: 7, text: 'Trying this Thursday.', likes: 0, isOwn: true }] },
    render: (args) => <ClipComments {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
        await expect(args.onDelete).toHaveBeenCalled();
        await expect(canvas.getByRole('textbox')).toHaveFocus();
    },
};

/** A comment that did not post: the words stay. */
export const DidNotPost = {
    name: 'Did not post',
    tags: TEST,
    args: { draft: { text: 'Trying this Thursday.', at: 7 }, onPost: fn(() => Promise.reject(new Error('offline'))) },
    render: (args) => <ClipComments {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Post comment' }));
        await expect(await canvas.findByText(/Your comment didn’t post/)).toBeInTheDocument();
        await expect(canvas.getByRole('textbox')).toHaveValue('Trying this Thursday.');
    },
};

/** Nobody commented yet. */
export const None = {
    name: 'No comments yet',
    tags: TEST,
    args: { comments: [] },
    render: (args) => <ClipComments {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('No comments yet')).toBeInTheDocument();
    },
};
