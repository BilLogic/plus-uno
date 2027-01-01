import React, { useEffect, useRef, useState } from 'react';
import { relativePath } from '@ui-sdk/react/file-input';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { expectWholeRing } from '@/storybook-docs/lib/focus-ring.js';
import { tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { FileItem, Modal } from '@/components';
import FileUpload from './FileUpload';
import { groupArgTypes } from '@/lib/propGroups.js';
import { DemoLabel } from '@/storybook-docs/lib/docs-demo-parts';
import { LONG_FILE, expectNoSilentClip, expectInsideWell, expectFullTextReachable } from '../../_internal/overflowPlays';
import { settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays';
import { LiveFileItem } from '@/storybook-docs/lib/try-it.jsx';

const formats = ['.zip', '.mp4', '.m4a', '.txt'];

export default {
    title: 'Components/Forms and inputs/File upload/File upload',
    component: FileUpload,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'File upload drop zone and picker for choosing files or folders, displaying batch upload status in the label row and chosen FileItem rows below the drop zone.',
            },
        },
    },
    argTypes: groupArgTypes(FileUpload, {
        children: {
            control: false,
            table: { category: 'Content' },
        },
        onValueChange: { table: { disable: true } },
        onReject: { table: { disable: true } },
        controller: { table: { disable: true } },
        validate: { table: { disable: true } },
        value: { table: { disable: true } },
        defaultValue: { table: { disable: true } },
        onFocus: { table: { disable: true } },
        onBlur: { table: { disable: true } },
        style: { table: { disable: true } },
        label: {
            control: 'text',
            table: { category: 'Content' },
        },
        required: {
            control: 'boolean',
            table: { category: 'Content' },
        },
        description: {
            control: 'text',
            table: { category: 'Content' },
        },
        buttonText: {
            control: 'text',
            table: { category: 'Content' },
        },
        allowFolders: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        disabled: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        readOnly: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        validation: {
            control: 'select',
            options: ['none', 'invalid', 'valid'],
            table: { category: 'Behavior' },
        },
        validationMessage: {
            control: 'text',
            table: { category: 'Behavior' },
        },
        id: {
            control: false,
            table: { disable: true, category: 'Development' },
        },
        name: {
            control: false,
            table: { disable: true, category: 'Development' },
        },
        className: {
            control: false,
            table: { disable: true, category: 'Development' },
        },
        accept: {
            table: { disable: true, category: 'Development' },
        },
    }),
};

export const Overview = () => (
    <div style={{ maxWidth: '864px' /* demo frame */ }}>
        <FileUpload
            id="file-upload-overview"
            label="Upload files"
            accept={formats}
            buttonText="Choose a file"
        />
    </div>
);
Overview.parameters = {
    docs: {
        source: { language: 'jsx', code: webAppSourceSnippets.formFile },
    },
};

export const Content = () => (
    <div style={{ maxWidth: '864px' /* demo frame */ }}>
        <p className="body-default" style={{ color: 'var(--ds-text-subtle)', marginBottom: 'var(--stack-xl)' }}>
            Label, minority marker, accepted formats, and button copy.
        </p>
        <FileUpload
            id="file-upload-content"
            label="Upload files"
            labelMarker="optional"
            accept={formats}
            buttonText="Choose a file"
        />
    </div>
);

export const Styles = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: '864px' /* demo frame */ }}>
        <div>
            <DemoLabel>INVALID</DemoLabel>
            <FileUpload
                id="file-upload-error"
                label="Upload files"
                required
                accept={formats}
                buttonText="Choose a file"
                validation="invalid"
                validationMessage="That file is too large. Choose one under 10 MB."
            />
        </div>
        <div>
            <DemoLabel>VALID</DemoLabel>
            <FileUpload
                id="file-upload-valid"
                label="Upload files"
                required
                accept={formats}
                buttonText="Choose a file"
                validation="valid"
                validationMessage="Session recording added."
            />
        </div>
    </div>
);

export const InteractionStates = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: '864px' /* demo frame */ }}>
        <div>
            <DemoLabel>DEFAULT</DemoLabel>
            <FileUpload
                id="file-upload-default"
                label="Upload files"
                required
                accept={formats}
                buttonText="Choose a file"
            />
        </div>
        <div>
            <DemoLabel>FOCUS</DemoLabel>
            <FileUpload
                id="file-upload-focus"
                label="Upload files"
                required
                accept={formats}
                buttonText="Choose a file"
            />
        </div>
        <div>
            <DemoLabel>DISABLED</DemoLabel>
            <FileUpload
                id="file-upload-disabled"
                label="Upload files"
                required
                accept={formats}
                buttonText="Choose a file"
                disabled
            />
        </div>
    </div>
);

const wrap = { maxWidth: '640px' /* demo frame */ };
const fileInput = (canvasElement) => canvasElement.querySelector('input[type="file"]:not([webkitdirectory])');
const container = (canvasElement) => canvasElement.querySelector('.plus-file-upload-container');

export const Default = {
    render: () => (
        <div style={wrap}>
            <FileUpload
                id="file-upload-ex-default"
                label="Upload files"
                accept={formats}
                buttonText="Choose a file"
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(fileInput(canvasElement)).toHaveAttribute('accept', formats.join(','));
        await expect(within(canvasElement).getByRole('button', { name: /Choose a file$/ })).toBeEnabled();
    },
};

const megabytes = (files) => `${Math.max(0.1, files.reduce((sum, f) => sum + f.size, 0) / 1e6).toFixed(1)} MB`;

/** A folder shows as one row, whether it was chosen or dropped; every other file has its own. */
const rowsOf = (files) => {
    const rows = new Map();
    for (const file of files) {
        const path = relativePath(file).split('/');
        const name = path[0];
        const row = rows.get(name) ?? { name, kind: path.length > 1 ? 'folder' : 'file', files: [] };
        row.files.push(file);
        rows.set(name, row);
    }
    return [...rows.values()];
};

/** A drag event the browser would send, over real files or, for a folder, hand-made items (a page can't make those). */
const drag = (zone, type, { files = [], items }) => {
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: items ? { types: ['Files'], items, files: [] } : transfer });
    zone.dispatchEvent(event);
};
const dropOn = (zone, carried) => {
    drag(zone, 'dragenter', carried);
    drag(zone, 'drop', carried);
};
const folderItem = (name, files) => ({
    kind: 'file',
    type: '',
    getAsFile: () => null,
    webkitGetAsEntry: () => {
        let read = false;
        return {
            isFile: false,
            isDirectory: true,
            name,
            fullPath: `/${name}`,
            createReader: () => ({
                readEntries: (done) => {
                    const batch = read ? [] : files.map((file) => ({ isFile: true, isDirectory: false, name: file.name, fullPath: `/${name}/${file.name}`, file: (give) => give(file) }));
                    read = true;
                    done(batch);
                },
            }),
        };
    },
});

export const AllowFolders = {
    render: () => {
        const Demo = () => {
            const [files, setFiles] = useState([]);
            return (
                <div style={wrap}>
                    <FileUpload
                        id="file-upload-allow-folders"
                        label="Session recordings"
                        description="Upload Zoom recordings, a folder of recordings, or a .zip export."
                        accept={formats}
                        allowFolders
                        value={files}
                        onValueChange={(next) => setFiles(next)}
                    >
                        {files.length > 0 && rowsOf(files).map((row) => (
                            <FileItem
                                key={row.name}
                                name={row.name}
                                kind={row.kind}
                                status="done"
                                meta={row.kind === 'folder' ? `${row.files.length} files · ${megabytes(row.files)}` : megabytes(row.files)}
                                removal="remove"
                                onRemove={() => setFiles((held) => held.filter((file) => !row.files.includes(file)))}
                            />
                        ))}
                    </FileUpload>
                </div>
            );
        };
        return <Demo />;
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvasElement.textContent).toContain('Choose files or a folder, or drop them here');
        await expect(canvas.getByRole('button', { name: /Choose files$/ })).toBeEnabled();
        await expect(canvas.getByRole('button', { name: 'a folder' })).toBeEnabled();
        await expect(canvasElement.querySelector('input[type="file"][webkitdirectory]')).toBeInTheDocument();

        // A dropped folder is read and shows as one row; what the field doesn't take is left out and named.
        dropOn(container(canvasElement), { items: [folderItem('Week 5 recordings', [
            new File(['x'], 'zoom_0.mp4', { type: 'video/mp4' }),
            new File(['x'], 'audio_only.m4a'),
            new File(['x'], 'recording.conf'),
        ])] });
        await expect(await canvas.findByText('Week 5 recordings')).toBeInTheDocument();
        await expect(canvas.getByText(/^2 files/)).toBeInTheDocument();
        await expect(canvas.getByText(/^recording\.conf wasn't added\./)).toBeInTheDocument();
    },
};

export const WithFiles = {
    render: () => (
        <div style={wrap}>
            <FileUpload
                id="file-upload-with-files"
                label="Upload session recording"
                required
                description="Upload this session’s Zoom recording. Single files and .zip work too."
                accept={formats}
                buttonText="Choose a file"
            >
                <LiveFileItem
                    name="zoom_0.mp4"
                    status="done"
                    fileType="video"
                    meta="48.2 MB"
                    href="#zoom-recording"
                    removal="remove"
                />
                <LiveFileItem
                    name="audio_only.m4a"
                    status="uploading"
                    progress={64}
                    removal="cancel"
                />
                <LiveFileItem
                    name="chat.txt"
                    status="queued"
                    removal="cancel"
                />
                <LiveFileItem
                    name="raw_capture.mp4"
                    status="error"
                    error="That file is over 500 MB. Trim or compress it and retry."
                    removal="remove"
                />
            </FileUpload>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const rows = canvasElement.querySelectorAll('.plus-file-item');
        await expect(rows.length).toBe(4);
        for (const row of rows) {
            await expect(Math.round(row.getBoundingClientRect().height)).toBe(56);
        }
        await expect(canvas.getByText('Uploading 2 of 4')).toBeInTheDocument();
    },
};

export const UploadingBatch = {
    render: () => (
        <div style={wrap}>
            <FileUpload
                id="file-upload-batch"
                label="Session recordings"
                description="MP4, M4A, TXT or ZIP, up to 500 MB per file."
                accept={formats}
                allowFolders
            >
                <LiveFileItem name="session_1_zoom.mp4" status="done" fileType="video" meta="42.1 MB" />
                <LiveFileItem name="session_2_zoom.mp4" status="uploading" progress={64} />
                <LiveFileItem name="session_3_zoom.mp4" status="queued" />
                <LiveFileItem name="session_4_zoom.mp4" status="queued" />
                <LiveFileItem name="session_5_zoom.mp4" status="queued" />
                <LiveFileItem name="session_6_zoom.mp4" status="queued" />
            </FileUpload>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('Uploading 2 of 6')).toBeInTheDocument();
        const bars = canvas.getAllByRole('progressbar');
        await expect(bars).toHaveLength(1);
        await expect(bars[0]).toHaveAttribute('aria-label', 'Uploading session_2_zoom.mp4');
    },
};

/** A browser repeats `dragover` for as long as files stay over the zone, so one lands after the zone has reacted. */
const hold = async (zone, carried) => {
    drag(zone, 'dragenter', carried);
    await waitFor(() => expect(zone).toHaveAttribute('data-dragging'));
    drag(zone, 'dragover', carried);
};

/** Holds a drag over the drop zone, as a person's pointer would. */
const DragHeld = ({ file, ...props }) => {
    const root = useRef(null);
    useEffect(() => {
        hold(container(root.current), { files: [file] });
    }, []);
    return <div ref={root} style={wrap}><FileUpload {...props} /></div>;
};

export const DragOver = {
    render: () => (
        <DragHeld
            file={new File(['x'], 'zoom_0.mp4', { type: 'video/mp4' })}
            id="file-upload-drag-over"
            label="Session recordings"
            description="MP4, M4A, TXT or ZIP, up to 500 MB."
            accept={formats}
            allowFolders
        />
    ),
    play: async ({ canvasElement }) => {
        const zone = container(canvasElement);
        zone.style.transition = 'none';
        await waitFor(() => expect(zone).toHaveAttribute('data-drag-accept'));
        await expect(getComputedStyle(zone).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        await expect(getComputedStyle(zone).boxShadow, 'the ring says to drop it here').not.toBe('none');
        await expect(getComputedStyle(zone).backgroundColor, 'the resting fill, which is none').toBe('rgba(0, 0, 0, 0)');
    },
};

export const DragRejected = {
    render: () => (
        <DragHeld
            file={new File(['x'], 'roster.pdf', { type: 'application/pdf' })}
            id="file-upload-drag-rejected"
            label="Tutor list"
            description="A .csv file, up to 200 rows."
            accept=".csv"
        />
    ),
    play: async ({ canvasElement }) => {
        const zone = container(canvasElement);
        zone.style.transition = 'none';
        await waitFor(() => expect(zone).toHaveAttribute('data-drag-reject'));
        await expect(getComputedStyle(zone).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-disabled'));
        const canvas = within(canvasElement);
        await expect(getComputedStyle(canvas.getByText('A .csv file, up to 200 rows.')).color).toBe(tokenColor(canvasElement, '--ds-text-disabled'));
        await expect(canvas.getByRole('button')).toBeEnabled();
        // No ring while it looks turned off, and focus stays put.
        canvas.getByRole('button').focus();
        await waitFor(() => expect(getComputedStyle(zone).boxShadow).toBe('none'));
        await expect(getComputedStyle(zone).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-disabled'));
        await expect(getComputedStyle(canvas.getByRole('button')).outlineStyle).toBe('none');
        await expect(canvas.getByRole('button')).toHaveFocus();
    },
};

/** An earlier error stays where it is while a wrong file is held and dropped, so nothing on the page moves. */
export const DragRejectedAfterError = {
    tags: ['!dev', '!autodocs'],
    render: () => (
        <div style={wrap}>
            <FileUpload id="file-upload-drag-after-error" label="Tutor list" description="A .csv file, up to 200 rows." accept=".csv" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const zone = container(canvasElement);
        dropOn(zone, { files: [new File(['x'], 'roster.numbers')] });
        const error = await canvas.findByText("roster.numbers wasn't added. Choose a .csv file.");
        const { top } = error.getBoundingClientRect();
        const files = [new File(['x'], 'roster.pdf', { type: 'application/pdf' })];
        await hold(zone, { files });
        await expect(error).toBeVisible();
        await expect(error.getBoundingClientRect().top).toBe(top);
        drag(zone, 'drop', { files });
        await waitFor(() => expect(zone).not.toHaveAttribute('data-dragging'));
        await expect(error).toBeVisible();
        await expect(canvas.queryByText(/roster\.pdf/)).toBeNull();
    },
};

/** A centered Modal stays where it is while a wrong file is held and dropped. */
export const DragRejectedInModal = {
    tags: ['!dev', '!autodocs'],
    render: () => (
        <Modal open onOpenChange={() => {}} title="Add tutors">
            <FileUpload id="file-upload-drag-in-modal" label="Tutor list" description="A .csv file, up to 200 rows." accept=".csv" />
        </Modal>
    ),
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        const dialog = await page.findByRole('dialog');
        const zone = container(dialog);
        const files = [new File(['x'], 'roster.pdf', { type: 'application/pdf' })];
        const top = () => Math.round(zone.getBoundingClientRect().top);
        // The Modal moves as it opens, so its place is read once it stops.
        await settleAnimations(dialog);
        const atRest = top();
        await hold(zone, { files });
        await settleAnimations(dialog);
        await expect(top()).toBe(atRest);
        drag(zone, 'drop', { files });
        await waitFor(() => expect(zone).not.toHaveAttribute('data-dragging'));
        await settleAnimations(dialog);
        await expect(top()).toBe(atRest);
    },
};

export const WrongFile = {
    render: () => (
        <div style={wrap}>
            <FileUpload id="file-upload-wrong-file" label="Tutor list" description="A .csv file, up to 200 rows." accept=".csv" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        dropOn(container(canvasElement), { files: [new File(['x'], 'roster.numbers')] });
        const message = await canvas.findByText("roster.numbers wasn't added. Choose a .csv file.");
        await expect(getComputedStyle(message).color).toBe(tokenColor(canvasElement, '--ds-text-danger'));
        await expect(canvas.getByRole('button')).toHaveAttribute('aria-invalid', 'true');
        await expect(container(canvasElement)).not.toHaveAttribute('data-dragging');
    },
};

export const ReadOnly = {
    render: () => (
        <div style={wrap}>
            <FileUpload
                id="file-upload-read-only"
                label="Session recording"
                description="Uploaded by the tutor after the session."
                readOnly
            >
                <FileItem
                    name="zoom_0.mp4"
                    status="done"
                    fileType="video"
                    meta="48.2 MB"
                    href="#zoom-recording"
                />
            </FileUpload>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.queryAllByRole('button')).toHaveLength(0);
        await expect(container(canvasElement)).toHaveClass('plus-file-upload-readonly');
        container(canvasElement).focus({ focusVisible: true });
        await expectWholeRing(canvasElement, container(canvasElement), 'the read-only field', { radius: 16 });
        await waitFor(() => expect(getComputedStyle(container(canvasElement)).boxShadow, 'one ring, not two').toBe('none'));
        container(canvasElement).blur();
    },
};

export const Required = {
    render: () => (
        <div style={wrap}>
            <FileUpload id="file-upload-ex-required" label="Upload files" required labelMarker="required" accept={formats} buttonText="Choose a file" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button')).toHaveAccessibleDescription(/^Required\./);
        await expect(within(canvasElement).getByText('(required)')).toBeInTheDocument();
        await expect(within(canvasElement).getByText('(required)')).toHaveAttribute('aria-hidden', 'true');
    },
};

export const Invalid = {
    render: () => (
        <div style={wrap}>
            <FileUpload
                id="file-upload-ex-invalid"
                label="Upload files"
                accept={formats}
                buttonText="Choose a file"
                validation="invalid"
                validationMessage="That file is too large. Choose one under 10 MB."
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button')).toHaveAttribute('aria-invalid', 'true');
        const message = within(canvasElement).getByText('That file is too large. Choose one under 10 MB.');
        await expect(getComputedStyle(message).color).toBe(tokenColor(canvasElement, '--ds-text-danger'));
    },
};

export const Valid = {
    render: () => (
        <div style={wrap}>
            <FileUpload
                id="file-upload-ex-valid"
                label="Upload files"
                accept={formats}
                buttonText="Choose a file"
                validation="valid"
                validationMessage="File added."
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const message = within(canvasElement).getByText('File added.');
        await expect(getComputedStyle(message).color).toBe(tokenColor(canvasElement, '--ds-text-success'));
    },
};

export const Disabled = {
    render: () => (
        <div style={wrap}>
            <FileUpload
                id="file-upload-ex-disabled"
                label="Upload files"
                accept={formats}
                buttonText="Choose a file"
                disabled
            >
                <FileItem name="zoom_0.mp4" status="done" fileType="video" meta="48.2 MB" />
            </FileUpload>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(fileInput(canvasElement)).toBeDisabled();
        await expect(canvas.getByRole('button', { name: /Choose a file$/ })).toBeDisabled();
        await expect(container(canvasElement)).toHaveClass('plus-file-upload-disabled');
        await expect(canvas.queryByRole('button', { name: /remove/i })).toBeNull();
    },
};

/** Focusing the field outlines the whole container with the focus ring. */
export const KeyboardFocus = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={wrap}>
            <FileUpload id="file-upload-ex-focus" label="Upload files" accept={formats} buttonText="Choose a file" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        container(canvasElement).style.transition = 'none';
        await userEvent.tab();
        await expect(container(canvasElement)).toHaveClass('plus-file-upload-focused');
        await expect(getComputedStyle(container(canvasElement)).boxShadow).toContain(tokenColor(canvasElement, '--ds-border-focused'));
    },
};

/** An invalid field keeps its danger border and still draws the focus ring. */
export const InvalidFocus = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={wrap}>
            <FileUpload
                id="file-upload-ex-invalid-focus"
                label="Upload files"
                accept={formats}
                buttonText="Choose a file"
                validation="invalid"
                validationMessage="Choose a smaller file."
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        container(canvasElement).style.transition = 'none';
        await userEvent.tab();
        const style = getComputedStyle(container(canvasElement));
        await expect(style.boxShadow).toContain(tokenColor(canvasElement, '--ds-border-focused'));
        await expect(style.borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-danger'));
    },
};

export const Interactive = (args) => (
    <div style={wrap}>
        <FileUpload
            {...args}
            accept={formats}
        />
    </div>
);

Interactive.args = {
    label: 'Upload files',
    required: true,
    description: '',
    buttonText: 'Choose a file',
    allowFolders: false,
    disabled: false,
    readOnly: false,
    validation: 'none',
    validationMessage: '',
};

const radiusOf = (root, selector) => getComputedStyle(root.querySelector(selector)).borderTopLeftRadius;
Overview.play = async ({ canvasElement }) => {
    await expect(radiusOf(canvasElement, '.plus-file-upload-container'), 'Drop zone radius is 16').toBe('16px');
};

/** Truncate and keep the list: a long file name ends mid-name in its row, and the drop zone's button text stays on one line inside the field. */
export const Overflow = {
    render: () => (
        <div style={{ width: '320px' /* demo frame */ }}>
            <FileUpload id="file-upload-overflow" label="Upload files" buttonText="Choose a file" accept={['.pdf', '.docx']}>
                <LiveFileItem name={LONG_FILE} status="done" fileType="pdf" meta="2.4 MB" removal="remove" />
                <LiveFileItem name="reflection.pdf" status="done" fileType="pdf" meta="120 KB" removal="remove" />
            </FileUpload>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expectNoSilentClip(canvasElement);
        await expectInsideWell(canvasElement.firstElementChild.firstElementChild || canvasElement.firstElementChild, canvasElement.firstElementChild);
        const rows = canvasElement.querySelectorAll('.plus-file-item');
        await expect(rows).toHaveLength(2);
        for (const row of rows) await expect(Math.round(row.getBoundingClientRect().height)).toBe(56);
        await expect(canvasElement).toHaveTextContent('.pdf');
        await expectFullTextReachable(canvasElement, canvasElement.querySelector('.plus-file-item__name'), LONG_FILE);
    },
};

// Side-by-side examples, not one view: the one-per-view redline rules skip them.
Styles.parameters = { redline: { gallery: true } };
InteractionStates.parameters = { redline: { gallery: true } };
