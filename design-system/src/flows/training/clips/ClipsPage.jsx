import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, PageHeader, SectionMessage, Sidebar } from '@/components';
import { Frame, Page } from '@/templates';

import ClipLibrarySection from './ClipLibrarySection.jsx';
import { CLIPS, CLIPS_PAGE, MALIK_REED } from './fixtures.js';

export { ClipLibrarySection };

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Notifications', 'Navigation'];

/** The groups the tutor Sidebar draws on Clips: the same rows as on Lessons. */
const CLIPS_SIDEBAR_GROUPS = [
    { id: 'training', items: [{ id: 'clips', text: 'Clips', icon: 'circle-play' }] },
    {
        id: 'toolkit',
        items: [
            { id: 'reflections', text: 'Reflections', icon: 'file-lines' },
            { id: 'feedback', text: 'Feedback', icon: 'message', count: 2, countLabel: '2 unseen feedback items' },
        ],
    },
];

/** The tutor Sidebar with the Clips row selected. */
const ClipsSidebar = ({ account, onInbox }) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="clips"
        lessonsLeft={0}
        account={account}
        inboxCount={0}
        onInbox={onInbox}
        groups={CLIPS_SIDEBAR_GROUPS}
    />
);

ClipsSidebar.propTypes = {
    account: PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, role: PropTypes.string }),
    onInbox: PropTypes.func.isRequired,
};

/**
 * The body of the Clips page (everything inside the Frame): the page header
 * with Suggest a clip, a welcome on the first visit, then the Clip library.
 */
export const ClipsPageBody = ({ state = 'library', clips = CLIPS, onSuggest, onOpenClip, onOpenLessons, onRetry }) => {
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
        <Page header={<PageHeader title="Clips" actions={<Button appearance="primary" text="Suggest a clip" onClick={onSuggest} />} />}>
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
                    savedIds={data.savedIds}
                    status={data.status}
                    defaultView={data.view}
                    defaultCompetency={data.competency}
                    defaultSearch={data.search}
                    onOpenClip={onOpenClip}
                    onOpenLessons={onOpenLessons}
                    onRetry={onRetry}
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
 * Suggest a clip reports through a callback, and nothing opens yet.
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
