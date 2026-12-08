import React from 'react';

import HomeKeyFlows from './HomeKeyFlows.jsx';

export default {
    title: 'Flows/Home/Key flows',
    component: HomeKeyFlows,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            page: () => <HomeKeyFlows />,
        },
    },
};

export const KeyFlowsPage = {
    name: 'Key flows',
    render: () => <HomeKeyFlows />,
};
