import React from 'react';
import { DocsLink } from '@/storybook-docs/foundation-page.jsx';
import { C, RefTable } from '@/storybook-docs/foundation-blocks.jsx';

import taxonomy from '../../../../storybook.taxonomy.json';
import { components as COMPONENTS } from '../../../agent-views/components.json';
import { components as REGISTRY } from '../../../figma/component-registry.json';
import uiSdkGuide from '../../../../docs/engineering/ui-sdk.md?raw';

const TWINS = /<!-- plus-twins:start -->([\s\S]*?)<!-- plus-twins:end -->/;
const namesIn = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);

const parts = new Set(COMPONENTS.flatMap((c) => c.behavior?.parts ?? []));

/** The module a ui-sdk component is imported from. The twins table drops the package, and Flag's toast comes from core. */
const moduleOf = (sdk) => (parts.has(`core/${sdk}`) && !parts.has(`react/${sdk}`) ? `@ui-sdk/core/${sdk}` : `@ui-sdk/react/${sdk}`);

/** The generated table of PLUS twins in `docs/engineering/ui-sdk.md`: which PLUS components import each ui-sdk component. */
const twins = uiSdkGuide.match(TWINS)[1].split('\n').filter((line) => line.startsWith('| `')).map((line) => {
    const [sdk, own, inside] = line.split('|').slice(1, 4).map(namesIn);
    return { sdk: moduleOf(sdk[0]), own, inside };
});

const inTwins = new Set(twins.flatMap((row) => [...row.own, ...row.inside]));

/** Components the twins table leaves out because they import ui-sdk's behaviors and none of its components. */
const coreOnly = COMPONENTS.filter((c) => c.behavior?.parts.length && !inTwins.has(c.name)).map((c) => c.name);

export const UI_SDK_ROWS = [...twins, ...(coreOnly.length ? [{ sdk: '@ui-sdk/core', own: coreOnly, inside: [] }] : [])];

const key = (name) => name.replace(/[^a-z0-9]/gi, '').toLowerCase();
const SIDEBAR_NAMES = new Map([...Object.values(taxonomy.componentGroups).flat(), ...taxonomy.aiComponents].map((name) => [key(name), name]));

/** A component's sidebar name; one with no page of its own is its export name in sentence case. */
export const displayName = (component) => SIDEBAR_NAMES.get(key(component))
    ?? component.replace(/([a-z])([A-Z])/g, (_, a, b) => `${a} ${b.toLowerCase()}`).replace(/^Ai /, 'AI ');

/** The id of the docs page a component is on, or null for a part with no page of its own. The registry has no entry for a container or Table, whose id is its folder and name. */
export const pageId = (component) => {
    const registered = REGISTRY[component]?.code?.storybookId;
    if (registered) return registered.replace(/--docs$/, '');
    const group = COMPONENTS.find((c) => c.name === component)?.group;
    // A sidebar name of two words ("Date input") puts a hyphen in the page's id.
    const name = SIDEBAR_NAMES.get(key(component)) ?? component;
    return group ? `components-${group}-${name.toLowerCase().replace(/ /g, '-')}` : null;
};

const Names = ({ of }) => of.map((component, i) => {
    const id = pageId(component);
    return (
        <React.Fragment key={component}>
            {i > 0 && ', '}
            {id ? <DocsLink id={id}>{displayName(component)}</DocsLink> : displayName(component)}
        </React.Fragment>
    );
});

/** Each ui-sdk component with the PLUS components built on it, read from generated files so it follows the imports. */
export const UiSdkTable = () => (
    <RefTable
        head={['ui-sdk', 'PLUS components built on it', 'Also inside']}
        rows={UI_SDK_ROWS.map(({ sdk, own, inside }) => [<span style={{ display: 'inline-block', minWidth: 'max-content' }}><C>{sdk}</C></span>, <Names of={own} />, inside.length ? <Names of={inside} /> : '—'])}
    />
);
