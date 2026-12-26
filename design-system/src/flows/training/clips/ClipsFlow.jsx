import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Frame } from '@/components';

import { FrameOverlayHost } from '../../shared/FrameOverlay.jsx';
import ClipsSidebar from './ClipsSidebar.jsx';
import ClipsViews from './ClipsViews.jsx';
import { MALIK_REED } from './fixtures.js';
import useClipsSession, { useClipsFocus } from './useClipsSession.jsx';

/** The patterns the Clips journey follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Common actions', 'Notifications', 'Navigation'];

/**
 * The Clips journey in one Frame: the library, watching a clip and suggesting one, with what the
 * tutor saved, liked, wrote and started kept in memory between them.
 */
const ClipsFlow = ({ account = MALIK_REED, state, onInbox = () => {}, onOpenLesson, onOpenLessons, ...sends }) => {
    const root = useRef(null);
    const session = useClipsSession({ account, ...sends });
    const [inner, setInner] = useState(null);
    useClipsFocus(session.controller, root);

    return (
        <div ref={root} style={{ blockSize: '100%' }}>
            <FrameOverlayHost>
                <Frame
                    sidebarDocked
                    sidebar={(
                        <ClipsSidebar
                            account={account}
                            onInbox={onInbox}
                            {...(inner ?? { onSelect: (id) => { if (id === 'clips') session.openLibrary(); } })}
                            onBack={inner ? session.controller.climb : undefined}
                        />
                    )}
                >
                    <ClipsViews session={session} state={state} onOpenLesson={onOpenLesson} onOpenLessons={onOpenLessons} onSidebarChange={setInner} />
                </Frame>
            </FrameOverlayHost>
        </div>
    );
};

ClipsFlow.propTypes = {
    /** The tutor. */
    account: PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, role: PropTypes.string }),
    /** The library's drawn state. */
    state: PropTypes.string,
    onInbox: PropTypes.func,
    /** Called with a lesson's title. */
    onOpenLesson: PropTypes.func,
    /** Called with a competency id. */
    onOpenLessons: PropTypes.func,
    /** Called with a clip's id and whether it is now saved. Return a promise that rejects to put it back. */
    onSave: PropTypes.func,
    /** Called with a clip's id and whether it is now liked. Return a promise that rejects to put it back. */
    onLike: PropTypes.func,
    /** Called with a clip's id and `{ text, at }`. */
    onPostComment: PropTypes.func,
    /** Called with a clip's id, a comment and whether it is now liked. */
    onLikeComment: PropTypes.func,
    /** Called with a clip's id and the tutor's own comment, once its Undo is gone. */
    onDeleteComment: PropTypes.func,
    /** Called with the suggestion that was sent. */
    onSuggestSubmit: PropTypes.func,
    /** Called with a suggestion left for later. */
    onSaveDraft: PropTypes.func,
    /** Copies a clip's link; the clipboard by default. */
    copyLink: PropTypes.func,
};

export default ClipsFlow;
