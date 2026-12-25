import React, { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import * as Sdk from '@ui-sdk/react/image-cropper';
import { useDisabled } from '@/lib/disabled';
import Button from '../../buttons/Button';
import IconButton from '../../buttons/IconButton';
import Range from '../../forms-and-inputs/Range';
import Spinner from '../../progress-and-loading/Spinner';
import Icon from '../Icon';
import './ImageCropper.scss';

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

/** Formats the active crop coordinates for assistive technology, including rotation when turned. */
const cropText = (crop) => {
    if (!crop) return undefined;
    const base = `${crop.width} by ${crop.height} pixels, ${crop.x} from the left, ${crop.y} from the top`;
    return crop.rotation ? `${base}, turned ${crop.rotation} degrees` : base;
};

/**
 * The shade fills the selection and casts a huge box-shadow to dim everything outside it.
 * Box mode pads the viewport around the image for handles, so clip the shadow to the image bounds.
 */
const shadeClip = (crop, natural) => {
    if (!crop || !natural || !crop.width || !crop.height) return undefined;
    const shown = crop.rotation % 180
        ? { width: natural.height, height: natural.width }
        : natural;
    const top = crop.y / crop.height;
    const left = crop.x / crop.width;
    const right = (shown.width - crop.x - crop.width) / crop.width;
    const bottom = (shown.height - crop.y - crop.height) / crop.height;
    return {
        clipPath: `inset(${-100 * top}% ${-100 * right}% ${-100 * bottom}% ${-100 * left}% round var(--cropper-radius))`,
    };
};

/**
 * Lets people choose the part of a picture to keep in either a circle frame or a resizable box.
 * ui-sdk manages dragging, pinching, wheel, keyboard stepping, bounds, and aspect constraints.
 */
const ImageCropper = ({
    label,
    src,
    alt = '',
    shape = 'rectangle',
    mode,
    aspectRatio,
    crop,
    defaultCrop,
    onCropChange,
    onCropCommit,
    minWidth,
    minHeight,
    maxZoom = 5,
    showReset = false,
    controller,
    disabled: disabledProp = false,
    className = '',
    style,
    testId,
    ref,
    ...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const resolvedMode = mode ?? (shape === 'circle' ? 'frame' : 'box');
    const resolvedAspectRatio = aspectRatio ?? (shape === 'circle' ? 1 : undefined);

    const [ownController] = useState(() => Sdk.createImageCropperController());
    const handle = controller ?? ownController;

    const [attempt, setAttempt] = useState(0); // Try again remounts the root, which loads the picture afresh
    const [natural, setNatural] = useState(null); // { width, height } from the img's onLoad event.currentTarget
    // What Reset goes back to. A new picture has its own: the page's crop, or the one ui-sdk starts it with.
    const [start, setStart] = useState({ src, crop: crop ?? defaultCrop ?? null });
    if (start.src !== src) setStart({ src, crop: crop ?? null });

    const rootRef = useRef(null);
    const pendingZoomCommitRef = useRef(null);

    const setRootRef = useCallback(
        (node) => {
            rootRef.current = node;
            groupRef(node);
            if (typeof ref === 'function') {
                ref(node);
            } else if (ref) {
                ref.current = node;
            }
        },
        [ref, groupRef],
    );

    useEffect(() => {
        if (attempt > 0) {
            rootRef.current?.focus();
        }
    }, [attempt]);

    const handleCropChange = (next, details) => {
        onCropChange?.(next, details);
        if (details?.reason === 'image-load' && !details?.canceled) {
            setStart({ src, crop: next });
        }
    };

    // Each setZoom commits immediately, and dragging the slider fires many changes,
    // so hold zoom-input commits until the slider itself commits.
    const handleCropCommit = (next, details) => {
        if (details?.reason === 'zoom-input') {
            pendingZoomCommitRef.current = [next, details];
            return;
        }
        onCropCommit?.(next, details);
    };

    const commitZoom = () => {
        if (!pendingZoomCommitRef.current) return;
        const [next, details] = pendingZoomCommitRef.current;
        pendingZoomCommitRef.current = null;
        onCropCommit?.(next, details);
    };

    const tryAgain = () => setAttempt((n) => n + 1);

    return (
        <Sdk.ImageCropper
            key={attempt}
            ref={setRootRef}
            aria-label={label}
            src={src}
            mode={resolvedMode}
            shape={shape}
            aspectRatio={resolvedAspectRatio}
            minWidth={minWidth}
            minHeight={minHeight}
            maxZoom={maxZoom}
            crop={crop ?? undefined}
            defaultCrop={defaultCrop ?? undefined}
            onCropChange={handleCropChange}
            onCropCommit={handleCropCommit}
            disabled={disabled}
            controller={handle}
            data-testid={testId}
            className={clsx('plus-image-cropper', className)}
            style={style}
            {...props}
            tabIndex={attempt ? -1 : props.tabIndex}
        >
            {(state) => {
                const ready = !disabled && !state.loading && !state.error;
                // The icons beside the slider look as usable as it is.
                const zoomIconColor = ready ? undefined : 'disabled';
                return (
                    <>
                        <Sdk.ImageCropperViewport className="plus-image-cropper__viewport">
                            <Sdk.ImageCropperImage
                                alt={alt}
                                className="plus-image-cropper__image"
                                onLoad={(event) => {
                                    setNatural({
                                        width: event.currentTarget.naturalWidth,
                                        height: event.currentTarget.naturalHeight,
                                    });
                                }}
                            />
                            <Sdk.ImageCropperSelection
                                className="plus-image-cropper__selection"
                                data-color-mode="light"
                                aria-valuetext={cropText(state.crop)}
                            >
                                {resolvedMode === 'box' && natural && state.crop && (
                                    <span
                                        className="plus-image-cropper__shade"
                                        style={shadeClip(state.crop, natural)}
                                    />
                                )}
                                <Sdk.ImageCropperGrid className="plus-image-cropper__grid" />
                            </Sdk.ImageCropperSelection>
                            {resolvedMode === 'box' && HANDLES.map((position) => (
                                <Sdk.ImageCropperHandle
                                    key={position}
                                    position={position}
                                    className="plus-image-cropper__handle"
                                    data-color-mode="light"
                                    aria-valuetext={cropText(state.crop)}
                                />
                            ))}
                            <div className="plus-image-cropper__status" hidden={!(state.loading || state.error)}>
                                {state.loading && <Spinner label="" />}
                                {state.error && <Icon name="image" iconStyle="regular" size={16} />}
                                <span role="status">
                                    {state.loading ? 'Loading photo' : state.error ? 'Couldn’t load this photo.' : ''}
                                </span>
                                {state.error && (
                                    <Button spacing="compact" disabled={disabled} onClick={tryAgain}>
                                        Try again
                                    </Button>
                                )}
                            </div>
                        </Sdk.ImageCropperViewport>
                        {(resolvedMode === 'frame' || showReset) && (
                            <div className="plus-image-cropper__toolbar">
                                {resolvedMode === 'frame' && (
                                    <>
                                        <Icon name="magnifying-glass-minus" size={16} color={zoomIconColor} />
                                        <Range
                                            aria-label="Zoom"
                                            min={1}
                                            max={maxZoom}
                                            step={0.1}
                                            value={Math.round(state.zoom * 100) / 100}
                                            format={{ style: 'percent', maximumFractionDigits: 0 }}
                                            disabled={!ready}
                                            onValueChange={(zoom) => handle.setZoom(zoom, { reason: 'zoom-input' })}
                                            onValueCommit={commitZoom}
                                        />
                                        <Icon name="magnifying-glass-plus" size={16} color={zoomIconColor} />
                                        <IconButton
                                            appearance="subtle"
                                            icon="arrow-rotate-right"
                                            label="Rotate"
                                            disabled={!ready}
                                            onClick={() => handle.rotate(1, { reason: 'rotate-press' })}
                                        />
                                    </>
                                )}
                                {showReset && (
                                    <Button
                                        appearance="subtle"
                                        disabled={!ready}
                                        onClick={() => start.crop && handle.setCrop(start.crop)}
                                    >
                                        Reset
                                    </Button>
                                )}
                            </div>
                        )}
                    </>
                );
            }}
        </Sdk.ImageCropper>
    );
};

const cropShape = PropTypes.shape({
    x: PropTypes.number.isRequired,
    y: PropTypes.number.isRequired,
    width: PropTypes.number.isRequired,
    height: PropTypes.number.isRequired,
    rotation: PropTypes.oneOf([0, 90, 180, 270]),
    flipX: PropTypes.bool,
    flipY: PropTypes.bool,
});

ImageCropper.propTypes = {
    /** Accessible name for the cropper group, passed to `aria-label`. */
    label: PropTypes.string.isRequired,
    /** Address of the picture to crop. Omit while loading the address to show the loading state. */
    src: PropTypes.string,
    /** Alternative text describing the picture itself. */
    alt: PropTypes.string,
    /** Shape of the kept area: a rectangle or a circle. */
    shape: PropTypes.oneOf(['rectangle', 'circle']),
    /** Interaction mode: `frame` moves the photo under a still window; `box` resizes a box over the photo. */
    mode: PropTypes.oneOf(['box', 'frame']),
    /** Fixed width-to-height ratio of the crop area. Defaults to `1` for a circle and free otherwise. */
    aspectRatio: PropTypes.number,
    /** Controlled crop area in whole pixels of the turned picture, or `null` when none is set yet. */
    crop: cropShape,
    /** Starting crop area for an uncontrolled cropper. */
    defaultCrop: cropShape,
    /** Called with `(crop, details)` whenever the crop area changes. */
    onCropChange: PropTypes.func,
    /** Called with `(crop, details)` when a crop gesture or control change finishes. */
    onCropCommit: PropTypes.func,
    /** Minimum kept width in picture pixels. */
    minWidth: PropTypes.number,
    /** Minimum kept height in picture pixels. */
    minHeight: PropTypes.number,
    /** How far a person can zoom in. In a box it also sets the smallest box: 5 allows a fifth of the picture. */
    maxZoom: PropTypes.number,
    /** Shows a Reset button in the toolbar that restores the starting crop. */
    showReset: PropTypes.bool,
    /** External controller created with `createImageCropperController()` for imperative updates. */
    controller: PropTypes.object,
    /** Disables dragging, resizing, zooming, rotating, and resetting. */
    disabled: PropTypes.bool,
    /** Extra class on the root element, beside `plus-image-cropper`. */
    className: PropTypes.string,
    /** Inline style on the root element. */
    style: PropTypes.object,
    /** Maps to `data-testid` on the root element. */
    testId: PropTypes.string,
    /** Ref forwarded to the root element. */
    ref: PropTypes.oneOfType([
        PropTypes.func,
        PropTypes.shape({ current: PropTypes.any }),
    ]),
};

export default ImageCropper;
