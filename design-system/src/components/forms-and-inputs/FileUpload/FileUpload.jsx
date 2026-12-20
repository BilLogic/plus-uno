import React, { useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useAgentLayer } from '@/lib/agentLayer';
import { resolveLegacyProps } from '@/lib/legacyProps';
import Button from '@/components/forms-and-inputs/Button';
import useFieldId from '../useFieldId';
import { LabelMarker } from '@/lib/field';
import Icon from '../../images-and-icons/Icon';
import FileUploadContext from '../_internal/FileUploadContext';
import './FileUpload.scss';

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

/** FileUpload: a form field that opens the platform file or folder picker, accepts drops, and displays chosen FileItem rows below the drop zone. */
const FileUpload = (rawProps) => {
    const {
        id,
        name,
        label,
        labelMarker,
        required = false,
        description,
        acceptedFormats,
        allowFolders = false,
        disabled = false,
        readOnly = false,
        validation = 'none',
        validationMessage,
        buttonText = 'Choose a file',
        className = '',
        style,
        onChange,
        onDrop,
        onFocus,
        onBlur,
        children,
        ...props
    } = resolveLegacyProps('FileUpload', rawProps);
    const [isFocused, setIsFocused] = useState(false);
    const [isDragOver, setIsDragOver] = useState(false);
    const dragDepthRef = useRef(0);
    const fileInputRef = useRef(null);
    const folderInputRef = useRef(null);
    /** One id for the label and the file input — see `useFieldId` (#206). */
    const fieldId = useFieldId(id);
    const state = validation;

    const descriptionId = `${fieldId}-description`;
    const validationId = state !== 'none' && validationMessage
        ? `${fieldId}-validation`
        : undefined;

    const setFolderInputNode = (node) => {
        folderInputRef.current = node;
        if (node) {
            node.setAttribute('webkitdirectory', '');
            node.setAttribute('directory', '');
        }
    };

    const fileItems = useMemo(() => collectFileItemStatuses(children), [children]);

    const batchStatus = useMemo(() => {
        const uploadingCount = fileItems.filter((item) => item.status === 'uploading').length;
        if (uploadingCount === 0) return null;
        const doneCount = fileItems.filter((item) => item.status === 'done').length;
        const current = doneCount + uploadingCount;
        return `Uploading ${current} of ${fileItems.length}`;
    }, [fileItems]);

    const contextValue = useMemo(
        () => ({ isDisabled: disabled, isReadOnly: readOnly }),
        [disabled, readOnly]
    );

    const handleFocus = (e) => {
        setIsFocused(true);
        if (onFocus) onFocus(e);
    };

    const handleBlur = (e) => {
        setIsFocused(false);
        if (onBlur) onBlur(e);
    };

    const handleButtonClick = (e) => {
        e.preventDefault();
        if (!disabled && !readOnly && fileInputRef.current) {
            fileInputRef.current.click();
        }
    };

    const handleFolderClick = (e) => {
        e.preventDefault();
        if (!disabled && !readOnly && folderInputRef.current) {
            folderInputRef.current.click();
        }
    };

    const handleFileChange = (e) => {
        if (disabled || readOnly) return;
        if (onChange) {
            onChange(e);
        }
    };

    const handleDragEnter = (e) => {
        if (disabled || readOnly) return;
        e.preventDefault();
        dragDepthRef.current += 1;
        setIsDragOver(true);
    };

    const handleDragOver = (e) => {
        if (disabled || readOnly) return;
        e.preventDefault();
        if (!isDragOver) setIsDragOver(true);
    };

    const handleDragLeave = (e) => {
        if (disabled || readOnly) return;
        e.preventDefault();
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) {
            setIsDragOver(false);
        }
    };

    const handleDrop = (e) => {
        dragDepthRef.current = 0;
        setIsDragOver(false);
        if (disabled || readOnly) {
            e.preventDefault();
            return;
        }
        e.preventDefault();
        if (onDrop) {
            onDrop(e);
            return;
        }
        if (onChange && (e.dataTransfer?.files?.length || e.dataTransfer?.items?.length)) {
            onChange({
                ...e,
                dataTransfer: e.dataTransfer,
                target: { ...e.target, files: e.dataTransfer?.files ?? [] },
            });
        }
    };

    const validationIcon = state === 'invalid' ? (
        <Icon name="triangle-exclamation" />
    ) : state === 'valid' ? (
        <Icon name="circle-check" />
    ) : null;

    // Build description text
    const descriptionText = description || (acceptedFormats && acceptedFormats.length > 0
        ? `Accepted formats are ${acceptedFormats.join(', ')}`
        : null);

    // Build accept attribute for file input (.zip works as an ordinary file when listed)
    const acceptAttribute = acceptedFormats && acceptedFormats.length > 0
        ? acceptedFormats.join(',')
        : undefined;

    const multiple = Boolean(allowFolders || props.multiple);
    const shownMessage = state !== 'none' && validationMessage ? validationMessage : null;

    const fileInput = useAgentLayer(
        {
            name: 'file-upload',
            state: {
                files: fileItems,
                accept: acceptAttribute ?? null,
                multiple,
                required,
                invalid: state === 'invalid',
                message: shownMessage,
                disabled,
                readOnly,
            },
            actions: {
                open: () => fileInputRef.current?.click(),
                addFiles: (files) => {
                    const list = Array.from(files ?? []);
                    const nextFiles = multiple ? list : list.slice(0, 1);
                    if (onChange) {
                        const target = { files: nextFiles, name, id: fieldId };
                        onChange({ target, currentTarget: target });
                    } else {
                        onDrop?.({ dataTransfer: { files: nextFiles }, preventDefault() {} });
                    }
                },
            },
        },
        <input
            ref={fileInputRef}
            type="file"
            id={fieldId}
            name={name}
            accept={acceptAttribute}
            multiple={multiple}
            disabled={disabled}
            onChange={handleFileChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onClick={readOnly ? (event) => event.preventDefault() : undefined}
            onKeyDown={readOnly ? (event) => { if (event.key === 'Enter' || event.key === ' ') event.preventDefault(); } : undefined}
            className="plus-file-upload-input"
            aria-label={label ? undefined : 'File upload'}
            {...props}
            aria-describedby={[
                props['aria-describedby'],
                descriptionText ? descriptionId : undefined,
                validationId,
            ].filter(Boolean).join(' ') || undefined}
            aria-required={required || undefined}
            aria-invalid={state === 'invalid' || undefined}
            aria-readonly={readOnly || undefined}
        />
    );

    return (
        <FileUploadContext.Provider value={contextValue}>
            <div
                className={`plus-file-upload-wrapper ${className}`}
                style={style}
            >
                {(label || batchStatus) && (
                    <div className="plus-file-upload-label-row">
                        {label && (
                            <label htmlFor={fieldId} className={`plus-file-upload-label ${disabled ? 'plus-file-upload-label-disabled' : ''}`}>
                                {label}<LabelMarker marker={labelMarker} isRequired={required} />
                            </label>
                        )}
                        {batchStatus && (
                            <span className="plus-file-upload-batch-status" role="status" aria-live="polite">
                                {batchStatus}
                            </span>
                        )}
                    </div>
                )}

                {/*
                 * The frame holds the description and the picker control, like the
                 * shared field box: focus, drag-over and validation outline this whole
                 * drop zone, never the button alone. The label row sits above it; the
                 * FileItem list and the validation message sit below it.
                 */}
                <div
                    onDragEnter={handleDragEnter}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={[
                        'plus-file-upload-container',
                        disabled ? 'plus-file-upload-disabled' : '',
                        readOnly ? 'plus-file-upload-readonly' : '',
                        state !== 'none' ? `plus-file-upload-${state}` : '',
                        isFocused ? 'plus-file-upload-focused' : '',
                        isDragOver ? 'plus-file-upload-drag-over' : '',
                    ].filter(Boolean).join(' ')}
                >
                    {descriptionText && (
                        <p id={descriptionId} className="plus-file-upload-description">
                            {descriptionText}
                        </p>
                    )}

                    <div className="plus-file-upload-button-container">
                        {fileInput}
                        {allowFolders && (
                            <input
                                ref={setFolderInputNode}
                                type="file"
                                multiple
                                tabIndex={-1}
                                aria-hidden="true"
                                disabled={disabled}
                                onChange={handleFileChange}
                                className="plus-file-upload-input"
                            />
                        )}
                        {!readOnly && (
                            allowFolders ? (
                                <p className="plus-file-upload-drop-line">
                                    <Button
                                        appearance="subtle"
                                        spacing="compact"
                                        className="plus-file-upload-inline-action"
                                        disabled={disabled}
                                        onClick={handleButtonClick}
                                        onFocus={handleFocus}
                                        onBlur={handleBlur}
                                    >
                                        Choose files
                                    </Button>
                                    {' or '}
                                    <Button
                                        appearance="subtle"
                                        spacing="compact"
                                        className="plus-file-upload-inline-action"
                                        disabled={disabled}
                                        onClick={handleFolderClick}
                                        onFocus={handleFocus}
                                        onBlur={handleBlur}
                                    >
                                        a folder
                                    </Button>
                                    , or drop them here
                                </p>
                            ) : (
                                <Button
                                    text={buttonText}
                                    appearance="primary"
                                    disabled={disabled}
                                    onClick={handleButtonClick}
                                    onFocus={handleFocus}
                                    onBlur={handleBlur}
                                />
                            )
                        )}
                    </div>
                </div>

                {children && (
                    <div className="plus-file-upload-files">
                        {children}
                    </div>
                )}

                {state !== 'none' && validationMessage && (
                    <div
                        id={validationId}
                        className={`plus-file-upload-validation plus-file-upload-validation-${state}`}
                    >
                        {validationIcon}
                        <span className="plus-file-upload-validation-message">{validationMessage}</span>
                    </div>
                )}
            </div>
        </FileUploadContext.Provider>
    );
};

FileUpload.propTypes = {
    id: PropTypes.string,
    name: PropTypes.string,
    /** The visible label above the field. Without one, the file input is named "File upload". */
    label: PropTypes.node,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Sets `aria-required` on the file input. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** @deprecated Use `required`. */
    isRequired: PropTypes.bool,
    /** Help text inside the field, such as size limits. When omitted, it is built from `acceptedFormats`. */
    description: PropTypes.string,
    acceptedFormats: PropTypes.arrayOf(PropTypes.string),
    /** Shows the `"Choose files or a folder, or drop them here"` line and enables picking or dropping a folder. */
    allowFolders: PropTypes.bool,
    /** Disables the picker controls and file input and dims the field and its FileItem rows. */
    disabled: PropTypes.bool,
    /** @deprecated Use `disabled`. */
    isDisabled: PropTypes.bool,
    /** Shows the field and its files without a way to choose or remove files. */
    readOnly: PropTypes.bool,
    /** @deprecated Use `readOnly`. */
    isReadOnly: PropTypes.bool,
    /** `none` (default) shows no state, `invalid` draws the error state and `valid` the success state. Pair `invalid` or `valid` with `validationMessage`. */
    validation: PropTypes.oneOf(['none', 'invalid', 'valid']),
    /** Message shown under the field for the `invalid` or `valid` state. Not shown when `validation` is `none`. */
    validationMessage: PropTypes.string,
    /** The label of the choose-file button when `allowFolders` is false. Defaults to `Choose a file`. */
    buttonText: PropTypes.string,
    className: PropTypes.string,
    style: PropTypes.object,
    onChange: PropTypes.func,
    /** Called with the drop event when files or folders are dropped onto the drop zone. */
    onDrop: PropTypes.func,
    onFocus: PropTypes.func,
    onBlur: PropTypes.func,
    /** The uploaded-file list (`FileItem` rows), shown below the drop zone and outside the frame. */
    children: PropTypes.node,
};

export default FileUpload;
