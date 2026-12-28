import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import SegmentedControl from '../../forms-and-inputs/SegmentedControl';
import Preferences, { createSavedPreference, usePreference } from './Preferences';

const view = createSavedPreference({ name: 'test-view', values: ['list', 'grid'] });
const PREFERENCES = [view];

const Shown = () => <p>{usePreference(view).value}</p>;
const show = () => render(<Preferences preferences={PREFERENCES} data-testid="scope"><Shown /></Preferences>);

afterEach(() => {
    view.set('list');
    window.localStorage.clear();
});

describe('Preferences', () => {
    it('shows the first value until a person chooses', () => {
        show();
        expect(screen.getByText('list')).toBeTruthy();
        expect(screen.getByTestId('scope')).toHaveAttribute('data-test-view', 'list');
    });

    it('saves a choice under a plus- key and puts it on the wrapper', () => {
        show();
        act(() => { view.set('grid'); });
        expect(screen.getByText('grid')).toBeTruthy();
        expect(screen.getByTestId('scope')).toHaveAttribute('data-test-view', 'grid');
        expect(window.localStorage.getItem('plus-test-view')).toContain('grid');
    });

    it('ignores a value that is not one of the choices', () => {
        show();
        act(() => { view.set('table'); });
        expect(screen.getByTestId('scope')).toHaveAttribute('data-test-view', 'list');
    });

    it('lets an agent change a choice through the control inside it', async () => {
        const Switch = () => (
            <SegmentedControl
                label="View"
                value={usePreference(view).value}
                onValueChange={(next) => view.set(next)}
                options={[{ value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' }]}
            />
        );
        render(<Preferences preferences={PREFERENCES} data-testid="scope"><Switch /></Preferences>);
        const agent = createAgent();
        const [{ ref }] = agent.snapshot();
        const result = await agent.act({ steps: [{ ref, action: 'setValue', args: ['grid'] }] });
        expect(result).toMatchObject({ ok: true });
        expect(screen.getByTestId('scope')).toHaveAttribute('data-test-view', 'grid');
    });
});
