import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { GapRow, PartPage } from './PartPage.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('PartPage template', () => {
    it('renders all six block headings in order', () => {
        render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div data-testid="mock-container">Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    builtFrom: { components: ['Button'], containers: ['Card'], patterns: ['Forms'] },
                    whereUsed: ['Log in'],
                    states: ['Default'],
                }}
                stories={{
                    Default: {
                        name: 'Default',
                        render: () => <div>Default state render</div>,
                    },
                }}
                anatomy={[{ label: 'Main container', selector: '[data-testid="mock-container"]', component: 'Card', description: 'Holds content' }]}
                rules={['A rule for testing.']}
                shared
            />,
        );

        const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
        expect(headings).toEqual([
            'The part',
            'Anatomy',
            'Built from',
            'Where used',
            'States',
            'Rules',
        ]);

        // Tag "Flow-local"
        expect(screen.getByText('Flow-local')).toBeInTheDocument();

        // Anatomy legend
        expect(screen.getByRole('list', { name: 'Anatomy legend' })).toBeInTheDocument();
        expect(screen.getByText('Main container')).toBeInTheDocument();

        // Built from tags
        expect(screen.getByText('Button')).toBeInTheDocument();
        expect(screen.getByText('Card')).toBeInTheDocument();
        expect(screen.getByText('Forms')).toBeInTheDocument();

        // Where used tags
        expect(screen.getByText('Log in')).toBeInTheDocument();

        // States
        expect(screen.getByText('Default state render')).toBeInTheDocument();

        // Rules
        expect(screen.getByText('A rule for testing.')).toBeInTheDocument();
    });

    it('marks a Core Part as "Core component" rather than "Flow-local"', () => {
        render(
            <PartPage
                part="TestCorePart"
                flow="Toolkit"
                component={() => <div>Core Part Component</div>}
                customData={{
                    name: 'Test Core Part',
                    isCore: true,
                    builtFrom: { components: ['TestCorePart'], containers: [], patterns: [] },
                    whereUsed: ['Students'],
                    states: [],
                }}
            />,
        );

        expect(screen.getByText('Core component')).toBeInTheDocument();
        expect(screen.queryByText('Flow-local')).toBeNull();
        expect(screen.getByText('TestCorePart')).toBeInTheDocument();
    });

    it('renders States block from computed list in order by story name, and adds new states without other edits', () => {
        const stories = {
            Default: {
                name: 'Default',
                render: () => <div>Live Default Render</div>,
            },
            CustomState: {
                name: 'Custom state story',
                render: () => <div>Live Custom State Render</div>,
            },
        };

        const { rerender } = render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div>Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    states: ['Default'],
                }}
                stories={stories}
            />,
        );

        expect(screen.getByText('Default')).toBeInTheDocument();
        expect(screen.getByText('Live Default Render')).toBeInTheDocument();
        expect(screen.queryByText('Custom state story')).toBeNull();

        // When a new state story is declared in the computed list, it appears with no other edits
        rerender(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div>Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    states: ['Default', 'CustomState'],
                }}
                stories={stories}
            />,
        );

        expect(screen.getByText('Custom state story')).toBeInTheDocument();
        expect(screen.getByText('Live Custom State Render')).toBeInTheDocument();
    });

    it('shows the states in one canvas with a picker when statePicker is set', async () => {
        const stories = {
            Default: {
                name: 'Default',
                render: () => <div>Live Default Render</div>,
            },
            CustomState: {
                name: 'Custom state story',
                render: () => <div>Live Custom State Render</div>,
            },
        };

        const { rerender } = render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div>Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    states: ['Default'],
                }}
                stories={stories}
                statePicker
            />,
        );

        expect(screen.queryByRole('combobox', { name: 'State' })).toBeNull();
        expect(screen.getAllByText('Default').length).toBeGreaterThan(0);
        expect(screen.getByText('Live Default Render')).toBeInTheDocument();
        expect(screen.queryByText('Live Custom State Render')).toBeNull();

        // When custom state is the active state in the computed list
        rerender(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div>Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    states: ['CustomState', 'Default'],
                }}
                stories={stories}
                statePicker
            />,
        );

        const combobox = screen.getByRole('combobox', { name: 'State' });
        await userEvent.click(combobox);
        expect(await within(document.body).findByRole('option', { name: 'Custom state story' })).toBeInTheDocument();
        expect(screen.getAllByText('Custom state story').length).toBeGreaterThan(0);
        expect(screen.getByText('Live Custom State Render')).toBeInTheDocument();
    });

    it('renders gap rows when blocks have no declared items, with static gap rows without role="status"', () => {
        render(
            <PartPage
                part="EmptyPart"
                flow="Login"
                component={() => <div>Bare Part</div>}
                customData={{
                    name: 'Empty Part',
                    builtFrom: { components: [], containers: [], patterns: [] },
                    whereUsed: [],
                    states: [],
                }}
                shared
            />,
        );

        expect(screen.getByText('No anatomy declared')).toBeInTheDocument();
        expect(screen.getByText('No components or patterns declared')).toBeInTheDocument();
        expect(screen.getByText('No screens use this part')).toBeInTheDocument();
        expect(screen.getByText('No states declared')).toBeInTheDocument();
        expect(screen.getByText('No properties declared')).toBeInTheDocument();
        expect(screen.getByText('No rules declared')).toBeInTheDocument();

        // GapRow must not have role="status"
        const gapRows = document.querySelectorAll('.plus-docs-gap-row');
        expect(gapRows.length).toBeGreaterThan(0);
        gapRows.forEach((row) => {
            expect(row.getAttribute('role')).not.toBe('status');
        });
    });

    it('renders properties table when component declares props', () => {
        const MockWithProps = () => <div>Mock</div>;
        MockWithProps.propTypes = {
            title: () => {},
            count: () => {},
        };
        MockWithProps.__docgenInfo = {
            props: {
                title: { type: { name: 'string' }, description: 'The title string', defaultValue: { value: "'hello'" } },
                count: { type: { name: 'number' }, description: 'Total count' },
            },
        };

        render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={MockWithProps}
                customData={{
                    name: 'Test Part',
                    states: [],
                }}
            />,
        );

        const propsBlock = screen.getByTestId('part-properties');
        expect(propsBlock).toBeInTheDocument();
        expect(screen.getByText('title')).toBeInTheDocument();
        expect(screen.getByText('The title string')).toBeInTheDocument();
        expect(screen.getByText('count')).toBeInTheDocument();
        expect(screen.getByText('Total count')).toBeInTheDocument();
    });

    it('shows a dash when a prop default is a function, matching props with no default', () => {
        const MockWithFunctionDefault = () => <div>Mock</div>;
        MockWithFunctionDefault.propTypes = {
            onAction: () => {},
            noDefaultProp: () => {},
        };
        MockWithFunctionDefault.__docgenInfo = {
            props: {
                onAction: { type: { name: 'func' }, description: 'Action callback' },
                noDefaultProp: { type: { name: 'string' }, description: 'No default prop' },
            },
        };

        render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={MockWithFunctionDefault}
                defaultProps={{
                    onAction: () => {},
                }}
                customData={{
                    name: 'Test Part',
                    states: [],
                }}
            />,
        );

        const propsBlock = screen.getByTestId('part-properties');
        expect(propsBlock).toBeInTheDocument();
        const rows = propsBlock.querySelectorAll('tbody tr');
        expect(rows).toHaveLength(2);
        const actionRow = Array.from(rows).find((r) => r.textContent.includes('onAction'));
        const noDefaultRow = Array.from(rows).find((r) => r.textContent.includes('noDefaultProp'));
        const actionDefault = actionRow.querySelectorAll('td')[2].textContent;
        const noDefault = noDefaultRow.querySelectorAll('td')[2].textContent;
        expect(actionDefault).toBe('—');
        expect(noDefault).toBe('—');
    });

    it('shows a dash when a prop default is an object or shape, matching function defaults', () => {
        const MockWithObjectDefault = () => <div>Mock</div>;
        MockWithObjectDefault.propTypes = {
            session: () => {},
            data: () => {},
        };
        MockWithObjectDefault.__docgenInfo = {
            props: {
                session: { type: { name: 'shape' }, description: 'Session shape', defaultValue: { value: '{ id: 1 }' } },
                data: { type: { name: 'object' }, description: 'Data object', defaultValue: { value: 'DATA_OBJ' } },
            },
        };

        render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={MockWithObjectDefault}
                defaultProps={{
                    session: { id: 1 },
                    data: {},
                }}
                customData={{
                    name: 'Test Part',
                    states: [],
                }}
            />,
        );

        const propsBlock = screen.getByTestId('part-properties');
        expect(propsBlock).toBeInTheDocument();
        const rows = propsBlock.querySelectorAll('tbody tr');
        expect(rows).toHaveLength(2);
        const sessionRow = Array.from(rows).find((r) => r.textContent.includes('session'));
        const dataRow = Array.from(rows).find((r) => r.textContent.includes('data'));
        expect(sessionRow.querySelectorAll('td')[2].textContent).toBe('—');
        expect(dataRow.querySelectorAll('td')[2].textContent).toBe('—');
    });

    it('applies fill styling across The part, Anatomy and States when partWidth="fill"', () => {
        const stories = {
            Default: {
                name: 'Default',
                render: () => <div data-testid="state-element">State render</div>,
            },
        };

        const { rerender, container } = render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div data-testid="live-element">Mock Component</div>}
                partWidth="fill"
                anatomy={[{ label: 'Main container', selector: '[data-testid="live-element"]', component: 'Card' }]}
                customData={{
                    name: 'Test Part',
                    states: ['Default'],
                }}
                stories={stories}
            />,
        );

        const liveFrame = container.querySelector('[data-part-live]');
        expect(liveFrame).toHaveStyle({ display: 'block' });
        expect(liveFrame.firstElementChild).toHaveStyle({ width: '100%' });

        const anatomySection = container.querySelector('section[aria-labelledby="heading-anatomy"]');
        const anatomyFrame = anatomySection.querySelector('div[style*="background-color: var(--ds-surface-sunken)"]');
        expect(anatomyFrame).toHaveStyle({ display: 'block' });

        const stateSection = container.querySelector('section[aria-labelledby="heading-states"]');
        const stateFrame = stateSection.querySelector('div[style*="background-color: var(--ds-surface-sunken)"]');
        expect(stateFrame).toHaveStyle({ display: 'block' });
        expect(stateFrame.firstElementChild).toHaveStyle({ width: '100%' });

        // When partWidth is omitted, frame defaults to shrink-to-fit center
        rerender(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div data-testid="live-element">Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    states: ['Default'],
                }}
                stories={stories}
            />,
        );

        const liveFrameDefault = container.querySelector('[data-part-live]');
        expect(liveFrameDefault).toHaveStyle({ display: 'flex', justifyContent: 'safe center' });
    });

    it('applies docs isolation classes (docs-story not-prose sb-unstyled) to live part, anatomy, and state frames', () => {
        const stories = {
            Default: {
                name: 'Default',
                render: () => <div data-testid="state-element">State render</div>,
            },
        };

        const { container } = render(
            <PartPage
                part="TestPart"
                flow="Login"
                component={() => <div data-testid="live-element">Mock Component</div>}
                customData={{
                    name: 'Test Part',
                    states: ['Default'],
                }}
                anatomy={[{ label: 'Part', selector: '[data-testid="live-element"]' }]}
                stories={stories}
            />,
        );

        const liveFrame = container.querySelector('[data-part-live]');
        expect(liveFrame).toHaveClass('docs-story', 'not-prose', 'sb-unstyled');

        const anatomySection = container.querySelector('section[aria-labelledby="heading-anatomy"]');
        const anatomyFrame = anatomySection.querySelector('.docs-story');
        expect(anatomyFrame).toHaveClass('docs-story', 'not-prose', 'sb-unstyled');

        const stateSection = container.querySelector('section[aria-labelledby="heading-states"]');
        const stateFrame = stateSection.querySelector('.docs-story');
        expect(stateFrame).toHaveClass('docs-story', 'not-prose', 'sb-unstyled');
    });
});
