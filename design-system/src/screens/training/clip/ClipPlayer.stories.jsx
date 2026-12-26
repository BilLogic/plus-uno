import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import ClipPage from '@/flows/training/clips/ClipPage.jsx';
import ClipsFlow from '@/flows/training/clips/ClipsFlow.jsx';
import { clipContentOf, OPEN_CLIP_ID } from '@/flows/training/clips/clipFixtures.js';
import { MALIK_REED } from '@/flows/training/clips/fixtures.js';

import { expectFillsWindow } from '../expectFillsWindow.js';
import { expectFitsPhone } from '../../expectFitsPhone.js';

const TEST = ['!dev'];
const OPEN = clipContentOf(OPEN_CLIP_ID);

/**
 * Training › Clips › a clip: the player with its transcript, comments and what to watch next.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/training/clip/ClipPlayer.stories.jsx
 */
export default {
    title: 'Screens/Training/Clips/Detail',
    component: ClipPage,
    tags: ['!dev', '!autodocs'],
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
        redline: { phone: true },
    },
    args: {
        account: MALIK_REED,
        clip: OPEN,
        defaultTime: 8,
        onBack: fn(),
        onRetry: fn(),
        onRetryVideo: fn(),
        onOpenLesson: fn(),
        onOpenClip: fn(),
        onSeeAll: fn(),
        onLike: fn(),
        onSave: fn(),
        onShare: fn(),
        onInbox: fn(),
    },
};

/** An open clip: the video over its controls, what it shows and why it works, the transcript beside it, and the next clips. */
export const Clip = {
    name: 'Clip',
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: OPEN.title })).toBeInTheDocument();
        await expect(canvas.getByRole('group', { name: `Video: ${OPEN.title}` })).toBeInTheDocument();
        await expect(canvas.getByText('Before I show you, what do you think comes next?', { exact: false }).closest('li')).toHaveAttribute('aria-current', 'true');

        await userEvent.click(canvas.getByRole('button', { name: '0:22, go to this line' }));
        await expect(canvas.getByRole('slider', { name: 'Move through the video' })).toHaveAttribute('aria-valuetext', '0:22 of 2:26');
        await userEvent.click(canvas.getByRole('button', { name: `Like ${OPEN.likes}` }));
        await expect(args.onLike).toHaveBeenCalledWith(OPEN.id, true);
        await userEvent.click(canvas.getByRole('button', { name: `${OPEN.lesson}, open the lesson` }));
        await expect(args.onOpenLesson).toHaveBeenCalledWith(OPEN.lesson);
    },
};

/** The comments, each at its moment, with the box to add one at where the video is. */
export const Comments = {
    name: 'Comments',
    args: { defaultTab: 'comments' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('textbox', { name: /^Comment at 0:08/ })).toBeInTheDocument();
        await expect(within(canvas.getByRole('list', { name: 'Comments' })).getAllByRole('listitem')).toHaveLength(OPEN.comments.length);
    },
};

/** Liked and saved: both stay pressed, and the like is in the count. */
export const LikedAndSaved = {
    name: 'Liked and saved',
    args: { isLiked: true, isSaved: true },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('button', { name: `Like ${OPEN.likes + 1}` })).toHaveAttribute('aria-pressed', 'true');
        await expect(canvas.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-pressed', 'true');
    },
};

/** At the end the clip stops, and Play turns into Play again. Nothing plays next by itself. */
export const Ended = {
    name: 'At the end',
    args: { defaultTime: 146 },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('button', { name: 'Play again' })).toBeInTheDocument();
    },
};

/** A clip with no comments, and the only one in its competency: More clips instead of Up next. */
export const FirstToComment = {
    name: 'No comments yet',
    args: { clip: clipContentOf('i-cant-yet'), defaultTab: 'comments', defaultTime: 0 },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('No comments yet')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'More clips' })).toBeInTheDocument();
    },
};

/** A clip whose words are not there yet: it still plays. */
export const NoTranscript = {
    name: 'No transcript',
    args: { clip: { ...OPEN, transcript: [] } },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByText('No transcript')).toBeInTheDocument();
    },
};

/** The page is there and its video would not play. */
export const VideoError = {
    name: 'Video did not play',
    args: { videoStatus: 'error' },
    play: async ({ canvasElement, args }) => {
        const alert = await within(canvasElement).findByRole('alert');
        await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
        await expect(args.onRetryVideo).toHaveBeenCalled();
    },
};

/** The clip is on its way. */
export const Loading = {
    name: 'Loading',
    args: { clip: null, status: 'loading' },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByText('Loading clip…')).toBeInTheDocument();
    },
};

/** The clip could not load. */
export const LoadError = {
    name: 'Could not load',
    args: { clip: null, status: 'error' },
    play: async ({ canvasElement, args }) => {
        const alert = await within(canvasElement).findByRole('alert');
        await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
        await expect(args.onRetry).toHaveBeenCalled();
    },
};

/** An old link to a clip that was taken down. */
export const Gone = {
    name: 'No longer in the library',
    args: { clip: null },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('This clip isn’t in the library anymore')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Back to Clips' }));
        await expect(args.onBack).toHaveBeenCalled();
    },
};

/** Watching, from the library and back: open a clip, save it, comment, go on to the next one, and see it under Saved. */
export const WholeFlow = {
    name: 'Whole flow',
    tags: TEST,
    render: (args) => <ClipsFlow account={args.account} onInbox={args.onInbox} />,
    play: async ({ canvasElement }) => {
        await within(canvasElement).findByRole('heading', { level: 1, name: 'Clips' });
    },
};

/** The view that opens fades in; the accessibility check that follows a story reads it at rest. */
const settled = (canvasElement) => waitFor(() => {
    expect(canvasElement.querySelector('[data-drill-phase]')).toHaveAttribute('data-drill-phase', 'settled');
    expect(document.getAnimations().filter((motion) => motion.playState === 'running')).toHaveLength(0);
}, { timeout: 5000 });

/** Test: a clip opens with focus on its title, and Back lands on the card it came from. */
export const TestOpenAndBack = {
    name: 'Test: open a clip and go back',
    tags: TEST,
    render: (args) => <ClipsFlow account={args.account} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: /Asking before showing.*video$/ }));
        const title = await canvas.findByRole('heading', { level: 1, name: OPEN.title });
        await waitFor(() => expect(title).toHaveFocus());
        await waitFor(() => expect(canvas.queryByRole('heading', { level: 1, name: 'Clips' })).toBeNull());
        await userEvent.click(canvas.getByRole('link', { name: 'Clips' }));
        await waitFor(() => expect(canvas.getByRole('button', { name: /Asking before showing.*video$/ })).toHaveFocus(), { timeout: 3000 });
        await settled(canvasElement);
    },
};

/** Test: on a phone nothing scrolls sideways and each action can be pressed. */
export const TestFitsPhone = {
    name: 'Test: fits a phone',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: OPEN.title });
        await expectFillsWindow(canvasElement);
        await expectFitsPhone(canvasElement, () => [
            canvas.getByRole('button', { name: 'Play' }),
            canvas.getByRole('button', { name: '1x, playback speed' }),
            canvas.getByRole('button', { name: 'Save' }),
            canvas.getByRole('button', { name: 'Share to Slack' }),
            canvas.getByRole('tab', { name: 'Comments' }),
        ]);
    },
};
