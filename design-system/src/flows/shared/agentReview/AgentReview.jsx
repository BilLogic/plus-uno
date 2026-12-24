import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';

import {
    Button, Flag, FlagGroup, Heading, Icon, IconButton, PanelBody, PanelCloseAction, PanelContainer, PanelHeader, SectionMessage, StatusTag, usePanelControl, VisuallyHidden,
} from '@/components';
import { useAgentLayer } from '@/lib/agentLayer';
import { PLAN_ENTRY } from '@/lib/agentReview';
import { getOverlayPortalRoot } from '@/lib/overlay';
import './AgentReview.scss';

/**
 * What a review of an agent's changes is drawn from. A table uses
 * `ReviewHeader`, `ReviewName`, `ReviewChange`, `ReviewReason` and
 * `ReviewDecision` in its own rows; a page with no such table puts
 * `ReviewList` in the Frame's Panel. Both take the one object from
 * `useAgentReview`, which picks the view, so only one ever draws.
 *
 * Every button here sits inside `data-agent-hidden`: an agent can neither read
 * nor press it, so it can't answer its own plan.
 */

const reviewShape = PropTypes.shape({ view: PropTypes.oneOf(['table', 'list']) });
const changeShape = PropTypes.shape({ id: PropTypes.string.isRequired });

const NOT_SET = 'Not set';

/** What to do about a save that hangs. A reload shows what is saved, but would drop an open review or an Undo still waiting. */
const whatNext = ({ isUndoHeld, heldBecause }) => {
    if (isUndoHeld) return 'Keep this page open. Your Undo is waiting.';
    return heldBecause ? 'Finish this review, then reload the page.' : 'Reload the page to see what’s saved.';
};

/** The review's own buttons, which a second Enter would press. */
const REVIEW_BUTTONS = '.plus-agent-review-actions button, .plus-agent-review-group-head button, .plus-agent-review-result button';

/** Where focus goes from the last Flag: back, but to a change's name and not its buttons, or to the review if the old place is gone. */
const afterFlag = (before, review) => {
    if (before && !before.matches(REVIEW_BUTTONS)) return null;
    return before?.closest('tr, li')?.querySelector('.plus-agent-review-name') ?? review.placeToGo();
};

/**
 * Takes the agent's plan, and shows a save that failed after its review had
 * closed, or that has had no answer. Draw it once, in the Page of the Frame whose Panel has the list, for
 * as long as the page is open. Its elements sit at the end of the document,
 * because a Panel that floats puts the Page out of an agent's reach.
 */
export const AgentReviewStatus = ({ review }) => {
    // How the list would open decides whether it can show beside what a person is typing.
    const { panelRef, lost, unsure } = review;
    const panel = usePanelControl();
    useEffect(() => { panelRef.current = panel; }, [panelRef, panel]);
    const entry = useAgentLayer(
        {
            name: PLAN_ENTRY,
            state: {
                isOpen: review.isReviewing,
                isWaiting: review.isWaiting,
                noLongerApplies: review.noLongerApplies,
                canUndo: review.canUndo,
                leftOut: review.leftOut,
                left: review.left.length,
                saved: review.saved,
                outOfDate: review.changes.filter((change) => change.state === 'outdated').length,
            },
            actions: { proposeChanges: (changes) => review.propose(changes) },
        },
        <span role="group" aria-label="Changes to review" className="visually-hidden" data-agent-confirm="Opens changes for a person to review" />,
    );
    // A press with the pointer has no second Enter behind it.
    const isByPointer = useRef(false);
    const root = getOverlayPortalRoot();
    return root && createPortal(
        <>
            {entry}
            <div data-agent-hidden="">
                {(lost || unsure) && (
                    <FlagGroup
                        aria-label="Changes that did not save"
                        onPointerDownCapture={() => { isByPointer.current = true; }}
                        onKeyDownCapture={() => { isByPointer.current = false; }}
                        finalFocus={(before) => (before && isByPointer.current ? null : afterFlag(before, review))}
                    >
                        {lost && (
                            <Flag appearance="error" title={lost} defaultExpanded actions={[{ text: 'Got it', onClick: review.dismissLost }]} onOpenChange={(open) => !open && review.dismissLost()}>
                                The page shows what is saved. Make the change there.
                            </Flag>
                        )}
                        {unsure && (
                            <Flag appearance="warning" title={unsure} defaultExpanded actions={[{ text: 'Got it', onClick: review.dismissUnsure }]} onOpenChange={(open) => !open && review.dismissUnsure()}>
                                {[review.leftOutText, whatNext(review)].filter(Boolean).join(' ')}
                            </Flag>
                        )}
                    </FlagGroup>
                )}
            </div>
        </>,
        root,
    );
};

AgentReviewStatus.propTypes = { review: reviewShape.isRequired };

/** The changed record's name. Focus lands here after a decision, so the next press decides nothing by accident. `isFirst` is where focus goes as the Panel opens, instead of on Undo all; a Dialog starts only on what Tab can reach. */
export const ReviewName = ({ review, change, className, children, isFirst = false }) => (
    <span
        ref={review.refFor(change.id)}
        tabIndex={isFirst ? 0 : -1}
        data-autofocus={isFirst ? '' : undefined}
        className={clsx('plus-agent-review-name', className)}
    >
        {children ?? change.name}
    </span>
);

ReviewName.propTypes = { review: reviewShape.isRequired, change: changeShape.isRequired, className: PropTypes.string, children: PropTypes.node, isFirst: PropTypes.bool };

/** The old value and the new one, or the value alone once decided. `current` draws the first, such as the table's own menu, so a person can still change it. */
export const ReviewChange = ({ review, change, current }) => (
    <span className="plus-agent-review-change">
        {current ?? <StatusTag appearance={review.toneOf(change, change.from)}>{change.from ?? NOT_SET}</StatusTag>}
        {change.state === 'open' && (
            <>
                <Icon name="arrow-right" size={12} />
                <VisuallyHidden>to</VisuallyHidden>
                <StatusTag appearance={review.toneOf(change, change.to)}>{change.to}</StatusTag>
            </>
        )}
    </span>
);

ReviewChange.propTypes = { review: reviewShape.isRequired, change: changeShape.isRequired, current: PropTypes.node };

/** Why the agent wants it, or what became of it: out of date, not saved, or saved as something else. */
export const ReviewReason = ({ review, change }) => (
    <span className={clsx('plus-agent-review-reason', !(change.state === 'open' && (change.needsLook || change.hasFailed)) && 'plus-agent-review-reason--quiet')}>
        {review.reasonOf(change)}
    </span>
);

ReviewReason.propTypes = { review: reviewShape.isRequired, change: changeShape.isRequired };

/** Keep and Undo for one change. */
export const ReviewDecision = ({ review, change }) => (
    <span className="plus-agent-review-actions" data-agent-hidden="">
        <IconButton icon="check" label={`Keep ${change.to} for ${change.name}`} appearance="subtle" spacing="compact" onClick={() => review.keep(change)} />
        <IconButton icon="rotate-left" label={`Undo ${change.to} for ${change.name}`} appearance="subtle" spacing="compact" onClick={() => review.undo(change)} />
    </span>
);

ReviewDecision.propTypes = { review: reviewShape.isRequired, change: changeShape.isRequired };

const UndoAll = ({ review }) => (review.undoAllLabel
    ? <Button appearance="subtle" spacing="compact" text={review.undoAllLabel} onClick={review.undoAll} />
    : null);
const KeepRoutine = ({ review }) => (review.routine.length > 0
    ? <Button appearance="primary" spacing="compact" text={review.routineLabel} onClick={review.keepRoutine} />
    : null);

/** What came of the review, with one Undo for all of it. */
const ReviewResult = ({ review }) => (
    <div ref={review.refFor('result')} tabIndex={-1} role="group" aria-label="Review finished" className="plus-agent-review-result" data-agent-hidden="">
        {/* It is announced, so the message is not an alert as well. The list closes from its own header. */}
        <SectionMessage
            role="presentation"
            appearance={review.saved > 0 ? 'success' : 'secondary'}
            dismissible={review.view === 'table'}
            onDismiss={review.close}
            actions={review.canUndo ? [{ text: 'Undo', onClick: review.undoSaved }] : undefined}
        >
            {review.result}
        </SectionMessage>
    </div>
);

/** Over a table under review: how many changes are left, and the buttons for several. Then what came of it. */
export const ReviewHeader = ({ review }) => {
    if (review.isFinished) return <div className="plus-agent-review-header"><ReviewResult review={review} /></div>;
    const { routine, toCheck, title } = review;
    return (
        <div role="group" aria-label={title} className="plus-agent-review-header plus-agent-review-bar">
            <span>
                <strong>{`${title}.`}</strong>
                {toCheck > 0 && (routine.length > 0 || toCheck === review.changes.length) ? ` Check ${toCheck} yourself.` : ''}
            </span>
            <span className="plus-agent-review-actions" data-agent-hidden="">
                <UndoAll review={review} />
                <KeepRoutine review={review} />
            </span>
        </div>
    );
};

ReviewHeader.propTypes = { review: reviewShape.isRequired };

/** One change in the list: whose it is, the two buttons, the values where they are not in the heading, and why. */
const ReviewItem = ({ review, change, isFirst, hasValues }) => (
    <li className={clsx('plus-agent-review-item', !hasValues && 'plus-agent-review-item--compact')}>
        <div className="plus-agent-review-item-head">
            <span>
                <ReviewName review={review} change={change} isFirst={isFirst} />
                {change.where && <span className="plus-agent-review-where">{change.where}</span>}
            </span>
            {change.state === 'open' && <ReviewDecision review={review} change={change} />}
        </div>
        {change.state === 'open' && hasValues && <ReviewChange review={review} change={change} />}
        <ReviewReason review={review} change={change} />
    </li>
);

const ReviewGroup = ({ title, changes, first, review, hasValues = true, action }) => (changes.length > 0 ? (
    <section className="plus-agent-review-group">
        <div className="plus-agent-review-group-head">
            <Heading size="xxs">{title}</Heading>
            {action}
        </div>
        <ul>
            {changes.map((change) => <ReviewItem key={change.id} review={review} change={change} isFirst={change === first} hasValues={hasValues} />)}
        </ul>
    </section>
) : null);

/**
 * The same review as a list beside the page, for changes that are not all rows
 * of one table on screen. Goes in the Frame's `panel` with `panelKind="ai"`,
 * open while `review.view` is `list`, with `panelTakesFocus={review.takesFocus}`
 * so it takes focus from nobody. The review goes there too when the table does
 * not fit the screen. Draws nothing when the table has the review.
 */
export const ReviewList = ({ review }) => {
    if (review.view !== 'list') return null;
    const { changes, routine, routineValue } = review;
    const toCheck = changes.filter((change) => change.state === 'open' && change.needsLook);
    // Out of date, or saved as something else: nothing to decide, but the person should see it.
    const settled = changes.filter((change) => change.state !== 'open' && review.reasonOf(change));
    const shown = changes.filter((change) => toCheck.includes(change) || settled.includes(change));
    const first = review.left[0];
    return (
        <PanelContainer aria-label="Changes to review" className={clsx('plus-agent-review-panel', review.isReviewing && 'plus-agent-review-panel--open')} data-agent-keeps-open={review.heldBecause}>
            <PanelHeader
                title={review.title}
                actions={(
                    <span className="plus-agent-review-actions" data-agent-hidden="">
                        {review.isReviewing && <UndoAll review={review} />}
                        <PanelCloseAction onClick={review.close} />
                    </span>
                )}
            />
            <PanelBody>
                <div className="plus-agent-review-list">
                    {review.isFinished && <ReviewResult review={review} />}
                    {review.isReviewing && (
                        <>
                            <ReviewGroup title={toCheck.length > 0 ? 'Check these yourself' : 'Changed since'} changes={shown} first={first} review={review} />
                            <ReviewGroup
                                title={routineValue ? `Marked ${routineValue}` : 'Routine changes'}
                                changes={routine}
                                first={first}
                                review={review}
                                hasValues={!routineValue}
                                action={<span data-agent-hidden=""><KeepRoutine review={review} /></span>}
                            />
                        </>
                    )}
                </div>
            </PanelBody>
        </PanelContainer>
    );
};

ReviewList.propTypes = { review: reviewShape.isRequired };
