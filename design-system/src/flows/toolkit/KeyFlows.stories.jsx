import React from 'react';

import ToolkitKeyFlows from './ToolkitKeyFlows.jsx';

export default {
    title: 'Flows/Toolkit/Key flows',
    component: ToolkitKeyFlows,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            page: () => <ToolkitKeyFlows />,
        },
    },
};

export const KeyFlowsPage = {
    name: 'Key flows',
    render: () => <ToolkitKeyFlows />,
};
