import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/main.scss';
import { askPerson } from '@/components';
import { startAgentBridge } from '@/lib/agentBridge';
import * as nest from './nest.jsx';
import * as single from './single.jsx';
import * as raw from './raw.jsx';

// `log(name)` counts what ran; the scripts read it as `window.ran`.
window.ran = [];
startAgentBridge({ ask: askPerson, isPersonThere: () => true });

const pages = { ...nest, ...single, ...raw };
const name = new URLSearchParams(location.search).get('page');
const Lab = pages[name];
const root = createRoot(document.getElementById('root'));
window.unmountLab = () => root.unmount();
root.render(<StrictMode>{Lab ? <Lab /> : <ul>{Object.keys(pages).map((key) => <li key={key}><a href={`?page=${key}`}>{key}</a></li>)}</ul>}</StrictMode>);
