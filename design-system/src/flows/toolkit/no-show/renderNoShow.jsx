import React from 'react';

import NoShowFlow from './NoShowFlow.jsx';

/** A story's render: the flow fills the story's window, as a page fills the app. Story args are the flow's props. */
export const renderNoShow = (args) => (
    <div style={{ blockSize: '100vh' }}>
        <NoShowFlow {...args} />
    </div>
);
