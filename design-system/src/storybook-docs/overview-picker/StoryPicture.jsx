import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Spinner } from '@/components';
import { storyFrameSrc } from '@/storybook-docs/flow-parts/ScaledScreenFrame.jsx';
import { useNear } from './useNear.js';
import { requestSlot } from './loadSlots.js';
import { contentBox, fitTo } from './measure.js';

/** A story that never reports finishing is measured after this long. */
const SETTLE_TIMEOUT_MS = 8000;
/** Time for entrance motion to end before the story is measured. */
const SETTLE_MS = 600;

/**
 * A story as a small live picture: its own frame, so overlays and page-wide
 * styles stay inside it, scaled into the tile. `fit="page"` shows the whole
 * stage, for a full screen. `fit="content"` crops to what the story draws, so a
 * small part fills its tile. The frame loads when the tile nears the viewport,
 * a few at a time, and is dropped once far away.
 */
const StoryPicture = ({ storyId, stageWidth = 480, fit = 'content' }) => {
    const boxRef = useRef(null);
    const frameRef = useRef(null);
    const releaseRef = useRef(null);
    const near = useNear(boxRef);
    const [box, setBox] = useState({ width: 0, height: 0 });
    const [turn, setTurn] = useState(false);
    const [content, setContent] = useState(null);
    const [loadedDocument, setLoadedDocument] = useState(false);
    const stageHeight = Math.round((stageWidth * 5) / 8);

    useLayoutEffect(() => {
        const node = boxRef.current;
        if (!node) return undefined;
        const measure = () => setBox({ width: node.clientWidth, height: node.clientHeight });
        measure();
        if (typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    // `inert` stops clicks, but a story's own play can still take focus. It goes back to the page.
    useEffect(() => {
        let previous;
        const remember = ({ target }) => { previous = target; };
        const giveBack = () => setTimeout(() => {
            const frame = document.activeElement;
            if (frame !== frameRef.current || !frame) return;
            frame.blur();
            window.focus();
            if (previous?.isConnected) previous.focus({ preventScroll: true });
        }, 0);
        document.addEventListener('focusin', remember);
        window.addEventListener('blur', giveBack);
        return () => {
            document.removeEventListener('focusin', remember);
            window.removeEventListener('blur', giveBack);
        };
    }, []);

    useEffect(() => {
        if (!near) return undefined;
        const release = requestSlot(() => setTurn(true));
        releaseRef.current = release;
        return () => {
            release();
            setTurn(false);
            setContent(null);
            setLoadedDocument(false);
        };
    }, [near, storyId]);

    useEffect(() => {
        if (!loadedDocument) return undefined;
        const frame = frameRef.current;
        const channel = frame?.contentWindow?.__STORYBOOK_ADDONS_CHANNEL__;
        let settle;
        let done = false;
        const measureNow = () => {
            const page = { x: 0, y: 0, width: stageWidth, height: stageHeight };
            setContent(fit === 'page' ? page : contentBox(frame?.contentDocument, stageWidth, stageHeight) ?? { ...page, blank: true });
            releaseRef.current?.();
        };
        const finish = () => {
            if (done) return;
            done = true;
            settle = setTimeout(measureNow, SETTLE_MS);
        };
        const timeout = setTimeout(finish, SETTLE_TIMEOUT_MS);
        channel?.on?.('storyFinished', finish);
        if (!channel || channel.last?.('storyFinished')) finish();
        return () => {
            clearTimeout(timeout);
            clearTimeout(settle);
            channel?.off?.('storyFinished', finish);
        };
    }, [loadedDocument, fit, stageWidth, stageHeight]);

    const placed = content ? fitTo(content, box, ...(fit === 'page' ? [0, 1] : [12])) : null;

    return (
        <div ref={boxRef} className="plus-picker__frame" data-story-id={storyId} data-ready={placed ? (content.blank ? 'blank' : 'true') : undefined}>
            {placed ? null : <div className="plus-picker__waiting"><Spinner label="Loading the picture" /></div>}
            {turn ? (
                <iframe
                    ref={frameRef}
                    src={storyFrameSrc(storyId)}
                    title={storyId}
                    tabIndex={-1}
                    onLoad={() => setLoadedDocument(true)}
                    style={{
                        inlineSize: stageWidth,
                        blockSize: content ? Math.max(stageHeight, Math.ceil(content.y + content.height)) : stageHeight,
                        transform: placed ? `translate(${placed.x}px, ${placed.y}px) scale(${placed.scale})` : undefined,
                        visibility: placed ? 'visible' : 'hidden',
                    }}
                />
            ) : null}
        </div>
    );
};

StoryPicture.propTypes = {
    storyId: PropTypes.string.isRequired,
    /** The width the story is laid out at, before it is scaled to the tile. */
    stageWidth: PropTypes.number,
    fit: PropTypes.oneOf(['content', 'page']),
};

export default StoryPicture;
