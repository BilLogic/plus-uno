import React from 'react';

import ReflectionFlow from './ReflectionFlow.jsx';

/** A story's render: the flow fills the story's window, as a page fills the app. Story args are the shell's props. */
export const renderReflection = (args) => (
    <div style={{ blockSize: '100vh' }}>
        <ReflectionFlow {...args} />
    </div>
);
