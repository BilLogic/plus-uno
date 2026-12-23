import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import { HeadingLevelContext } from '@/lib/headingLevel';
import { Button, ButtonItem, DropdownMenu, Popup, TextField } from '@/components';
import Accordion from './Accordion';

const items = [
    { value: 'one', header: 'Session notes', body: 'Notes from the session.' },
    { value: 'two', header: 'Goals', body: 'Goals for next week.' },
    { value: 'three', header: 'Progress', body: 'Three of four sets done.' },
];

const renderAccordion = (props = {}) => render(
    <MotionPreferenceContext.Provider value>
        <Accordion items={items} {...props} />
    </MotionPreferenceContext.Provider>,
);

describe('Accordion — interaction and disclosure', () => {
    it('opens and closes by click, Enter and Space', async () => {
        const user = userEvent.setup();
        renderAccordion();
        const trigger = screen.getByRole('button', { name: 'Session notes' });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');

        await user.click(trigger);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText('Notes from the session.')).toBeInTheDocument();

        await user.click(trigger);
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await waitFor(() => expect(screen.getByText('Notes from the session.')).not.toBeVisible());

        trigger.focus();
        await user.keyboard('{Enter}');
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await user.keyboard(' ');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    it('closes the previous item in single mode and keeps both open in multiple mode', async () => {
        const user = userEvent.setup();
        const { unmount } = renderAccordion({ defaultValue: 'one' });
        expect(screen.getByRole('button', { name: 'Session notes' })).toHaveAttribute('aria-expanded', 'true');
        await user.click(screen.getByRole('button', { name: 'Goals' }));
        expect(screen.getByRole('button', { name: 'Session notes' })).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByRole('button', { name: 'Goals' })).toHaveAttribute('aria-expanded', 'true');
        unmount();

        renderAccordion({ multiple: true, defaultValue: ['one'] });
        await user.click(screen.getByRole('button', { name: 'Goals' }));
        expect(screen.getByRole('button', { name: 'Session notes' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: 'Goals' })).toHaveAttribute('aria-expanded', 'true');
    });

    it('supports uncontrolled, controlled, and null (nothing open)', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const Controlled = () => {
            const [val, setVal] = useState(null);
            return (
                <MotionPreferenceContext.Provider value>
                    <Accordion
                        items={items}
                        value={val}
                        onValueChange={(next, details) => {
                            onValueChange(next, details);
                            setVal(next);
                        }}
                    />
                </MotionPreferenceContext.Provider>
            );
        };
        render(<Controlled />);
        expect(screen.queryByText('Notes from the session.')).toBeNull();
        await user.click(screen.getByRole('button', { name: 'Session notes' }));
        expect(onValueChange).toHaveBeenCalledWith('one', expect.objectContaining({ reason: 'trigger-press' }));
        expect(screen.getByText('Notes from the session.')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Session notes' }));
        expect(onValueChange).toHaveBeenLastCalledWith(null, expect.objectContaining({ reason: 'trigger-press' }));
        await waitFor(() => expect(screen.getByText('Notes from the session.')).not.toBeVisible());
    });

    it('keeps disabled triggers aria-disabled in the tab order and never opens them', async () => {
        const user = userEvent.setup();
        render(
            <MotionPreferenceContext.Provider value>
                <Accordion>
                    <Accordion.Item value="a" header="Available">Open body</Accordion.Item>
                    <Accordion.Item value="b" header="Unavailable" disabled>Secret body</Accordion.Item>
                </Accordion>
            </MotionPreferenceContext.Provider>,
        );
        const available = screen.getByRole('button', { name: 'Available' });
        const unavailable = screen.getByRole('button', { name: 'Unavailable' });
        expect(unavailable).toHaveAttribute('aria-disabled', 'true');

        await user.tab();
        expect(available).toHaveFocus();
        await user.tab();
        expect(unavailable).toHaveFocus();

        await user.keyboard('{Enter}');
        await user.click(unavailable);
        expect(unavailable).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByText('Secret body')).toBeNull();
    });

    it('accepts numeric keys and hands back the original numbers', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(
            <MotionPreferenceContext.Provider value>
                <Accordion defaultValue={1} onValueChange={onValueChange}>
                    <Accordion.Item value={1} header="First">First body</Accordion.Item>
                    <Accordion.Item value={2} header="Second">Second body</Accordion.Item>
                </Accordion>
            </MotionPreferenceContext.Provider>,
        );
        expect(screen.getByText('First body')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Second' }));
        expect(onValueChange).toHaveBeenCalledWith(2, expect.anything());
        expect(screen.getByText('Second body')).toBeInTheDocument();
    });

    it('keeps closed panels inert, aria-hidden, without hidden, and hides the body after closing', async () => {
        const user = userEvent.setup();
        const { container } = renderAccordion({ defaultValue: 'one' });
        const regions = container.querySelectorAll('.plus-accordion-region');
        expect(regions[0]).not.toHaveAttribute('inert');
        expect(regions[0]).not.toHaveAttribute('aria-hidden');
        expect(regions[0]).not.toHaveAttribute('hidden');
        expect(regions[1]).toHaveAttribute('inert');
        expect(regions[1]).toHaveAttribute('aria-hidden', 'true');
        expect(regions[1]).not.toHaveAttribute('hidden');

        await user.click(screen.getByRole('button', { name: 'Session notes' }));
        expect(regions[0]).toHaveAttribute('inert');
        expect(regions[0]).toHaveAttribute('aria-hidden', 'true');
        expect(regions[0]).not.toHaveAttribute('hidden');
        await waitFor(() => expect(screen.getByText('Notes from the session.')).not.toBeVisible());
    });

    it('keeps what was typed in a section after it closes, and mounts nothing before it first opens', async () => {
        const user = userEvent.setup();
        render(
            <MotionPreferenceContext.Provider value>
                <Accordion items={[{ value: 'a', header: 'Notes', body: <TextField label="Anything else?" /> }]} />
            </MotionPreferenceContext.Provider>,
        );
        const header = screen.getByRole('button', { name: 'Notes' });
        expect(screen.queryByLabelText('Anything else?')).toBeNull();
        await user.click(header);
        await user.type(screen.getByLabelText('Anything else?'), 'More practice');
        await user.click(header);
        await waitFor(() => expect(screen.getByLabelText('Anything else?')).not.toBeVisible());
        await user.click(header);
        await waitFor(() => expect(screen.getByLabelText('Anything else?')).toBeVisible());
        expect(screen.getByLabelText('Anything else?')).toHaveValue('More practice');
    });

    it('closes a menu opened from inside when the page closes the section, and it stays closed', async () => {
        const body = <DropdownMenu trigger={<Button text="More" />}><ButtonItem>Edit</ButtonItem></DropdownMenu>;
        const ui = (value) => <Accordion items={[{ value: 'a', header: 'Notes', body }]} value={value} />;
        const { rerender } = render(ui('a'));
        fireEvent.pointerDown(screen.getByRole('button', { name: 'More' }));
        fireEvent.click(screen.getByRole('button', { name: 'More' }));
        await screen.findByRole('menuitem', { name: 'Edit' });
        rerender(ui(null));
        await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'Edit' })).toBeNull());
        rerender(ui('a'));
        await waitFor(() => expect(screen.getByRole('button', { name: 'More' })).toBeVisible());
        expect(screen.queryByRole('menuitem', { name: 'Edit' })).toBeNull();
    });

    it('closes a popup opened from inside, telling the page', async () => {
        const onOpenChange = vi.fn();
        const body = <Popup trigger={<Button text="Why" />} open onOpenChange={onOpenChange} title="Reason">Because</Popup>;
        const ui = (value) => <Accordion items={[{ value: 'a', header: 'Notes', body }]} value={value} />;
        const { rerender } = render(ui('a'));
        await screen.findByText('Because');
        rerender(ui(null));
        await waitFor(() => expect(screen.queryByText('Because')).toBeNull());
        expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    });

    it('moves focus to the header when a panel that holds focus closes', async () => {
        const items = [{ value: 'a', header: 'Notes', body: <button type="button">Edit</button> }];
        const { rerender } = render(<Accordion items={items} value="a" />);
        screen.getByRole('button', { name: 'Edit' }).focus();
        rerender(<Accordion items={items} value={null} />);
        await waitFor(() => expect(screen.getByRole('button', { name: 'Notes' })).toHaveFocus());
    });

    it('uses the next heading level and names each open region by its header', () => {
        render(
            <HeadingLevelContext.Provider value={2}>
                <Accordion items={items} defaultValue="one" />
            </HeadingLevelContext.Provider>,
        );
        const heading = screen.getByRole('heading', { level: 3, name: 'Session notes' });
        expect(heading).toBeInTheDocument();
        const region = screen.getByRole('region', { name: 'Session notes' });
        expect(within(region).getByText('Notes from the session.')).toBeInTheDocument();
    });

    it('reports the item opened from a default value', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(
            <MotionPreferenceContext.Provider value>
                <Accordion defaultValue="1" onValueChange={onValueChange}>
                    <Accordion.Item value="1" header="First">Body one</Accordion.Item>
                    <Accordion.Item value="2" header="Second">Body two</Accordion.Item>
                </Accordion>
            </MotionPreferenceContext.Provider>,
        );
        expect(screen.getByText('Body one')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Second' }));
        expect(onValueChange).toHaveBeenCalledWith('2', expect.anything());
        expect(screen.getByText('Body two')).toBeInTheDocument();
    });
});

describe('Accordion — agent layer', () => {
    it('exposes name, open items, and actions, and ignores disabled items', async () => {
        const agent = createAgent();
        render(
            <MotionPreferenceContext.Provider value>
                <Accordion aria-label="Session details" defaultValue="one">
                    <Accordion.Item value="one" header="Session notes">Notes body</Accordion.Item>
                    <Accordion.Item value="two" header="Goals">Goals body</Accordion.Item>
                    <Accordion.Item value="three" header="Locked" disabled>Locked body</Accordion.Item>
                </Accordion>
            </MotionPreferenceContext.Provider>,
        );

        const snap = agent.snapshot();
        const entry = snap.find((c) => c.component === 'accordion');
        expect(entry).toBeDefined();
        expect(entry.label).toBe('Session details');
        expect(entry.value).toEqual(['one']);

        await agent.act({ steps: [{ ref: entry.ref, action: 'open', args: ['two'] }] });
        expect(screen.getByText('Goals body')).toBeInTheDocument();

        const beforeDisabled = agent.snapshot().find((c) => c.ref === entry.ref).value;
        await agent.act({ steps: [{ ref: entry.ref, action: 'open', args: ['three'] }] });
        expect(agent.snapshot().find((c) => c.ref === entry.ref).value).toEqual(beforeDisabled);
        expect(screen.queryByText('Locked body')).toBeNull();
    });
});

describe('Accordion name', () => {
    const items = [
        { value: 'a', header: 'Goals', body: 'Goal text' },
        { value: 'b', header: 'Notes', body: 'Note text' },
    ];
    const entry = (agent) => agent.snapshot().find((item) => item.component === 'accordion');

    it('is a named group, to a person and an agent, when a label is passed', () => {
        const agent = createAgent();
        render(<Accordion items={items} label="Session sections" />);
        expect(screen.getByRole('group', { name: 'Session sections' })).toBeInTheDocument();
        expect(entry(agent).label).toBe('Session sections');
    });

    it('is a named group with an aria-label too', () => {
        render(<Accordion items={items} aria-label="Session sections" />);
        expect(screen.getByRole('group', { name: 'Session sections' })).toBeInTheDocument();
    });

    it('takes the name of the heading above it', () => {
        const agent = createAgent();
        render(
            <>
                <h2 id="plan-heading">Session plan</h2>
                <Accordion items={items} aria-labelledby="plan-heading" />
            </>,
        );
        expect(screen.getByRole('group', { name: 'Session plan' })).toBeInTheDocument();
        expect(entry(agent).label).toBe('Session plan');
    });

    it('stays a plain box without one', () => {
        const { container } = render(<Accordion items={items} />);
        expect(screen.queryByRole('group')).toBeNull();
        expect(container.querySelector('.plus-accordion')).not.toHaveAttribute('aria-label');
    });
});
