import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, PageHeader, SectionMessage, Frame, Page } from '@/components';

import ClipLibrarySection from './ClipLibrarySection.jsx';
import ClipsSidebar from './ClipsSidebar.jsx';
import { CLIPS, CLIPS_PAGE, MALIK_REED } from './fixtures.js';

export { ClipLibrarySection };

/** The page header's button, for the focus to come back to from Suggest a clip. */
export const SUGGEST_ROW = 'suggest-a-clip';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Notifications', 'Navigation'];

/**
 * The body of the Clips page (everything inside the Frame): the page header
 * with Suggest a clip, a welcome on the first visit, then the Clip library.
 */
export const ClipsPageBody = ({
    state = 'library', clips = CLIPS, savedIds, hasDraft = false, library, onSuggest, onOpenClip, onOpenLessons, onRetry,
}) => {
    const data = CLIPS_PAGE[state];
    const [isWelcomeOpen, setWelcomeOpen] = useState(Boolean(data.isFirstVisit));
    const bodyRef = useRef(null);
    const isFocusingLibrary = useRef(false);

    // The welcome leaves from under focus, so focus goes on to the library's heading.
    useEffect(() => {
        if (isWelcomeOpen || !isFocusingLibrary.current) return;
        isFocusingLibrary.current = false;
        const heading = [...(bodyRef.current?.querySelectorAll('h2') ?? [])].find((h) => h.textContent === 'Clip library');
        if (!heading) return;
        heading.tabIndex = -1;
        heading.focus();
    }, [isWelcomeOpen]);

    const dismissWelcome = () => {
        isFocusingLibrary.current = true;
        setWelcomeOpen(false);
    };

    return (
        <Page header={<PageHeader title="Clips" actions={<Button appearance="primary" text={hasDraft ? 'Continue your suggestion' : 'Suggest a clip'} onClick={onSuggest} data-drill-row={SUGGEST_ROW} />} />}>
            <div ref={bodyRef} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                {isWelcomeOpen ? (
                    <SectionMessage appearance="info" title="Welcome to Clips" onDismiss={dismissWelcome}>
                        Short video moments from real PLUS sessions, grouped by competency. Student names are muted and faces are blurred.
                    </SectionMessage>
                ) : null}
                <ClipLibrarySection
                    // A drawn state starts the library afresh: its view, competency and search.
                    key={state}
                    clips={clips}
                    savedIds={savedIds ?? data.savedIds}
                    status={data.status}
                    defaultView={data.view}
                    defaultCompetency={data.competency}
                    defaultSearch={data.search}
                    onOpenClip={onOpenClip}
                    onOpenLessons={onOpenLessons}
                    onRetry={onRetry}
                    {...library}
                />
            </div>
        </Page>
    );
};

ClipsPageBody.propTypes = {
    /**
     * Which drawn state the page opens in: `library` (grouped by competency), `seeAll` (one competency),
     * `filtered` (a search with no match), `saved`, `savedEmpty`, `firstVisit`, `loading` or `error`.
     */
    state: PropTypes.oneOf(Object.keys(CLIPS_PAGE)),
    /** Every clip in the library, newest first. */
    clips: PropTypes.arrayOf(PropTypes.object),
    /** The ids of the clips the tutor saved, when the host keeps them. When omitted, the drawn state's own. */
    savedIds: PropTypes.arrayOf(PropTypes.string),
    /** A suggestion was started and not sent: the page header's button goes on with it. */
    hasDraft: PropTypes.bool,
    /** The library's `view`, `competency` and `search` with their change handlers, when the host keeps them. */
    library: PropTypes.object,
    /** Suggest a clip, in the page header. */
    onSuggest: PropTypes.func,
    /** Called with a clip's id when its card is opened. */
    onOpenClip: PropTypes.func,
    /** Called with a competency id from its "Lessons in this competency" button. */
    onOpenLessons: PropTypes.func,
    /** Try again, when the clips could not load. */
    onRetry: PropTypes.func,
};

/**
 * Training › Clips: the view-only library of session clips, grouped by the
 * eight tutoring competencies, in the Frame with the PLUS Sidebar. Everything
 * is read from fixtures in memory; opening a clip, a competency's lessons or
 * Suggest a clip reports through a callback. `ClipsFlow` opens them.
 */
const ClipsPage = ({ account = MALIK_REED, onInbox = () => {}, ...bodyProps }) => (
    <Frame sidebarDocked sidebar={<ClipsSidebar account={account} onInbox={onInbox} />}>
        <ClipsPageBody {...bodyProps} />
    </Frame>
);

ClipsPage.propTypes = {
    ...ClipsPageBody.propTypes,
    /** The tutor in the Sidebar's account row. */
    account: PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, role: PropTypes.string }),
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default ClipsPage;
