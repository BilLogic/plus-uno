import React from 'react';
import PropTypes from 'prop-types';

import { DrillStack, FlagGroup } from '@/components';

import { OverFrame } from '../../shared/FrameOverlay.jsx';
import { ClipPageBody } from './ClipPage.jsx';
import { ClipsPageBody } from './ClipsPage.jsx';
import { SuggestClipBody } from './SuggestClipFlow.jsx';

/**
 * The Clips area's views, inside whichever Frame hosts it: the library, an open clip and Suggest
 * a clip, connected by the session's drill stack. A clip grows out of its card, and Back lands on it.
 */
const ClipsViews = ({ session, state, onOpenLesson, onOpenLessons, onSidebarChange }) => (
    <>
        <DrillStack
            controller={session.controller}
            renderView={(entry) => {
                if (entry.key === 'clip') {
                    return (
                        <div data-drill-record>
                            <ClipPageBody {...session.clipProps} onOpenLesson={onOpenLesson} />
                        </div>
                    );
                }
                if (entry.key === 'suggest') {
                    return (
                        <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
                            <SuggestClipBody {...session.suggestProps} onSidebarChange={onSidebarChange} />
                        </div>
                    );
                }
                return <ClipsPageBody {...session.libraryProps} state={state} onOpenLessons={onOpenLessons} />;
            }}
        />
        <OverFrame>
            <FlagGroup position="top-end" flags={session.flags} />
        </OverFrame>
    </>
);

ClipsViews.propTypes = {
    /** From `useClipsSession`. */
    session: PropTypes.object.isRequired,
    /** The library's drawn state. */
    state: PropTypes.string,
    /** Called with a lesson's title from an open clip. */
    onOpenLesson: PropTypes.func,
    /** Called with a competency id from the library. */
    onOpenLessons: PropTypes.func,
    /** Called with Suggest a clip's Sidebar, and `null` when it leaves. Keep it stable. */
    onSidebarChange: PropTypes.func,
};

export default ClipsViews;
