import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button, Frame, InlineMessage, Modal, NotificationItem, Popup, Section, SectionMessage, Sidebar } from '@/components';

/** What has focus, and what takes it, when a message, a button, a Modal or a floating Sidebar goes. */
export default {
    title: 'Components/Containers/Where focus goes next',
    tags: ['!dev', '!autodocs'],
};

const press = async (el) => {
    el.focus();
    await userEvent.keyboard('{Enter}');
};

export const DismissedMessage = {
    render: () => (
        <div className="d-flex flex-column gap-3">
            <SectionMessage dismissible>First notice</SectionMessage>
            <SectionMessage dismissible>Second notice</SectionMessage>
            <Button text="After" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const [first, second] = canvas.getAllByRole('button', { name: 'Dismiss message' });
        await press(first);
        await expect(second).toHaveFocus();
        await waitFor(() => expect(canvas.queryByText('First notice')).toBeNull());
        await expect(second).toHaveFocus();
        // Past the pause in which a second press is taken for the same one.
        await new Promise((done) => setTimeout(done, 600));
        await userEvent.keyboard('{Enter}');
        await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus();
    },
};

const Read = () => {
    const [unread, setUnread] = useState(true);
    return <NotificationItem title="Shift changed" href="#shift" unread={unread} onMarkRead={unread ? () => setUnread(false) : undefined} />;
};

export const MarkedAsRead = {
    render: () => <Read />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await press(canvas.getByRole('button', { name: 'Mark as read' }));
        await waitFor(() => expect(canvas.getByRole('link', { name: /Shift changed/ })).toHaveFocus());
    },
};

const Filtered = () => {
    const [on, setOn] = useState(true);
    return (
        <Section
            title="Students"
            filters={[{ text: 'Grade', isSelected: on }]}
            count={on ? '1 of 4' : '4 students'}
            onClearAll={() => setOn(false)}
        >
            <p>Rows</p>
        </Section>
    );
};

export const FiltersReset = {
    render: () => <Filtered />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await press(canvas.getByRole('button', { name: 'Reset filters' }));
        await waitFor(() => expect(canvas.getByRole('button', { name: /Grade/ })).toHaveFocus());
    },
};

let holding = true;

export const CancelKeepsOpen = {
    render: () => {
        const keep = (open, details) => {
            if (!open && holding) details.cancel();
        };
        return (
            <div className="d-flex gap-3">
                <Popup trigger={<Button text="Open popup" />} onOpenChange={keep}>Stays</Popup>
                <InlineMessage label="About" onOpenChange={keep}>Stays too</InlineMessage>
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const page = within(canvasElement.ownerDocument.body);
        holding = true;
        for (const name of ['Open popup', 'About']) {
            const trigger = canvas.getByRole('button', { name });
            await userEvent.click(trigger);
            await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
            await new Promise((done) => setTimeout(done, 250));
            await userEvent.keyboard('{Escape}');
            await new Promise((done) => setTimeout(done, 300));
            await expect(page.getAllByRole('dialog').length).toBeGreaterThan(0);
            await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        }
        holding = false;
        await userEvent.keyboard('{Escape}{Escape}');
        await waitFor(() => expect(page.queryAllByRole('dialog')).toHaveLength(0));
    },
};

const Deep = () => (
    <div className="d-flex gap-3">
        <Popup trigger={<Button text="One" />}>
            <Popup trigger={<Button text="Two" />}>
                <Popup trigger={<Button text="Three" />}>
                    <Button text="Last" />
                </Popup>
            </Popup>
        </Popup>
        <Button text="After" />
    </div>
);

const tabOut = async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    for (const name of ['One', 'Two', 'Three']) await press(await page.findByRole('button', { name }));
    const last = await page.findByRole('button', { name: 'Last' });
    await waitFor(() => expect(last).toHaveFocus());
    await userEvent.tab();
    await waitFor(() => expect(page.getByRole('button', { name: 'After' })).toHaveFocus());
    await waitFor(() => expect(canvasElement.ownerDocument.querySelector('.plus-popup')).toBeNull());
};

export const TabOutOfPopupsInPopups = {
    render: () => <Deep />,
    play: tabOut,
};

const DeepInModal = () => {
    const [open, setOpen] = useState(true);
    return <Modal open={open} title="Nested" onOpenChange={setOpen}><Deep /></Modal>;
};

export const TabOutOfPopupsInAModal = {
    render: () => <DeepInModal />,
    play: async (context) => {
        await tabOut(context);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(within(context.canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull());
    },
};

const Anchored = () => {
    const [node, setNode] = useState(null);
    return (
        <div className="d-flex gap-3">
            <Popup trigger={<Button text="One" />}>
                <span ref={setNode}><Button text="Beside" /></span>
                <Button text="Next" />
                <Popup open anchor={node} label="Pointed"><Button text="Pointed" /></Popup>
                <Popup open label="Loose"><Button text="Loose" /></Popup>
            </Popup>
        </div>
    );
};

/** A Popup driven by \`open\` has no trigger: the control it points at stands for one, and with none the Popup around it does. */
export const TabOutOfPopupsWithNoTrigger = {
    render: () => <Anchored />,
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        await press(await page.findByRole('button', { name: 'One' }));
        const pointed = await page.findByRole('button', { name: 'Pointed' });
        pointed.focus();
        await userEvent.tab();
        await expect(page.getByRole('button', { name: 'Next' })).toHaveFocus();
        const loose = await page.findByRole('button', { name: 'Loose' });
        loose.focus();
        await userEvent.tab();
    },
};

const Narrow = () => {
    const [active, setActive] = useState('home');
    const [area, setArea] = useState('a');
    const [profile, setProfile] = useState(false);
    return (
        <div style={{ width: 900, height: 600 }}>
            <Frame
                sidebar={(
                    <Sidebar
                        user="tutor"
                        account={{ id: 'sam', name: 'Sam Lee', role: 'Tutor' }}
                        onProfile={() => setProfile(true)}
                        activeId={active}
                        onSelect={setActive}
                    />
                )}
            >
                <p>{`Page: ${active} ${area}`}</p>
                <Button text="On the page" onClick={() => setArea('b')} />
            </Frame>
            <Modal open={profile} onOpenChange={setProfile} title="Profile">Your profile</Modal>
        </div>
    );
};

const openSidebar = async (canvas) => {
    await press(await canvas.findByRole('button', { name: 'Open sidebar' }));
    await canvas.findByRole('button', { name: 'Close sidebar' });
    // The docked Sidebar of the first, unmeasured render has left.
    await waitFor(() => expect(document.querySelector('.plus-frame__sidebar--docked')).toBeNull());
};

export const PickClosesFloatingSidebar = {
    render: () => <Narrow />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await openSidebar(canvas);
        const rows = within(await canvas.findByRole('navigation', { name: /./ }));
        await press(rows.getByRole('button', { name: 'Students' }));
        await canvas.findByText('Page: toolkit-students a');
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Close sidebar' })).toBeNull());
        const at = () => canvasElement.ownerDocument.activeElement;
        await waitFor(() => expect(at().contains(canvas.getByText('Page: toolkit-students a'))).toBe(true));
    },
};

export const ModalFromFloatingSidebarMenu = {
    render: () => <Narrow />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const page = within(canvasElement.ownerDocument.body);
        await openSidebar(canvas);
        const trigger = canvasElement.querySelector('[aria-haspopup="menu"]');
        await expect(trigger, 'the account menu').not.toBeNull();
        await press(trigger);
        await press(await page.findByRole('menuitem', { name: /Profile/ }));
        await page.findByRole('dialog', { name: 'Profile' });
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Open sidebar' })).toHaveFocus(), { timeout: 3000 });
    },
};
