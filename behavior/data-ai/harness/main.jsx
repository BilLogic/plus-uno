/* A throwaway page that puts the real components on `window.H`, so each script can mount its own scene. */
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/main.scss';
import * as C from '@/components';
import * as D from '@/dataviz';
import * as T from '@/components/text-and-data-display/Table';
import * as sdkTree from '@ui-sdk/react/tree';
import * as sdkTrigger from '@ui-sdk/react/trigger-menu';
import * as sdkCheckbox from '@ui-sdk/react/checkbox';
import * as sdkCarousel from '@ui-sdk/react/carousel';
import { useAiChat } from '@/components/ai/AiChat/AiChat';
import { startAgentBridge } from '@/lib/agentBridge';

// As Storybook starts it, except that a script says whether a person is there to answer.
window.personIsThere = true;
startAgentBridge({ ask: C.askPerson, isPersonThere: () => window.personIsThere });

window.log = [];
const log = (...entry) => { window.log.push(entry); };
// ui-sdk with nothing of ours on it, to tell whose cause a failure is.
const sdk = { ...sdkTree, ...sdkTrigger, ...sdkCheckbox, ...sdkCarousel };
let root;
window.H = { React, C, D, T, sdk, useAiChat };
/** `source` is `({ h, C, D, sdk, React, log }) => Component`. The scene's setters go on `window.scene`. */
window.mount = (source, { strict = false } = {}) => {
    root?.unmount();
    document.getElementById('root').replaceChildren();
    window.log = [];
    window.scene = {};
    // eslint-disable-next-line no-new-func
    const make = new Function(`return (${source})`)();
    const Scene = make({ h: React.createElement, C, D, T, sdk, React, log, useAiChat, ...React });
    root = createRoot(document.getElementById('root'));
    const element = React.createElement(Scene);
    root.render(strict ? React.createElement(React.StrictMode, null, element) : element);
};
window.ready = true;
