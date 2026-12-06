import React from 'react';

import ToolkitOverview from './ToolkitOverview.jsx';

export default {
    title: 'Flows/Toolkit/Overview',
    component: ToolkitOverview,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            page: () => <ToolkitOverview />,
        },
    },
};

export const OverviewPage = {
    name: 'Overview',
    render: () => <ToolkitOverview />,
};
