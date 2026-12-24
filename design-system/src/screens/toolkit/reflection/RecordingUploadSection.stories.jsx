import React from 'react';
import { expect, fn } from 'storybook/test';

import { Switch } from '@/components';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import RecordingUploadSection from '@/flows/toolkit/reflection/RecordingUploadSection.jsx';
import { RECORDING_FILES } from '@/flows/toolkit/fixtures.js';
import * as stories from './RecordingUploadSection.stories.jsx';

export const ANATOMY = [
    { label: 'Helper text', selector: '[data-testid="recording-upload"] .plus-file-upload-description', component: 'Page-specific', description: 'Explains that Zoom saves the folder after the meeting ends and asks for the whole Zoom folder', side: 'start', at: 'middle' },
    { label: 'Choose files', selector: '[data-testid="recording-upload"] .plus-file-upload-drop-line > button:first-of-type', component: 'Button, subtle', description: 'Opens the file picker. The section also takes dropped files', side: 'end', at: 'middle' },
    { label: 'A folder', selector: '[data-testid="recording-upload"] .plus-file-upload-drop-line > button:last-of-type', component: 'Button, subtle', description: 'Opens the folder picker. The section also takes a dropped folder', side: 'end', at: 'middle' },
    { label: 'I did not record', selector: '[data-testid="recording-upload"] .plus-switch', component: 'Switch', description: 'Removes the requirement and turns the buttons off', side: 'start', at: 'middle' },
    { label: 'File type or progress', selector: '[data-testid="recording-upload"] .plus-file-item__start', component: 'Icon or ProgressRing', description: 'Video, audio or text. The ring replaces it while uploading', side: 'start', at: 'middle' },
    { label: 'File name', selector: '[data-testid="recording-upload"] .plus-file-item__name', component: 'FileItem', description: 'Keeps the date and file type visible when space is tight', side: 'start', at: 'middle' },
    { label: 'Size or status', selector: '[data-testid="recording-upload"] .plus-file-item__description', component: 'FileItem', description: 'Size when done, upload percent while uploading, or the failure', side: 'end', at: 'middle' },
    { label: 'Remove', selector: '[data-testid="recording-upload"] .plus-file-item__end button', component: 'IconButton', description: 'Takes this file out', side: 'end', at: 'middle' },
];

export const RULES = [
    'One drag takes the whole Zoom folder (FileUpload component).',
    'File names truncate in the middle, never at the end (Overflow pattern).',
    'A recording is required unless the tutor says they did not record.',
    '"I did not record this session" hides the files. Turned off again, it brings them back. Hidden files are not sent.',
];

const defaultProps = {
    id: 'recording-upload-demo',
    files: RECORDING_FILES,
    recording: { state: 'uploaded', percent: 100 },
    onChange: fn(),
    children: <Switch label="I did not record this session" checked={false} onCheckedChange={fn()} />,
};

const renderPage = () => (
    <PartPage
        figmaNode="16379:11221"
        part="RecordingUploadSection"
        flow="Toolkit"
        component={RecordingUploadSection}
        stories={stories}
        defaultProps={defaultProps}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Reflections/Recording upload section',
    component: RecordingUploadSection,
    excludeStories: ['ANATOMY', 'RULES'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
};

export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Recording upload section',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const title = canvasElement.querySelector('#heading-the-part');
        await expect(title).toBeInTheDocument();
    },
};

export const Empty = {
    tags: ['!dev'],
    name: 'Empty',
    args: {
        id: 'recording-upload-empty',
        files: RECORDING_FILES,
        recording: { state: 'none', percent: 0 },
        onChange: fn(),
        children: <Switch label="I did not record this session" checked={false} onCheckedChange={fn()} />,
    },
    render: (args) => <RecordingUploadSection {...args} />,
};

export const Uploading = {
    tags: ['!dev'],
    name: 'Uploading',
    args: {
        id: 'recording-upload-uploading',
        files: RECORDING_FILES,
        recording: { state: 'uploading', percent: 50 },
        onChange: fn(),
        children: <Switch label="I did not record this session" checked={false} onCheckedChange={fn()} />,
    },
    render: (args) => <RecordingUploadSection {...args} />,
};

export const Failed = {
    tags: ['!dev'],
    name: 'Failed',
    args: {
        id: 'recording-upload-failed',
        files: RECORDING_FILES,
        recording: { state: 'failed', percent: 40 },
        onChange: fn(),
        children: <Switch label="I did not record this session" checked={false} onCheckedChange={fn()} />,
    },
    render: (args) => <RecordingUploadSection {...args} />,
};

export const Uploaded = {
    tags: ['!dev'],
    name: 'Uploaded',
    args: {
        id: 'recording-upload-uploaded',
        files: RECORDING_FILES,
        recording: { state: 'uploaded', percent: 100 },
        onChange: fn(),
        children: <Switch label="I did not record this session" checked={false} onCheckedChange={fn()} />,
    },
    render: (args) => <RecordingUploadSection {...args} />,
};

export const MissingOnNext = {
    tags: ['!dev'],
    name: 'Missing on Next',
    args: {
        id: 'recording-upload-missing',
        files: RECORDING_FILES,
        recording: { state: 'none', percent: 0 },
        validation: 'invalid',
        validationMessage: 'Add the Zoom folder, or say you did not record.',
        onChange: fn(),
        children: <Switch label="I did not record this session" checked={false} onCheckedChange={fn()} />,
    },
    render: (args) => <RecordingUploadSection {...args} />,
};

export const DidNotRecord = {
    tags: ['!dev'],
    name: 'Did not record',
    args: {
        id: 'recording-upload-did-not-record',
        files: RECORDING_FILES,
        recording: { state: 'not-recorded', percent: 0 },
        disabled: true,
        onChange: fn(),
        children: <Switch label="I did not record this session" checked onCheckedChange={fn()} />,
    },
    render: (args) => <RecordingUploadSection {...args} />,
};
