import React from 'react';

import AppKeyFlows from './AppKeyFlows.jsx';

export default {
    title: 'Flows/App/Key flows',
    component: AppKeyFlows,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            page: () => <AppKeyFlows />,
        },
    },
};

export const KeyFlowsPage = {
    name: 'Key flows',
    render: () => <AppKeyFlows />,
};
