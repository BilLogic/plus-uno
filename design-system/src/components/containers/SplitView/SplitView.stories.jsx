import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import SplitView, { SplitViewHandle, SplitViewPane } from './SplitView';

export default {
    title: 'Components/Containers/Split view',
    component: SplitView,
    tags: ['!dev', '!autodocs', 'new'],
    parameters: { docs: { description: { component: 'Two or more panes a person resizes against each other.' } } },
};

/* demo frame: a split view fills a box that has a size */
const Box = ({ children, height = 240 }) => <div style={{ height, maxWidth: 640 }}>{children}</div>;
const Text = ({ title, children }) => (
    <div style={{ padding: 'var(--pad-x-md)' }}>
        <strong>{title}</strong>
        <p>{children}</p>
    </div>
);

export const Overview = () => (
    <Box>
        <SplitView>
            <SplitViewPane defaultSize={60} minSize={30}><Text title="Recording">Algebra, Tuesday 4 PM.</Text></SplitViewPane>
            <SplitViewHandle label="Resize transcript" />
            <SplitViewPane minSize={20}><Text title="Transcript">Let's start with the second problem.</Text></SplitViewPane>
        </SplitView>
    </Box>
);

Overview.play = async ({ canvasElement }) => {
    const handle = within(canvasElement).getByRole('separator', { name: 'Resize transcript' });
    await waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '60'));
    await userEvent.tab();
    await expect(handle).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(handle).toHaveAttribute('aria-valuenow', '61');
    await userEvent.keyboard('{Home}');
    await expect(handle).toHaveAttribute('aria-valuenow', '30');
    await userEvent.keyboard('{End}');
    await expect(handle).toHaveAttribute('aria-valuenow', '80');
    await userEvent.keyboard('{ArrowLeft>20/}');
    await expect(handle).toHaveAttribute('aria-valuenow', '60');
    handle.blur();
};

export const Stacked = () => (
    <Box height={320}>
        <SplitView orientation="vertical">
            <SplitViewPane defaultSize={55} minSize={25}><Text title="Session notes">Jordan finished two problems.</Text></SplitViewPane>
            <SplitViewHandle label="Resize history" />
            <SplitViewPane minSize={25}><Text title="History">Three sessions this month.</Text></SplitViewPane>
        </SplitView>
    </Box>
);

export const Collapsible = () => (
    <Box>
        <SplitView>
            <SplitViewPane defaultSize={30} minSize={20} collapsible><Text title="Students">Jordan, Iris, Sam.</Text></SplitViewPane>
            <SplitViewHandle label="Resize students" />
            <SplitViewPane minSize={40}><Text title="Jordan">Goal: two skills a week.</Text></SplitViewPane>
        </SplitView>
    </Box>
);

Collapsible.play = async ({ canvasElement }) => {
    const handle = within(canvasElement).getByRole('separator', { name: 'Resize students' });
    await waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '30'));
    handle.focus();
    await userEvent.keyboard('{Enter}');
    await expect(handle).toHaveAttribute('aria-valuenow', '0');
    await userEvent.keyboard('{Enter}');
    await expect(handle).toHaveAttribute('aria-valuenow', '30');
    handle.blur();
};

export const RightToLeft = () => <div dir="rtl"><Overview /></div>;

RightToLeft.play = async ({ canvasElement }) => {
    const handle = within(canvasElement).getByRole('separator', { name: 'Resize transcript' });
    await waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '60'));
    handle.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(handle).toHaveAttribute('aria-valuenow', '61');
    handle.blur();
};
