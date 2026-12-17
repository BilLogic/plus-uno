import React from 'react';

import AdminOverview from './AdminOverview.jsx';

export default {
    title: 'Flows/Admin/Overview',
    component: AdminOverview,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            page: () => <AdminOverview />,
        },
    },
};

export const OverviewPage = {
    name: 'Overview',
    render: () => <AdminOverview />,
};
