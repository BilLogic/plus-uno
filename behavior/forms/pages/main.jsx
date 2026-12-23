// Throwaway pages. ?case=<name> draws one special case (cases.jsx);
// ?c=<component>&wrap=<a,b> draws a component nested in the wrappers, outermost first.
import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/main.scss';
import { askPerson } from '@/components';
import { startAgentBridge } from '@/lib/agentBridge.js';
import { cases } from './cases.jsx';
import { components } from './components.jsx';
import { Wrapped } from './wraps.jsx';

const params = new URLSearchParams(location.search);
// `person=1`: someone is there to answer an agent's question.
startAgentBridge({ ask: askPerson, ...(params.has('person') ? { isPersonThere: () => true } : {}) });
window.log = [];
const on = (name) => (...args) => {
    let first = args[0];
    try { first = JSON.parse(JSON.stringify(first ?? null)); } catch { first = String(first); }
    window.log.push([name, first, args[1]?.reason ?? null]);
};
window.names = { components: Object.keys(components), cases: Object.keys(cases) };

const App = () => {
    const name = params.get('case');
    if (name) {
        const Case = cases[name];
        return <Case on={on} params={params} />;
    }
    const Component = components[params.get('c') ?? 'TextField'];
    const wraps = (params.get('wrap') ?? '').split(',').filter(Boolean);
    return (
        <>
            <button id="before">Before</button>
            <Wrapped wraps={wraps}>
                <Component on={on} />
                {params.has('two') && <Component on={on} two />}
            </Wrapped>
            <button id="after">After</button>
        </>
    );
};
class Boundary extends React.Component {
    state = {};
    static getDerivedStateFromError(error) { return { error }; }
    componentDidCatch(error) { window.crashed = String(error); }
    render() { return this.state.error ? <pre id="crash">{String(this.state.error)}</pre> : this.props.children; }
}
const tree = <Boundary><App /></Boundary>;
window.unmount = () => root.unmount();
const root = createRoot(document.getElementById('root'));
root.render(params.get('strict') === '0' ? tree : <StrictMode>{tree}</StrictMode>);
