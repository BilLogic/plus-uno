import React from 'react';

import HomeOverview from './HomeOverview.jsx';

export default {
    title: 'Flows/Home/Overview',
    component: HomeOverview,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            page: () => <HomeOverview />,
        },
    },
};

export const OverviewPage = {
    name: 'Overview',
    render: () => <HomeOverview />,
};
