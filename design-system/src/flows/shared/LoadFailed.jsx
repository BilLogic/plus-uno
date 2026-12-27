import React, { useLayoutEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Button, EmptyState, Illustration } from '@/components';
import { borrowFocus } from '@/lib/focusable';

const HEADINGS = 'h1, h2, h3';
// A title still loading is only its skeleton, with no words to read.
const isTitled = (title) => title.isConnected && title.textContent.trim() !== '';

/**
 * Try again goes away with the failure it sits in. Focus then goes to the title
 * above it that stays, else to the page's title. A page still loading has none
 * yet, so it waits for one rather than ring the whole page; anything the person
 * does meanwhile ends the wait.
 */
const focusTitle = (region, above, chosen) => {
    const doc = region.ownerDocument;
    const find = () => {
        if (chosen?.isConnected) return chosen;
        const scope = region.isConnected ? region : (doc.querySelector('main') ?? doc.body);
        return above.findLast(isTitled) ?? [...scope.querySelectorAll(HEADINGS)].find(isTitled);
    };
    const land = () => {
        const target = find();
        if (target) borrowFocus(target).focus({ preventScroll: true });
        return Boolean(target);
    };
    if (land()) return;
    const ends = ['focusin', 'pointerdown', 'keydown'];
    const watcher = new MutationObserver(() => {
        if (land()) stop();
    });
    const stop = () => {
        watcher.disconnect();
        ends.forEach((name) => doc.removeEventListener(name, stop, true));
    };
    watcher.observe(doc.body, { childList: true, subtree: true, characterData: true });
    ends.forEach((name) => doc.addEventListener(name, stop, true));
};

/**
 * What takes the place of content that failed to load: the "Couldn't load"
 * picture, what didn't load, one line, and Try again, announced as it appears.
 */
export const LoadFailed = ({
    header,
    description,
    onRetry,
    isCompact = false,
    retryIcon,
    secondaryAction,
    focusAfter = null,
}) => {
    const action = useRef(null);
    const after = useRef(focusAfter);
    after.current = focusAfter;
    useLayoutEffect(() => {
        const node = action.current;
        // Runs while the failure is still on the page, so its surroundings can be noted.
        return () => {
            if (!node?.contains(document.activeElement)) return;
            const region = node.closest('main, [role="dialog"]') ?? node.ownerDocument.body;
            const above = [...region.querySelectorAll(HEADINGS)]
                .filter((title) => title.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);
            const chosen = after.current?.(node);
            queueMicrotask(() => {
                const active = document.activeElement;
                // Something else has taken focus: leave it there.
                if (active && active !== document.body && active.isConnected && !node.contains(active)) return;
                focusTitle(region, above, chosen);
            });
        };
    }, []);
    return (
        <EmptyState
            role="alert"
            spacing={isCompact ? 'compact' : undefined}
            image={<Illustration scene="couldnt-load" size={isCompact ? 160 : 240} />}
            header={header}
            description={description}
            primaryAction={(
                <span ref={action} style={{ display: 'contents' }}>
                    <Button appearance="primary" iconBefore={retryIcon} text="Try again" onClick={() => onRetry?.()} />
                </span>
            )}
            secondaryAction={secondaryAction}
        />
    );
};

LoadFailed.propTypes = {
    /** What didn't load: "Lessons didn’t load". */
    header: PropTypes.string.isRequired,
    /** One line on what to do, or what is kept. */
    description: PropTypes.string.isRequired,
    /** Called when Try again is pressed. */
    onRetry: PropTypes.func,
    /** In a list or a table, rather than as a whole page's content. */
    isCompact: PropTypes.bool,
    /** An icon before "Try again". */
    retryIcon: PropTypes.string,
    /** A second way out, such as a Back button. */
    secondaryAction: PropTypes.node,
    /** Where focus goes instead of the nearest title, given a node inside the failure. */
    focusAfter: PropTypes.func,
};

export default LoadFailed;
