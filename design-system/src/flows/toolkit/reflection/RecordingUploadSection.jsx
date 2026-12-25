import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { createFileInputController } from '@ui-sdk/react/file-input';

import { FileItem, FileUpload } from '@/components';
import { useFocusRecovery } from '@/lib/useFocusRecovery';

import { SESSION_INFORMATION_FIXTURES } from './SessionInformationStep.fixtures.js';
import { announce } from '@ui-sdk/core';

const { upload: UPLOAD } = SESSION_INFORMATION_FIXTURES;

/** The recording states that count as added: the upload finishes while the tutor answers the rest. */
export const RECORDING_ADDED = ['uploading', 'uploaded'];

/** Each file's row: its percent while uploading, the one failed file, or its size once uploaded. */
const fileRows = (files, recording) => {
    const at = UPLOAD.percents.find((p) => p.overall === recording.percent) ?? UPLOAD.percents[0];
    return files.map((file, i) => {
        if (recording.state === 'uploaded') return { file, status: 'done', meta: file.size };
        if (recording.state === 'failed' && i === UPLOAD.failedFile) return { file, status: 'error', error: 'Upload failed' };
        return { file, status: 'uploading', progress: at.files[i] };
    });
};

/**
 * The Zoom folder upload group: the file field (pick or drop), anything the
 * caller puts between the field and the list (`children`, such as Session
 * information's "I did not record this session"), then every file with its
 * own status. Session information and Report what happened both draw it.
 *
 * The recording's answer is `{ state, percent, removed }`, `removed` naming the
 * files taken out: `state` is `none`,
 * `uploading`, `failed` (one file stopped), `uploaded`, or a caller's own
 * state the group shows no files for (`not-recorded`); `percent` is the
 * overall upload percent. The upload is simulated: a pick walks the
 * fixture's percents to done, and an upload left mid-way picks up again when
 * the group shows. Remove takes that file out, and the recording with the last
 * one; Retry finishes it.
 */
const RecordingUploadSection = ({
    id,
    files,
    recording,
    onChange,
    disabled = false,
    validation = 'none',
    validationMessage,
    children,
    ...fieldProps
}) => {
    const { state, percent, removed } = recording;
    // A next step of the upload, keeping the files already taken out.
    const step = (next) => onChange(removed ? { ...next, removed } : next);
    const latest = useRef(step);
    useEffect(() => {
        latest.current = step;
    });

    useEffect(() => {
        if (state !== 'uploading' || UPLOAD.paused) return undefined;
        const timer = setTimeout(() => {
            const index = UPLOAD.percents.findIndex((p) => p.overall === percent);
            const next = UPLOAD.percents[index + 1];
            latest.current(next ? { state: 'uploading', percent: next.overall } : { state: 'uploaded', percent: 100 });
        }, UPLOAD.tickMs);
        return () => clearTimeout(timer);
    }, [state, percent]);

    // The end of an upload is said, a retried one too; the field says only that files were added.
    const before = useRef(state);
    useEffect(() => {
        if (state === 'uploaded' && (before.current === 'uploading' || before.current === 'failed')) announce('Recording uploaded');
        before.current = state;
    }, [state]);

    // Retry and Remove take their own row's button away: focus stays in the list, or goes back to the field.
    const group = useRef(null);
    useFocusRecovery(group, {
        items: '.plus-file-item',
        onto: (item) => item.querySelector('a.plus-file-item__name') ?? item,
        empty: (root) => root.querySelector('.plus-file-upload-button, .plus-file-upload-inline-action'),
    });
    const [field] = useState(createFileInputController);
    const pick = (_, { added }) => {
        if (added.length) onChange({ state: 'uploading', percent: UPLOAD.percents[0].overall });
    };
    const remove = (name) => {
        const out = [...(removed ?? []), name];
        if (files.some((file) => !out.includes(file.name))) {
            // With the file that stopped gone, the rest are up: nothing is left to retry.
            const stopped = state === 'failed' && name === files[UPLOAD.failedFile]?.name;
            onChange({ ...recording, ...(stopped ? { state: 'uploaded', percent: 100 } : null), removed: out });
            return;
        }
        field.clear();
        onChange({ state: 'none', percent: 0 });
    };
    const hasFiles = ['uploading', 'failed', 'uploaded'].includes(state);

    return (
        <div ref={group} data-testid="recording-upload" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
            <FileUpload
                {...fieldProps}
                id={id}
                description="Upload the whole Zoom folder so video, audio and chat come in together."
                allowFolders
                disabled={disabled}
                validation={validation}
                validationMessage={validationMessage}
                controller={field}
                onValueChange={pick}
            />
            {children}
            {hasFiles ? (
                <div role="group" aria-label="Files in this folder" style={{ display: 'flex', flexDirection: 'column' }}>
                    {fileRows(files, recording).filter(({ file }) => !removed?.includes(file.name)).map(({ file, ...row }) => (
                        <FileItem
                            key={file.name}
                            name={file.name}
                            fileType={file.kind === 'transcript' || file.kind === 'chat' ? 'text' : file.kind}
                            removal="remove"
                            onRemove={() => remove(file.name)}
                            onRetry={() => step({ state: 'uploaded', percent: 100 })}
                            {...row}
                        />
                    ))}
                </div>
            ) : null}
        </div>
    );
};

RecordingUploadSection.propTypes = {
    /** The file field's id, where a gap's link moves focus. */
    id: PropTypes.string,
    /** The files Zoom saved for the session, as `RECORDING_FILES` lists them. */
    files: PropTypes.arrayOf(PropTypes.shape({ kind: PropTypes.string, name: PropTypes.string, size: PropTypes.string })).isRequired,
    /** The recording's answer: `{ state, percent, removed }`. */
    recording: PropTypes.shape({ state: PropTypes.string, percent: PropTypes.number, removed: PropTypes.arrayOf(PropTypes.string) }).isRequired,
    /** Receives the next answer. */
    onChange: PropTypes.func.isRequired,
    /** Turns the field off, as "I did not record this session" does. */
    disabled: PropTypes.bool,
    /** The field's validation state, passed to FileUpload. */
    validation: PropTypes.oneOf(['none', 'invalid', 'valid']),
    /** The message under the field for its validation state. */
    validationMessage: PropTypes.string,
    /** Drawn between the field and the file list. */
    children: PropTypes.node,
};

export { RecordingUploadSection, RecordingUploadSection as RecordingUpload };
export default RecordingUploadSection;
