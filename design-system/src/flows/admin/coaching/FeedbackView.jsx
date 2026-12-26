import React, { useState } from 'react';
import PropTypes from 'prop-types';

import CoachReviewTable from './CoachReviewTable.jsx';
import FollowUpsTable from './FollowUpsTable.jsx';

export const COACH_REVIEWS = 'reviews';
export const FOLLOW_UPS_VIEW = 'follow-ups';

const VIEWS = [{ value: COACH_REVIEWS, label: 'Coach reviews' }, { value: FOLLOW_UPS_VIEW, label: 'Follow-ups' }];

/**
 * Admin › Coaching, Feedback: the coach reviews to check before tutors read
 * them, and the follow-ups on earlier advice. It opens on the coach reviews
 * when drafts are ready, and on Follow-ups on every other day.
 */
const FeedbackView = ({ held, follow, now, defaultView, reviews, followUps, isActive = true, panelContainer, onPanelOpenChange, status = 'ready', onRetry }) => {
    const [view, setView] = useState(defaultView ?? (now >= held.wraps.draftedAt ? COACH_REVIEWS : FOLLOW_UPS_VIEW));
    const viewFilter = { key: 'view', label: 'View', value: view, options: VIEWS, onChange: setView };
    const shared = { now, viewFilter, status, onRetry };
    return view === COACH_REVIEWS
        ? <CoachReviewTable {...reviews} {...shared} held={held} isActive={isActive} panelContainer={panelContainer} onPanelOpenChange={onPanelOpenChange} />
        : <FollowUpsTable {...followUps} {...shared} follow={follow} />;
};

FeedbackView.propTypes = {
    held: PropTypes.object.isRequired,
    follow: PropTypes.object.isRequired,
    now: PropTypes.string.isRequired,
    /** The list it opens on. The coach reviews when drafts are ready, or Follow-ups. */
    defaultView: PropTypes.oneOf([COACH_REVIEWS, FOLLOW_UPS_VIEW]),
    /** How the coach reviews open: any of `CoachReviewTable`'s `default` props. */
    reviews: PropTypes.object,
    /** How Follow-ups opens: any of `FollowUpsTable`'s `default` props. */
    followUps: PropTypes.object,
    isActive: PropTypes.bool,
    panelContainer: PropTypes.object,
    onPanelOpenChange: PropTypes.func,
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    onRetry: PropTypes.func,
};

export default FeedbackView;
