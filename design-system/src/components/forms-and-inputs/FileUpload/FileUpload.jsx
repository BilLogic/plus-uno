import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFocusRecovery } from '@/lib/useFocusRecovery';
import PropTypes from 'prop-types';
import { useAgentLayer } from '@/lib/agentLayer';
import { useDisabled } from '@/lib/disabled';
import { mergeProps } from '@ui-sdk/react/primitive';
import {
    createFileInputController,
    FileInput,
    FileInputDropzone,
    FileInputList,
    FileInputTrigger,
} from '@ui-sdk/react/file-input';
import { acceptedTypes, announceFiles, describeRejection, isSystemFile } from '@/lib/files';
import Button from '@/components/buttons/Button';
import useFieldId from '../useFieldId';
import { FieldCaption, FieldLabel } from '@/lib/field';
import useWrongFileDrop from '@/lib/useWrongFileDrop';
import FileUploadContext from '../_internal/FileUploadContext';
import './FileUpload.scss';

const NO_FILES = [];

function collectFileItemStatuses(children, out = []) {
    React.Children.forEach(children, (child) => {
        if (!React.isValidElement(child)) return;
        if (child.type === React.Fragment) {
            collectFileItemStatuses(child.props?.children, out);
            return;
        }
        const typeName = child.type?.displayName || child.type?.name;
        if (typeName === 'FileItem' || (child.props && 'status' in child.props && 'name' in child.props)) {
            out.push({ name: child.props.name, status: child.props.status });
        }
    });
    return out;
}

/** FileUpload: a form field that opens the platform file or folder picker, takes drops and pastes, turns away files that break its rules, and displays chosen FileItem rows below the drop zone. */
const FileUpload = ({
    id,
    label,
    labelMarker,
    required = false,
    description,
    accept,
    multiple = false,
    allowFolders = false,
    maxFiles,
    maxSize,
    minSize,
    disabled: disabledProp = false,
    readOnly = false,
    validation = 'none',
    validationMessage,
    buttonText = 'Choose a file',
    className = '',
    onValueChange,
    onReject,
    controller,
    onFocus,
    onBlur,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': labelledBy,
    'aria-describedby': describedBy,
    ...props
}) => {
    const [isDisabled, groupRef] = useDisabled(disabledProp);
    const [isFocused, setIsFocused] = useState(false);
    const [refusal, setRefusal] = useState(null);
    const wrongDrop = useWrongFileDrop();
    const [ownController] = useState(createFileInputController);
    const files = controller ?? ownController;
    const folderInput = useRef(null);
    // A removed file hands focus to the next file's name, and the last one to the button that adds more.
    const fieldRef = useRef(null);
    useFocusRecovery(fieldRef, {
        items: '.plus-file-item',
        onto: (item) => item.querySelector('a.plus-file-item__name') ?? item,
        empty: (field) => field.querySelector('.plus-file-upload-button, .plus-file-upload-inline-action'),
    });
    /** One id for the label and the button it opens: see `useFieldId` (#206). */
    const fieldId = useFieldId(id);

    const takesMany = Boolean(multiple || allowFolders);
    const rules = { accept, maxFiles, maxSize, minSize, multiple: takesMany };

    // A refusal is about the last files offered. It goes once the field moves on: the caller has something
    // newer to say, a file made room, or the field was turned off or reset.
    const now = { validation, validationMessage, disabled: isDisabled, readOnly, held: props.value?.length ?? 0 };
    const [seen, setSeen] = useState(now);
    if (Object.keys(now).some((key) => now[key] !== seen[key])) {
        setSeen(now);
        if (now.held < seen.held || ['validation', 'validationMessage', 'disabled', 'readOnly'].some((key) => now[key] !== seen[key])) {
            setRefusal(null);
        }
    }
    useEffect(() => {
        const onReset = (event) => {
            if (document.getElementById(fieldId)?.form === event.target || (props.form && props.form === event.target.id)) setRefusal(null);
        };
        document.addEventListener('reset', onReset);
        return () => document.removeEventListener('reset', onReset);
    }, [fieldId, props.form]);

    // A file the field turned away is the newest thing that happened, so it shows until the next files are taken.
    const state = refusal ? 'invalid' : validation;
    const message = refusal ?? (validation !== 'none' && validationMessage ? validationMessage : null);

    const types = acceptedTypes(accept);
    const descriptionText = description || (types.length ? `Accepted formats are ${types.join(', ')}` : null);

    const labelId = `${fieldId}-label`;
    // What names the field: the caller's own reference, else the caller's words, else the visible label.
    const namedBy = labelledBy ?? (label && !ariaLabel ? labelId : undefined);
    const actionId = `${fieldId}-action`;
    // Words that are only on the page: what a caller's `aria-labelledby` points to, or a label that is not plain text.
    // Read after every render, so an agent follows a heading that changes with it.
    const labelWordsId = `${labelId}-words`;
    const [wordsOnPage, setWordsOnPage] = useState(null);
    useLayoutEffect(() => {
        const words = (labelledBy ?? labelWordsId).split(/\s+/).filter(Boolean)
            .map((ref) => document.getElementById(ref)?.textContent?.trim())
            .filter(Boolean)
            .join(' ');
        setWordsOnPage(words || null);
    });
    // The same order as `namedBy`, else the drop area's own name.
    const agentName = (labelledBy && wordsOnPage) || ariaLabel || (typeof label === 'string' && label) || wordsOnPage || 'File upload';
    const action = allowFolders ? 'Choose files' : buttonText;
    const descriptionId = descriptionText ? `${fieldId}-description` : undefined;
    const requiredId = required ? `${fieldId}-required` : undefined;
    const validationId = message ? `${fieldId}-validation` : undefined;
    const descriptions = [describedBy, requiredId, descriptionId, validationId].filter(Boolean).join(' ') || undefined;

    const fileItems = useMemo(() => collectFileItemStatuses(children), [children]);

    const batchStatus = useMemo(() => {
        const uploadingCount = fileItems.filter((item) => item.status === 'uploading').length;
        if (uploadingCount === 0) return null;
        const doneCount = fileItems.filter((item) => item.status === 'done').length;
        const current = doneCount + uploadingCount;
        return `Uploading ${current} of ${fileItems.length}`;
    }, [fileItems]);

    const contextValue = useMemo(
        () => ({ disabled: isDisabled, readOnly }),
        [isDisabled, readOnly]
    );

    const handleFocus = (e) => {
        setIsFocused(true);
        onFocus?.(e);
    };

    const handleBlur = (e) => {
        setIsFocused(false);
        onBlur?.(e);
    };

    const handleValueChange = (value, details) => {
        // Read-only keeps its files, and still submits them, so it stays enabled and takes no change.
        if (readOnly && details.reason !== 'reset') {
            details.cancel();
            return;
        }
        setRefusal(null);
        onValueChange?.(value, details);
    };

    const handleReject = (rejected, details) => {
        if (readOnly) return;
        if (!wrongDrop.ignores(details.reason, rejected)) setRefusal(describeRejection(rejected, rules));
        onReject?.(rejected, details);
    };

    // The button is the field's control: the label names it together with its own words, and opens it when pressed.
    const control = {
        id: fieldId,
        'aria-label': ariaLabel && !namedBy ? `${ariaLabel} ${action}` : undefined,
        'aria-labelledby': namedBy && `${namedBy} ${actionId}`,
        'aria-describedby': descriptions,
        'aria-invalid': state === 'invalid' || undefined,
    };

    // A read-only field has no button, so the drop zone itself is the named stop for a keyboard and a screen reader.
    const readOnlyZone = readOnly ? {
        role: 'group',
        // Dropping a file here would otherwise open it in place of the page.
        onDragOver: (event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = 'none';
        },
        tabIndex: 0,
        id: fieldId,
        'aria-label': namedBy ? undefined : ariaLabel ?? 'File upload',
        'aria-labelledby': namedBy,
        'aria-describedby': descriptions,
    } : {};

    const Zone = readOnly ? 'div' : FileInputDropzone;

    // While it holds files it would turn away, everything in it looks off and says so. The buttons stay enabled, so focus stays put.
    const contents = (dragReject = false) => {
        const off = dragReject ? { 'aria-disabled': true, 'data-disabled': '' } : {};
        return (
            <>
                {descriptionText && (
                    <p id={descriptionId} className="plus-file-upload-description" aria-disabled={dragReject || undefined}>
                        {descriptionText}
                    </p>
                )}
                {/* `aria-required` isn't allowed on a button, so the field says it in its description. */}
                {required && <span id={requiredId} hidden>Required.</span>}

                {!readOnly && (allowFolders ? (
                    <p className="plus-file-upload-drop-line" aria-disabled={dragReject || undefined}>
                        <FileInputTrigger {...control} {...off} render={<Button appearance="subtle" spacing="compact" className="plus-file-upload-inline-action"><span id={actionId}>{action}</span></Button>} />
                        {' or '}
                        {/* A browser's picker opens files or folders, never both, so the folder has its own. What it finds goes through the field's rules. */}
                        <Button
                            appearance="subtle"
                            spacing="compact"
                            className="plus-file-upload-inline-action"
                            disabled={isDisabled}
                            {...off}
                            onClick={() => folderInput.current.click()}
                        >
                            a folder
                        </Button>
                        <input
                            ref={folderInput}
                            type="file"
                            webkitdirectory=""
                            multiple
                            hidden
                            disabled={isDisabled}
                            onChange={(event) => {
                                files.addFiles([...event.target.files].filter((file) => !isSystemFile(file)), { reason: 'picker', event: event.nativeEvent });
                                event.target.value = '';
                            }}
                        />
                        , or drop them here
                    </p>
                ) : (
                    <FileInputTrigger {...control} {...off} render={<Button appearance="primary" className="plus-file-upload-button"><span id={actionId}>{action}</span></Button>} />
                ))}
            </>
        );
    };

    /*
     * The frame holds the description and the picker control, like the shared
     * field box: focus, drag-over and validation outline this whole drop zone,
     * never the button alone. The label row sits above it; the FileItem list and
     * the validation message sit below it.
     *
     * ui-sdk's file input gives an agent the files and the actions. What the
     * field asks for, and why it turned a file away, is PLUS's own state.
     */
    const dropzone = useAgentLayer(
        {
            name: 'file-upload',
            state: {
                label: agentName,
                accept: types.length ? types.join(', ') : null,
                required,
                invalid: state === 'invalid',
                message,
                disabled: isDisabled,
                readOnly,
            },
        },
        <Zone
            {...readOnlyZone}
            onDragOver={readOnly ? readOnlyZone.onDragOver : wrongDrop.note}
            onFocus={handleFocus}
            onBlur={handleBlur}
            className={[
                'plus-file-upload-container',
                isDisabled ? 'plus-file-upload-disabled' : '',
                readOnly ? 'plus-file-upload-readonly' : '',
                state !== 'none' ? `plus-file-upload-${state}` : '',
                isFocused ? 'plus-file-upload-focused' : '',
            ].filter(Boolean).join(' ')}
        >
            {readOnly ? contents() : ({ dragReject }) => contents(dragReject)}
        </Zone>
    );

    return (
        <FileUploadContext.Provider value={contextValue}>
            <FileInput
                accept={accept}
                multiple={takesMany}
                maxFiles={maxFiles}
                maxSize={maxSize}
                minSize={minSize}
                disabled={isDisabled}
                controller={files}
                onValueChange={handleValueChange}
                onReject={handleReject}
                announcement={(change) => (readOnly || wrongDrop.ignores(change.reason, change.rejected) ? null : announceFiles(change, rules))}
                {...mergeProps(props, { ref: groupRef })}
                // `null` is an empty value, as it is in every field.
                {...(props.value === null ? { value: NO_FILES } : null)}
                className={`plus-file-upload-wrapper ${className}`.trim()}
            >
                {(label || batchStatus) && (
                    <div className="plus-file-upload-label-row">
                        {label && (
                            <FieldLabel
                                id={labelId}
                                htmlFor={readOnly ? undefined : fieldId}
                                labelMarker={labelMarker}
                                required={required}
                                disabled={isDisabled}
                            >
                                {typeof label === 'string' ? label : <span id={labelWordsId}>{label}</span>}
                            </FieldLabel>
                        )}
                        {batchStatus && (
                            <span className="plus-file-upload-batch-status" role="status" aria-live="polite">
                                {batchStatus}
                            </span>
                        )}
                    </div>
                )}

                {/* Read-only, no trigger carries the field's name to an agent, so this does. Hidden, so nothing is heard twice. */}
                {readOnly && <FileInputList hidden aria-label={agentName} />}
                {dropzone}

                {children && (
                    <div className="plus-file-upload-files">
                        {children}
                    </div>
                )}
                {/* Marks the whole field, which stays while files come and go, for handing focus on. */}
                <span ref={(node) => { fieldRef.current = node?.parentElement ?? null; }} hidden />

                {/* A refusal is already announced, with the files it is about. */}
                {message && (
                    <FieldCaption
                        messageId={validationId}
                        message={message}
                        tone={state === 'valid' ? 'success' : 'invalid'}
                        announced={!refusal}
                    />
                )}
            </FileInput>
        </FileUploadContext.Provider>
    );
};

FileUpload.propTypes = {
    id: PropTypes.string,
    /** Submits the files with a form under this name. Pass `value` too when a person can remove a file. */
    name: PropTypes.string,
    /** The visible label above the field. Pressing it opens the picker. Without one, the button is named by its own words. */
    label: PropTypes.node,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Tells a screen reader the field is required. It does not block the form. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** Help text inside the field, such as size limits. When omitted, it is built from `accept`. */
    description: PropTypes.string,
    /** File types to take, such as `['.csv']`, `'image/png'` or `'.pdf,.png'`. A file of another type is turned away, however it arrives, and the field says so. */
    accept: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
    /** Takes more than one file. New files join the ones already there. */
    multiple: PropTypes.bool,
    /** Shows the `"Choose files or a folder, or drop them here"` line and adds a second picker for a folder. Turns on `multiple`. */
    allowFolders: PropTypes.bool,
    /** The most files the field takes in all. */
    maxFiles: PropTypes.number,
    /** The largest file taken, in bytes. */
    maxSize: PropTypes.number,
    /** The smallest file taken, in bytes. */
    minSize: PropTypes.number,
    /** Your own check on each file. Return a full sentence saying what to do and the file is turned away with it. */
    validate: PropTypes.func,
    /** The files, when you hold them. */
    value: PropTypes.array,
    /** The files at first. A form reset returns to them. */
    defaultValue: PropTypes.array,
    /** Disables the picker controls and file input and dims the field and its FileItem rows. */
    disabled: PropTypes.bool,
    /** Shows the field and its files without a way to choose or remove files. */
    readOnly: PropTypes.bool,
    /** `none` (default) shows no state, `invalid` draws the error state and `valid` the success state. Pair `invalid` or `valid` with `validationMessage`. */
    validation: PropTypes.oneOf(['none', 'invalid', 'valid']),
    /** Message shown under the field for the `invalid` or `valid` state. Not shown when `validation` is `none`. */
    validationMessage: PropTypes.string,
    /** The label of the choose-file button when `allowFolders` is false. Defaults to `Choose a file`. */
    buttonText: PropTypes.string,
    className: PropTypes.string,
    style: PropTypes.object,
    /** Called with every file the field holds, and what changed: `details.added`, `details.removed` and `details.reason`. */
    onValueChange: PropTypes.func,
    /** Called with the files that were turned away, each with its `reasons`. The field already shows the message. */
    onReject: PropTypes.func,
    /** Opens the picker or adds files from elsewhere, from ui-sdk's `createFileInputController()`. */
    controller: PropTypes.object,
    onFocus: PropTypes.func,
    onBlur: PropTypes.func,
    /** The uploaded-file list (`FileItem` rows), shown below the drop zone and outside the frame. */
    children: PropTypes.node,
};

export default FileUpload;
