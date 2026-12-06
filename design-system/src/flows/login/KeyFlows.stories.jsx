import React from 'react';

import LoginKeyFlows from './LoginKeyFlows.jsx';

export default {
    title: 'Flows/Login/Key flows',
    component: LoginKeyFlows,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            page: () => <LoginKeyFlows />,
        },
    },
};

export const KeyFlowsPage = {
    name: 'Key flows',
    render: () => <LoginKeyFlows />,
};
