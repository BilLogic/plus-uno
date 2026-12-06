import React from 'react';
import { expect, fn } from 'storybook/test';

import { AiNoteCleanup } from '@/components';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import { TIDY } from './StudentsStep.fixtures.js';
import * as stories from './NoteCleanup.stories.jsx';

export const ANATOMY = [
    { label: 'Label', selector: '.plus-ai-note__label', component: 'Page-specific', description: 'Names the field', side: 'start', at: 'middle' },
    { label: 'Note time', selector: '.plus-ai-note__time', component: 'Page-specific', description: 'When the note was written in the session', side: 'start', at: 'middle' },
    { label: 'Note field', selector: '.plus-ai-note textarea', component: 'TextArea', description: "The tutor's own words, editable", side: 'top', at: 'start' },
    { label: 'Tidy up', selector: '.plus-ai-note button', component: 'Button, subtle, compact, AiIcon', description: 'Inside the field, bottom right. Asks AI to fix wording only', side: 'end', at: 'middle' },
    { label: 'Suggested change', selector: '.plus-ai-note__change', component: 'Page-specific', description: 'Each change is highlighted where it happens', side: 'start', at: 'middle' },
    { label: 'Change count', selector: '.plus-ai-note__count', component: 'Page-specific', description: 'How many changes are left to decide', side: 'end', at: 'middle' },
    { label: 'Undo all', selector: '.plus-ai-note__actions button:first-of-type', component: 'Button, subtle, compact', description: 'Restores the note to how it was before Tidy up', side: 'end', at: 'middle' },
    { label: 'Keep all', selector: '.plus-ai-note__actions button:last-of-type', component: 'Button, subtle, compact', description: 'Keeps every suggested change', side: 'end', at: 'middle' },
];

export const RULES = [
    'Tidy up suggests wording fixes only, never adds or changes facts.',
    'The tutor decides every change: Keep all, Undo all, or one by one.',
    'The original words are preserved in each change popup (Was ...) so nothing is lost.',
    'Undo all restores the note exactly as it was when Tidy up was clicked.',
];

const sampleNote = 'iris quiet in wrd probs. paper?? got all 3 rt i think. needs more w/ 2 step';
const segments = TIDY['iris-calloway']?.segments || [];

const defaultProps = {
    label: 'Session note',
    time: '3:52 PM',
    placeholder: 'Add a note about Iris',
    value: sampleNote,
    onChange: fn(),
    status: 'review',
    step: 1,
    segments,
    onTidy: fn(),
    onResolve: fn(),
};

const renderPage = () => (
    <PartPage
        part="AiNoteCleanup"
        flow="Toolkit"
        component={AiNoteCleanup}
        stories={stories}
        partWidth="fill"
        defaultProps={defaultProps}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * The session note in a student's section. Tidy up suggests wording fixes
 * inside the note, and the tutor keeps or undoes each one.
 */
export default {
    title: 'Flows/Toolkit/Parts/AI note cleanup',
    component: AiNoteCleanup,
    excludeStories: ['ANATOMY', 'RULES'],
    parameters: {
        layout: 'fullscreen',
    },
};

export const PartPageStory = {
    name: 'Part page',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const title = canvasElement.querySelector('#heading-the-part');
        await expect(title).toBeInTheDocument();
    },
};

const renderPreview = (args) => <AiNoteCleanup {...args} />;

export const NoteFromTheSession = {
    name: 'Note from the session',
    args: {
        label: 'Session note',
        time: '3:52 PM',
        placeholder: 'Add a note about Iris',
        value: sampleNote,
        status: 'idle',
        step: 0,
        onChange: fn(),
        onTidy: fn(),
        onResolve: fn(),
    },
    render: renderPreview,
};

export const InReview = {
    name: 'In review',
    args: {
        label: 'Session note',
        time: '3:52 PM',
        placeholder: 'Add a note about Iris',
        value: sampleNote,
        status: 'review',
        step: 1,
        segments,
        onChange: fn(),
        onTidy: fn(),
        onResolve: fn(),
    },
    render: renderPreview,
};

export const Kept = {
    name: 'Kept',
    args: {
        label: 'Session note',
        time: '3:52 PM',
        placeholder: 'Add a note about Iris',
        value: 'Iris quiet in word problems. Paper? Got all 3 right, I think. Needs more with 2-step.',
        status: 'idle',
        step: 0,
        onChange: fn(),
        onTidy: fn(),
        onResolve: fn(),
    },
    render: renderPreview,
};

export const NoNote = {
    name: 'No note',
    args: {
        label: 'Session note',
        placeholder: 'Add a note about Iris',
        value: '',
        status: 'idle',
        step: 0,
        onChange: fn(),
        onTidy: fn(),
        onResolve: fn(),
    },
    render: renderPreview,
};
