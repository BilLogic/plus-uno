import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import ProfilePage from '@/flows/home/profile/ProfilePage.jsx';
import { NEW_PROFILE, NEW_PROFILE_RECORD } from '@/flows/home/profile/fixtures.js';

/**
 * Home › Profile: what a tutor keeps current about themselves. About you and
 * Background each save on their own; Status is the supervisor's, so the tutor
 * only reads it. A message at the top counts what is still missing.
 *
 * One story per state, each walked to by its play; checks beyond a state are
 * `Test: …` stories, kept out of the sidebar.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/home/profile/Profile.stories.jsx
 */
export default {
    title: 'Screens/Home/Profile',
    component: ProfilePage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true, redline: { phone: true } },
    args: { onSave: fn() },
    render: (args) => (
        <div style={{ blockSize: '100vh' }}>
            <ProfilePage {...args} />
        </div>
    ),
};

const NEW = { initialValues: NEW_PROFILE, record: NEW_PROFILE_RECORD };

const saveAbout = (canvas) => canvas.getByRole('button', { name: /^Save About you$/ });
const saveBackground = (canvas) => canvas.getByRole('button', { name: /^Save Background$/ });

/** Opens a Select by its label and picks an option in it. */
const pick = async (canvas, label, option) => {
    await userEvent.click(canvas.getByRole('combobox', { name: label }));
    await userEvent.click(await within(document.body).findByRole('option', { name: option }));
};

/** A new tutor: the message counts the four answers PLUS still needs. */
export const Empty = {
    name: 'Empty',
    args: NEW,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Profile' })).toBeInTheDocument();
        await expect(canvas.getByText('4 answers left')).toBeInTheDocument();
        await expect(canvas.getByText('6 of 15 done')).toBeInTheDocument();
    },
};

/** Everything answered and saved: no message at the top. */
export const Complete = {
    name: 'Complete',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('textbox', { name: /Slack email/ })).toHaveValue('jordan.diaz@example.edu');
        await expect(canvas.queryByText(/answers? left/)).toBeNull();
    },
};

/** Save with answers missing: each says what it needs and the first takes focus. */
export const MissingAnswers = {
    name: 'Missing answers',
    args: { ...NEW, onSave: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(saveBackground(canvas));
        await waitFor(() => expect(canvas.getByText('Pick when you graduate')).toBeVisible());
        await waitFor(() => expect(canvas.getByText('Pick at least one language')).toBeVisible());
        await waitFor(() => expect(canvas.getByRole('combobox', { name: /What are you doing now/ })).toHaveFocus());
        // The other section is left alone.
        await expect(canvas.queryByText('Add your Slack email')).toBeNull();
        await expect(args.onSave).not.toHaveBeenCalled();
    },
};

/** Saved: the word shows beside Save until the next edit. */
export const Saved = {
    name: 'Saved',
    args: { ...NEW, onSave: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.type(canvas.getByRole('textbox', { name: /Slack email/ }), 'jordan.diaz@example.edu');
        await userEvent.click(saveAbout(canvas));
        await expect(await canvas.findByText('Saved')).toBeVisible();
        await expect(args.onSave).toHaveBeenCalledWith('about', expect.objectContaining({ slackEmail: 'jordan.diaz@example.edu' }));
        await expect(canvas.getByText('3 answers left')).toBeInTheDocument();
        // Saved shows low on the page; the screen scrolls to it.
        canvas.getByText('Saved').scrollIntoView({ block: 'center' });
    },
};

/** The save did not reach PLUS: the edit is kept and Save becomes Try again. */
export const SaveFailed = {
    name: 'Save failed',
    args: { onSave: () => Promise.reject(new Error('offline')) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const pronouns = canvas.getByRole('textbox', { name: /Pronouns/ });
        await userEvent.clear(pronouns);
        await userEvent.type(pronouns, 'she/they');
        await userEvent.click(saveAbout(canvas));
        await waitFor(() => expect(canvas.getByText('About you didn’t save')).toBeVisible());
        await expect(pronouns).toHaveValue('she/they');
        const retry = canvas.getByRole('button', { name: 'Try again: save About you' });
        // The button sits below the fold; the screen scrolls to it.
        retry.scrollIntoView({ block: 'center' });
    },
};

/** Walks beyond a state: run as tests, left out of the Storybook sidebar. */
export const TestFillInEverything = {
    name: 'Test: Fill in everything',
    args: { ...NEW, onSave: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.type(canvas.getByRole('textbox', { name: /Slack email/ }), 'jordan.diaz@example.edu');
        await userEvent.click(saveAbout(canvas));
        await pick(canvas, /What are you doing now/, 'Undergraduate student');
        await pick(canvas, /When do you graduate/, 'Spring 2028');
        await pick(canvas, /Languages/, 'Spanish');
        await userEvent.keyboard('{Escape}');
        await userEvent.click(saveBackground(canvas));
        await waitFor(() => expect(canvas.queryByText(/answers? left/)).toBeNull());
        await expect(args.onSave).toHaveBeenLastCalledWith('background', {
            university: 'Carnegie Mellon', position: 'Undergraduate student', graduates: 'Spring 2028', languages: ['Spanish'],
        });
    },
};

/** A working professional is not asked when they graduate. */
export const TestWorkingProfessional = {
    name: 'Test: Working professional',
    args: { ...NEW, onSave: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await pick(canvas, /What are you doing now/, 'Working professional');
        await waitFor(() => expect(canvas.queryByRole('combobox', { name: /When do you graduate/ })).toBeNull());
        await pick(canvas, /Languages/, 'English');
        await userEvent.keyboard('{Escape}');
        await userEvent.click(saveBackground(canvas));
        await waitFor(() => expect(args.onSave).toHaveBeenCalledWith('background', expect.objectContaining({ position: 'Working professional', graduates: null })));
    },
};

/** A second email with a slip in it blocks Save, though the field is optional. */
export const TestEmailWithASlip = {
    name: 'Test: Email with a slip',
    args: { onSave: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const other = canvas.getByRole('textbox', { name: /Another email/ });
        await userEvent.type(other, 'jordan@home');
        await userEvent.click(saveAbout(canvas));
        await waitFor(() => expect(canvas.getByText('Enter an email like name@example.edu')).toBeVisible());
        await waitFor(() => expect(other).toHaveFocus());
        await expect(args.onSave).not.toHaveBeenCalled();
        await userEvent.type(other, '.example');
        await waitFor(() => expect(canvas.queryByText('Enter an email like name@example.edu')).toBeNull());
    },
};

/** A failed save, tried again once the connection is back. */
export const TestTryAgain = {
    name: 'Test: Try again',
    args: { onSave: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        args.onSave.mockImplementationOnce(() => Promise.reject(new Error('offline')));
        await userEvent.click(saveAbout(canvas));
        await userEvent.click(await canvas.findByRole('button', { name: 'Try again: save About you' }));
        await expect(await canvas.findByText('Saved')).toBeVisible();
        await expect(canvas.queryByText('About you didn’t save')).toBeNull();
    },
};

/** A chosen photo shows at once, and is sent with the section. */
export const TestChooseAPhoto = {
    name: 'Test: Choose a photo',
    args: { onSave: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const photo = new File(['photo'], 'jordan.png', { type: 'image/png' });
        // The drop zone's button opens the picker, so the input itself takes no pointer.
        await userEvent.setup({ pointerEventsCheck: 0 }).upload(canvasElement.querySelector('input[type="file"]'), photo);
        await userEvent.click(saveAbout(canvas));
        await waitFor(() => expect(args.onSave).toHaveBeenCalledWith('about', expect.objectContaining({ photo })));
    },
};
