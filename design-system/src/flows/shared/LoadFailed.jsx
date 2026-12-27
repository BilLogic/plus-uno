import React, { useLayoutEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Button, EmptyState, Illustration } from '@/components';
import { borrowFocus } from '@/lib/focusable';

/**
 * Try again goes away with the failure it sits in. Focus then goes to the title
 * above it that stays, or to the nearest part of the page that does.
 */
const titlesAbove = (node) => [...(node.closest('main, [role="dialog"]') ?? node.ownerDocument.body).querySelectorAll('h1, h2, h3')]
    .filter((title) => title.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);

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
            const parts = [];
            for (let part = node.parentElement; part && part !== document.body; part = part.parentElement) parts.push(part);
            const titles = titlesAbove(node);
            const chosen = after.current?.(node);
            queueMicrotask(() => {
                const active = document.activeElement;
                // Something else has taken focus: leave it there.
                if (active && active !== document.body && active.isConnected && !node.contains(active)) return;
                // A title still loading is only its skeleton, with no words to read.
                const target = [chosen, titles.findLast((title) => title.isConnected && title.textContent.trim()), ...parts]
                    .find((el) => el?.isConnected);
                borrowFocus(target)?.focus({ preventScroll: true });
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
