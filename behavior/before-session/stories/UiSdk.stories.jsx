import React, { useState } from 'react';
import { createAgent } from '@ui-sdk/react/agent';
import { Button } from '@ui-sdk/react/button';

/** ui-sdk alone, no PLUS code: a marked button leaves the page while the person is still being asked. */
export default { title: 'Probe ui-sdk', parameters: { layout: 'fullscreen', browserFrame: 'none' } };

const Gone = () => {
    const [shown, setShown] = useState(true);
    const [presses, setPresses] = useState(0);
    const [agent] = useState(() => createAgent({ allow: () => new Promise((resolve) => { window.answer = resolve; }) }));
    window.bare = agent;
    window.takeAway = () => setShown(false);
    return (
        <main>
            <p data-testid="presses">{presses}</p>
            <Button>Something else</Button>
            {shown ? <Button data-agent-confirm="Takes the spot" onClick={() => setPresses((n) => n + 1)}>Take spot</Button> : null}
        </main>
    );
};
export const AgentGone = { render: () => <Gone /> };
