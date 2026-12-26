import React from 'react';
import PropTypes from 'prop-types';

import { Sidebar } from '@/components';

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

/** The tutor Sidebar with the Clips row selected, on the library and on an open clip. */
const ClipsSidebar = ({ account, onInbox, ...rest }) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="clips"
        lessonsLeft={0}
        account={account}
        inboxCount={0}
        onInbox={onInbox}
        groups={CLIPS_SIDEBAR_GROUPS}
        {...rest}
    />
);

ClipsSidebar.propTypes = {
    account: PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, role: PropTypes.string }),
    onInbox: PropTypes.func.isRequired,
};

export default ClipsSidebar;
