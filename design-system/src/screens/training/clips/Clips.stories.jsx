import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import ClipsPage from '@/flows/training/clips/ClipsPage.jsx';
import { MALIK_REED, SAVED_CLIP_IDS } from '@/flows/training/clips/fixtures.js';
import { OPEN_CLIP_ID } from '@/flows/training/clips/clipFixtures.js';

import { expectFillsWindow } from '../expectFillsWindow.js';
import { expectFitsPhone } from '../../expectFitsPhone.js';

const TEST = ['!dev'];

/**
 * Training › Clips: the view-only library of session clips, grouped by the
 * eight tutoring competencies. A tutor browses by competency, opens one
 * competency with See all, searches and filters into one grid, and keeps the
 * clips they saved under Saved.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/training/clips/Clips.stories.jsx
 */
export default {
    title: 'Screens/Training/Clips/Overview',
    component: ClipsPage,
    tags: ['!dev', '!autodocs'],
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
        redline: { phone: true },
    },
    args: {
        account: MALIK_REED,
        onSuggest: fn(),
        onOpenClip: fn(),
        onOpenLessons: fn(),
        onRetry: fn(),
        onInbox: fn(),
    },
};

/** Clips by competency: up to four clips a group, a count, a link to its lessons, and See all past four. */
export const Library = {
    name: 'Clips',
    args: { state: 'library' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Clips' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Clip library' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 3, name: /^Motivation to Learn/ })).toBeInTheDocument();
        await expect(canvas.getByText('5 clips')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'See all 5' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Competency: All' })).toBeInTheDocument();
        // The whole byline, so a likes count added to it would fail here.
        await expect(canvas.getByText(/^Maya R\. · Middle school\u200B?$/, { selector: 'span' })).toBeInTheDocument();

        await userEvent.click(canvas.getByRole('button', { name: 'Suggest a clip' }));
        await expect(args.onSuggest).toHaveBeenCalled();
        await userEvent.click(canvas.getByRole('button', { name: '2:26, Asking before showing, A PLUS tutor, Middle school, video' }));
        await expect(args.onOpenClip).toHaveBeenCalledWith('asking-before-showing');
    },
};

/** See all on one competency: that competency alone, with the filter on, its count and Reset filters. */
export const SeeAll = {
    name: 'See all, one competency',
    args: { state: 'seeAll' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('button', { name: 'Competency: Motivation to Learn' })).toBeInTheDocument();
        await expect(canvas.getByText('5 of 12 clips', { selector: '.plus-section-row__count' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Reset filters' })).toBeInTheDocument();
        await expect(canvas.queryAllByRole('heading', { level: 3 })).toHaveLength(0);
    },
};

/** A search and a competency with no match: the empty state says why and offers Reset filters. */
export const Filtered = {
    name: 'Filtered, no matches',
    args: { state: 'filtered' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { name: 'No clips match' })).toBeInTheDocument();
        await expect(canvas.getByText('Nothing for “fractions” in Understand Content. Try another word or reset the filters.')).toBeInTheDocument();
    },
};

/** Reset filters brings the whole library back. */
export const TestResetFilters = {
    name: 'Test: reset filters',
    tags: TEST,
    args: Filtered.args,
    play: async (context) => {
        await Filtered.play(context);
        const { canvasElement } = context;
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Reset filters' }));
        await waitFor(() => expect(canvas.getAllByRole('heading', { level: 3 })).toHaveLength(4));
    },
};

/** Saved clips: one grid, no groups; each card carries its competency tag. */
export const Saved = {
    name: 'Saved clips',
    // The open clip, saved on its own page, sits beside the one saved earlier.
    args: { state: 'saved', savedIds: [OPEN_CLIP_ID, ...SAVED_CLIP_IDS] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('tab', { name: 'Saved' })).toHaveAttribute('aria-selected', 'true');
        await expect(canvas.getByRole('button', { name: '0:52, Turning “I can’t” into “I can’t yet”, A PLUS tutor, Middle school, Manage and Understand Feelings, video' })).toBeInTheDocument();
        await expect(canvas.getByText('Manage and Understand Feelings')).toBeInTheDocument();
    },
};

/** Saved clips, empty: Nothing saved yet, with Browse all clips. */
export const SavedEmpty = {
    name: 'Saved clips, empty',
    args: { state: 'savedEmpty' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { name: 'Nothing saved yet' })).toBeInTheDocument();
        await expectFillsWindow(canvasElement);
    },
};

/** Browse all clips goes back to All. */
export const TestBrowseAllClips = {
    name: 'Test: browse all clips from an empty Saved',
    tags: TEST,
    args: SavedEmpty.args,
    play: async (context) => {
        await SavedEmpty.play(context);
        const { canvasElement } = context;
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Browse all clips' }));
        await expect(canvas.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true');
    },
};

/** First visit: a welcome over the library, which the tutor can dismiss. */
export const FirstVisit = {
    name: 'First visit',
    args: { state: 'firstVisit' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { name: 'Welcome to Clips' })).toBeInTheDocument();
    },
};

/** The welcome leaves when the tutor dismisses it. */
export const TestDismissWelcome = {
    name: 'Test: dismiss the welcome',
    tags: TEST,
    args: FirstVisit.args,
    play: async (context) => {
        await FirstVisit.play(context);
        const { canvasElement } = context;
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Dismiss message' }));
        await waitFor(() => expect(canvas.queryByRole('heading', { name: 'Welcome to Clips' })).toBeNull());
    },
};

/** Loading: the views, search and filter stay live; skeletons at real size for the group headings and clips. */
export const Loading = {
    name: 'Loading',
    args: { state: 'loading' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Loading clips…')).toHaveAttribute('role', 'status');
        await expect(canvasElement.querySelector('[aria-busy="true"]')).not.toBeNull();
        await expect(canvas.getByRole('searchbox', { name: 'Search clips' })).toBeInTheDocument();
    },
};

/** The clips could not load: Try again. */
export const LoadError = {
    name: 'Could not load',
    args: { state: 'error' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { name: 'Clips didn’t load' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' }), 'as on every page that did not load').toHaveClass('plus-btn--primary');
        await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
        await expect(args.onRetry).toHaveBeenCalled();
    },
};

/** On a phone, nothing scrolls sideways, and Suggest a clip and See all are in view. */
export const TestFitsPhone = {
    name: 'Test: fits a phone',
    tags: TEST,
    args: { state: 'library' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFitsPhone(canvasElement, () => [
            canvas.getByRole('button', { name: 'Suggest a clip' }),
            canvas.getByRole('button', { name: /^See all/ }),
        ]);
    },
};
