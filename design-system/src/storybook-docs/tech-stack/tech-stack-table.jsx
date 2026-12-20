import React from 'react';
import { DocsTable } from '@/storybook-docs/ds-docs-layout.jsx';

import pkg from '../../../../package.json';

/** One row per package PLUS builds on. `pkg` is the name in `package.json`, whose pin is the version shown; a row without one says where its version comes from. */
export const TECH_STACK = [
    { name: 'ui-sdk', pkg: '@ui-sdk/react', usedFor: 'Headless behavior, drag and agent layer for interactive components (with @ui-sdk/core)', wrappedBy: 'Calendar, Button, Icon button, Link button, Link icon button, Close button, Filter button, Text field, Text area, Search field, Fieldset, Checkbox, Checkbox group, Radio, Radio group, Choice grid, Accordion, Tabs, Sidebar, Section, Evidence block, AI sources, AI question block (new and migrated components move here)', id: 'get-started-develop-ui-sdk' },
    { name: 'Base UI', pkg: '@base-ui/react', usedFor: 'Headless behavior for components not yet moved to ui-sdk', wrappedBy: 'Popup, Tooltip, Modal, Toggle, Range, Rating, Dropdown menu, Spotlight, Segmented control, Date picker, Panel, Frame, AI components', id: 'get-started-develop-base-ui' },
    { name: 'Font Awesome Free', version: '7.2.0', usedFor: 'Icon glyphs', wrappedBy: 'Icon', id: 'get-started-develop-font-awesome' },
    { name: 'Highcharts', pkg: 'highcharts', usedFor: 'Chart rendering (non-commercial license)', wrappedBy: 'Data visualizations chart components, via highcharts-react-official', id: 'get-started-develop-highcharts' },
    { name: 'Motion', pkg: 'motion', usedFor: 'Interruptible spring presence and height transitions', wrappedBy: 'Flag, Accordion, TreeSelect, TreeTable', id: 'get-started-develop-motion' },
    { name: 'Pragmatic drag and drop', pkg: '@atlaskit/pragmatic-drag-and-drop', usedFor: 'Legacy drag and drop (superseded for new work by ui-sdk)', wrappedBy: 'Tag input' },
];

export const versionOf = (row) => row.version ?? pkg.dependencies[row.pkg];

export const TechStackTable = () => (
    <DocsTable>
        <thead>
            <tr>
                <th scope="col">Package</th>
                <th scope="col">Version</th>
                <th scope="col">Used for</th>
                <th scope="col">Wrapped by</th>
            </tr>
        </thead>
        <tbody>
            {TECH_STACK.map((row) => (
                <tr key={row.name}>
                    <td>
                        {row.id ? <a href={`?path=/docs/${row.id}--docs`}>{row.name}</a> : row.name}
                    </td>
                    <td>{versionOf(row)}</td>
                    <td>{row.usedFor}</td>
                    <td>{row.wrappedBy}</td>
                </tr>
            ))}
        </tbody>
    </DocsTable>
);
