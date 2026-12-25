import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { Button, ButtonItem, DropdownMenu, TextField } from '@/components';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import Modal from '../Modal/Modal';
import Section from './Section';

/**
 * The Section's optional `detail` prop renders an inline expand built on
 * ui-sdk's Collapsible: a disclosure trigger opens the detail region in place
 * inside the Section and pushes the content below it down.
 */
const renderDetail = (props = {}) => render(
    <MotionPreferenceContext.Provider value>
        <Section
            title="Session reflections"
            detail={<div>The reflection names two goals for next week.</div>}
            detailTitle="Ava Thompson"
            detailDescription="Grade 7"
            detailFooter={<button type="button">Open full review</button>}
            {...props}
        >
            <div>Section rows</div>
        </Section>
    </MotionPreferenceContext.Provider>,
);

describe('Section detail (inline expand)', () => {
    it('starts closed by default with a disclosure button, drawn as a sunken Card', () => {
        const { container } = renderDetail();
        const trigger = screen.getByRole('button', { name: /Ava Thompson/ });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('region', { name: 'Ava Thompson' })).toBeNull();
        expect(screen.getByText('Section rows')).toBeInTheDocument();
        const detail = container.querySelector('.plus-container-section-detail');
        expect(detail.className).toContain('plus-container-card--surface-sunken');
        expect(detail.className).toContain('plus-container-card');
    });

    it('opens in place on click and names the detail region from detailTitle, then closes on click', async () => {
        renderDetail();
        const trigger = screen.getByRole('button', { name: /Ava Thompson/ });
        await userEvent.click(trigger);

        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        const region = screen.getByRole('region', { name: 'Ava Thompson' });
        expect(within(region).getByText('The reflection names two goals for next week.')).toBeInTheDocument();
        expect(within(region).getByRole('button', { name: 'Open full review' })).toBeInTheDocument();
        expect(screen.getByText('Section rows')).toBeInTheDocument();

        await userEvent.click(trigger);
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await waitFor(() => expect(screen.queryByRole('region', { name: 'Ava Thompson' })).toBeNull());
    });

    it('supports defaultDetailOpen and controlled detailOpen with onDetailOpenChange', async () => {
        const onDetailOpenChange = vi.fn();
        const Controlled = () => {
            const [open, setOpen] = useState(true);
            return (
                <MotionPreferenceContext.Provider value>
                    <Section
                        title="Session reflections"
                        detail={<div>Controlled body</div>}
                        detailTitle="Ava Thompson"
                        detailOpen={open}
                        onDetailOpenChange={(next) => {
                            onDetailOpenChange(next);
                            setOpen(next);
                        }}
                    >
                        <div>Section rows</div>
                    </Section>
                </MotionPreferenceContext.Provider>
            );
        };
        render(<Controlled />);
        const trigger = screen.getByRole('button', { name: /Ava Thompson/ });
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('region', { name: 'Ava Thompson' })).toBeInTheDocument();

        await userEvent.click(trigger);
        expect(onDetailOpenChange).toHaveBeenCalledWith(false);
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    it('toggles with Enter and Space on the disclosure button', async () => {
        renderDetail();
        const trigger = screen.getByRole('button', { name: /Ava Thompson/ });
        trigger.focus();
        expect(trigger).toHaveFocus();

        await userEvent.keyboard('{Enter}');
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('region', { name: 'Ava Thompson' })).toBeInTheDocument();

        await userEvent.keyboard(' ');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await waitFor(() => expect(screen.queryByRole('region', { name: 'Ava Thompson' })).toBeNull());
    });

    it('closes on Escape when focus is inside the detail and returns focus to the trigger', async () => {
        renderDetail({ defaultDetailOpen: true });
        const trigger = screen.getByRole('button', { name: /Ava Thompson/ });
        const innerButton = screen.getByRole('button', { name: 'Open full review' });

        innerButton.focus();
        expect(innerButton).toHaveFocus();

        await userEvent.keyboard('{Escape}');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).toHaveFocus();
        await waitFor(() => expect(screen.queryByRole('region', { name: 'Ava Thompson' })).toBeNull());
    });

    it.each([['composing', { isComposing: true }], ['the last key in Safari', { keyCode: 229 }]])('leaves Escape to an unfinished word in a field inside the detail: %s', (_, init) => {
        renderDetail({ defaultDetailOpen: true, detail: <TextField label="Note" /> });
        const trigger = screen.getByRole('button', { name: /Ava Thompson/ });
        const note = screen.getByRole('textbox', { name: 'Note' });
        note.focus();
        fireEvent.keyDown(note, { key: 'Escape', ...init });
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        fireEvent.keyDown(note, { key: 'Escape' });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    it('leaves Escape to a menu open inside the detail, even before focus has moved into the menu', async () => {
        renderDetail({
            defaultDetailOpen: true,
            detailFooter: (
                <DropdownMenu trigger={<Button text="More" />}>
                    <ButtonItem>Edit</ButtonItem>
                </DropdownMenu>
            ),
        });
        const trigger = screen.getByRole('button', { name: /Ava Thompson/ });
        const more = screen.getByRole('button', { name: 'More' });
        await userEvent.click(more);
        const menu = await screen.findByRole('menu');
        await waitFor(() => expect(menu).toContainElement(document.activeElement));

        // Back to where focus still is when Escape comes right after the press that opened the menu.
        more.focus();
        expect(more).toHaveFocus();
        await userEvent.keyboard('{Escape}');
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await waitFor(() => expect(screen.queryByRole('menuitem')).toBeNull());

        more.focus();
        await userEvent.keyboard('{Escape}');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    it('closes the detail before the Modal around it', async () => {
        const onClose = vi.fn();
        render(
            <Modal
                open
                title="Students"
                onOpenChange={onClose}
                body={<Section title="Ava Thompson" detail={<button type="button">Goal</button>} defaultDetailOpen>Body</Section>}
            />,
        );
        const goal = await screen.findByRole('button', { name: 'Goal' });
        goal.focus();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Goal' })).toBeNull());
        expect(onClose).not.toHaveBeenCalled();
    });

    it('draws no detail wrapper on a plain Section or when detail is null', () => {
        const { container, rerender } = render(<Section title="Sessions">Body</Section>);
        expect(container.querySelector('.plus-container-section-with-detail')).toBeNull();
        expect(container.querySelector('.plus-container-section-detail')).toBeNull();

        rerender(<Section title="Sessions" detail={null}>Body</Section>);
        expect(container.querySelector('.plus-container-section-detail')).toBeNull();
    });

    it('keeps closed detail region inert and aria-hidden without hidden, and hides the body after closing', async () => {
        const { container } = renderDetail();
        const trigger = screen.getByRole('button', { name: /Ava Thompson/ });
        const region = container.querySelector('.plus-container-section-detail-region');
        expect(region).toHaveAttribute('inert');
        expect(region).toHaveAttribute('aria-hidden', 'true');
        expect(region).not.toHaveAttribute('hidden');

        await userEvent.click(trigger);
        expect(region).not.toHaveAttribute('inert');
        expect(region).not.toHaveAttribute('aria-hidden');
        expect(region).not.toHaveAttribute('hidden');

        await userEvent.click(trigger);
        expect(region).toHaveAttribute('inert');
        expect(region).toHaveAttribute('aria-hidden', 'true');
        expect(region).not.toHaveAttribute('hidden');
        await waitFor(() => expect(screen.getByText('The reflection names two goals for next week.')).not.toBeVisible());
    });

    it('keeps what was typed in the detail after it closes', async () => {
        renderDetail({ detail: <TextField label="Note" /> });
        const trigger = screen.getByRole('button', { name: /Ava Thompson/ });
        await userEvent.click(trigger);
        await userEvent.type(screen.getByLabelText('Note'), 'More practice');
        await userEvent.click(trigger);
        await waitFor(() => expect(screen.getByLabelText('Note')).not.toBeVisible());
        await userEvent.click(trigger);
        await waitFor(() => expect(screen.getByLabelText('Note')).toBeVisible());
        expect(screen.getByLabelText('Note')).toHaveValue('More practice');
    });

    it('exposes detail state and actions to an agent', async () => {
        const agent = createAgent();
        renderDetail();
        const entry = agent.snapshot().find((c) => c.component === 'collapsible');
        expect(entry).toBeDefined();
        expect(entry.label).toContain('Ava Thompson');
        expect(entry.open).toBe(false);

        await agent.act({ steps: [{ ref: entry.ref, action: 'open' }] });
        expect(screen.getByRole('region', { name: 'Ava Thompson' })).toBeInTheDocument();
        expect(agent.snapshot().find((c) => c.ref === entry.ref).open).toBe(true);
    });
});
