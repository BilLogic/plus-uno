/* A throwaway page that puts the real components on `window.H`, so each script can mount its own scene. */
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/main.scss';
import * as C from '@/components';
import * as barrel from '@/dataviz';
import * as T from '@/components/text-and-data-display/Table';
import * as sdkTree from '@ui-sdk/react/tree';
import * as sdkTrigger from '@ui-sdk/react/trigger-menu';
import * as sdkCheckbox from '@ui-sdk/react/checkbox';
import * as sdkCarousel from '@ui-sdk/react/carousel';
import * as sdkTimeline from '@ui-sdk/react/timeline';
import * as sdkWaterfall from '@ui-sdk/react/waterfall';
import * as sdkAccordion from '@ui-sdk/react/accordion';
import { useAiChat } from '@/components/ai/AiChat/AiChat';
import { startAgentBridge } from '@/lib/agentBridge';

// Some charts are not in the barrel, so take each from its own file.
const files = import.meta.glob(['../../../design-system/src/dataviz/*/*/*.jsx', '!**/*.stories.jsx', '!**/*.test.jsx'], { eager: true });
const D = { ...Object.fromEntries(Object.entries(files).filter(([, m]) => m.default).map(([f, m]) => [f.split('/').pop().replace('.jsx', ''), m.default])), ...barrel };

// As Storybook starts it, except that a script says whether a person is there to answer.
window.personIsThere = true;
startAgentBridge({ ask: C.askPerson, isPersonThere: () => window.personIsThere });

window.log = [];
const log = (...entry) => { window.log.push(entry); };
// ui-sdk with nothing of ours on it, to tell whose cause a failure is.
const sdk = { ...sdkTree, ...sdkTrigger, ...sdkCheckbox, ...sdkCarousel, ...sdkTimeline, ...sdkWaterfall, ...sdkAccordion };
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
