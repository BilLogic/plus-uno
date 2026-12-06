import React from 'react';

import LoginOverview from './LoginOverview.jsx';

export default {
    title: 'Flows/Login/Overview',
    component: LoginOverview,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            page: () => <LoginOverview />,
        },
    },
};

export const OverviewPage = {
    name: 'Overview',
    render: () => <LoginOverview />,
};
