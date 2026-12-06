import React from 'react';

import AppOverview from './AppOverview.jsx';

export default {
    title: 'Flows/App/Overview',
    component: AppOverview,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            page: () => <AppOverview />,
        },
    },
};

export const OverviewPage = {
    name: 'Overview',
    render: () => <AppOverview />,
};
