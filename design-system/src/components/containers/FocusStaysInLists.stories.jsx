import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { AiChat, FileItem, FileUpload, Tag, TagGroup } from '@/components';
import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

/** Where focus goes when the tag, file or chat a person is on is removed or closed. */
export default {
    title: 'Components/Containers/What keeps focus in a list',
    tags: ['!dev', '!autodocs'],
};

const press = async (el) => {
    el.focus();
    await userEvent.keyboard('{Enter}');
};

/** Past the pause in which a second press is taken for the same one. */
const apart = () => new Promise((done) => setTimeout(done, 600));

const Tags = () => {
    const [tags, setTags] = useState(['Math', 'Reading', 'Science']);
    return (
        <TagGroup label="Subjects">
            {tags.map((tag) => (
                <Tag key={tag} text={tag} isRemovable onAfterRemoveAction={() => setTags((all) => all.filter((other) => other !== tag))} />
            ))}
        </TagGroup>
    );
};

export const TagRemoved = {
    render: () => <Tags />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const onTag = (name) => expect(document.activeElement, `focus is on ${name}, not on its ×`).toBe(canvas.getByText(name).closest('.plus-tag'));
        await press(canvas.getByRole('button', { name: 'Remove Reading' }));
        await waitFor(() => onTag('Science'));
        await apart();
        await userEvent.keyboard('{Enter}');
        await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
        await press(canvas.getByRole('button', { name: 'Remove Science' }));
        await waitFor(() => onTag('Math'));
        await press(canvas.getByRole('button', { name: 'Remove Math' }));
        await waitFor(() => expect(canvas.getByRole('list', { name: 'Subjects' })).toHaveFocus());
    },
};

const Files = () => {
    const [files, setFiles] = useState(['notes.pdf', 'roster.csv', 'plan.docx']);
    return (
        <FileUpload label="Attachments" multiple>
            {files.map((name) => (
                <FileItem key={name} name={name} onRemove={() => setFiles((all) => all.filter((other) => other !== name))} />
            ))}
        </FileUpload>
    );
};

export const FileRemoved = {
    render: () => <Files />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const onFile = (name) => expect(document.activeElement, `focus is on ${name}, not on its ×`).toBe(canvas.getByText(name).closest('.plus-file-item'));
        await press(canvas.getByRole('button', { name: 'Remove roster.csv' }));
        await waitFor(() => onFile('plan.docx'));
        await press(canvas.getByRole('button', { name: 'Remove plan.docx' }));
        await waitFor(() => onFile('notes.pdf'));
        await press(canvas.getByRole('button', { name: 'Remove notes.pdf' }));
        await waitFor(() => expect(canvas.getByRole('button', { name: /Choose a file/ })).toHaveFocus());
    },
};

const chat = (mode) => ({
    parameters: { layout: 'fullscreen' },
    render: () => (
        <div style={{ width: 1200, height: 600 }}>
            <AiChat defaultMode={mode} defaultOpen storageKey={`focus-${mode}`} respond={() => 'Yes'}>
                <p>Page</p>
            </AiChat>
        </div>
    ),
    loaders: [() => { window.sessionStorage.clear(); }],
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        await press(await page.findByRole('button', { name: /^Close/ }));
        await waitFor(() => expect(page.getByRole('button', { name: 'AI chat' })).toHaveFocus(), { timeout: 3000 });
    },
});

export const ChatPanelClosed = chat('panel');
export const ChatFullScreenClosed = chat('fullscreen');
/** On a phone the popup is full screen, and Escape leaves the chat. */
export const ChatEscapedOnAPhone = {
    ...chat('popup'),
    play: ({ canvasElement }) => withTestViewport(375, 700, async () => {
        const page = within(canvasElement.ownerDocument.body);
        (await page.findByRole('textbox')).focus();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(page.getByRole('button', { name: 'AI chat' })).toHaveFocus(), { timeout: 3000 });
    }),
};
