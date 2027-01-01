import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import SegmentedControl from '../../forms-and-inputs/SegmentedControl';
import Preferences, { createSavedPreference, usePreference } from './Preferences';
import { groupArgTypes } from '@/lib/propGroups.js';

const view = createSavedPreference({ name: 'demo-view', values: ['list', 'grid'] });
const PREFERENCES = [view];

const ViewSwitch = () => {
    const { value } = usePreference(view);
    return (
        <SegmentedControl
            label="View"
            value={value}
            onValueChange={(next) => view.set(next)}
            options={[{ value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' }]}
        />
    );
};

export default {
    title: 'Components/Utilities/Preferences',
    component: Preferences,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { description: { component: 'Keeps a saved choice, such as list or grid view, and lets styles follow it.' } },
    },
    argTypes: groupArgTypes(Preferences, {
        preferences: { control: false },
        children: { control: false },
        className: { control: false },
    }),
};

export const InUse = () => (
    <Preferences preferences={PREFERENCES}>
        <ViewSwitch />
    </Preferences>
);
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('radio', { name: 'Grid' }));
    await waitFor(() => expect(canvasElement.querySelector('[data-demo-view]')).toHaveAttribute('data-demo-view', 'grid'));
    await userEvent.click(canvas.getByRole('radio', { name: 'List' }));
};

export const Interactive = InUse.bind({});
