import React from 'react';

import ReportFlow from './ReportFlow.jsx';

/** A story's render: the flow fills the story's window, as a page fills the app. Story args are the flow's props. */
export const renderReport = (args) => (
    <div style={{ blockSize: '100vh' }}>
        <ReportFlow {...args} />
    </div>
);
