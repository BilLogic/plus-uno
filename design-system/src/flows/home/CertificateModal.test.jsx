import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import AppFlow from '../app/AppFlow.jsx';
import CertificateModal from './CertificateModal.jsx';
import HomePage from './HomePage.jsx';
import { CERTIFICATE_EARNED_TODO_ITEMS, CERTIFIED_TUTOR_CERTIFICATE, TUTOR } from './fixtures.js';
import { heard, listen } from '@/lib/heard';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Home: Certificate earned', { timeout: 15_000 }, () => {
    describe('Certificate modal', () => {
        it('shows the certificate and its link with a Copy icon button beside it, and Download and Add to LinkedIn, the one primary, in the footer', () => {
            render(<CertificateModal show name={TUTOR.name} certificate={CERTIFIED_TUTOR_CERTIFICATE} />);

            const dialog = screen.getByRole('dialog', { name: 'You earned your certificate' });
            expect(within(dialog).getByText('Share it on LinkedIn or download a copy.')).toBeInTheDocument();
            expect(within(dialog).getByText('PLUS Tutoring')).toBeInTheDocument();
            expect(within(dialog).getByText('Certified Tutor')).toBeInTheDocument();
            expect(within(dialog).getByText('Jordan Diaz')).toBeInTheDocument();
            expect(within(dialog).getByText('Issued through Accredible · Nov 19, 2026')).toBeInTheDocument();

            const card = within(dialog).getByTestId('home-certificate');
            expect(within(card).getByText(CERTIFIED_TUTOR_CERTIFICATE.link)).toBeInTheDocument();
            const copy = within(card).getByRole('button', { name: 'Copy link' });
            const download = within(dialog).getByRole('button', { name: 'Download' });
            const linkedIn = within(dialog).getByRole('button', { name: 'Add to LinkedIn' });
            expect(card).not.toContainElement(download);
            expect(card).not.toContainElement(linkedIn);
            expect(linkedIn).toHaveClass('plus-btn--primary');
            expect(download).not.toHaveClass('plus-btn--primary');
            expect(copy).not.toHaveClass('plus-btn--primary');
            expect(dialog.querySelectorAll('.plus-btn--primary')).toHaveLength(1);
        });

        it('hands each action to its callback', async () => {
            const user = userEvent.setup();
            const onCopyLink = vi.fn();
            const onDownload = vi.fn();
            const onAddToLinkedIn = vi.fn();
            render(
                <CertificateModal
                    show
                    name={TUTOR.name}
                    certificate={CERTIFIED_TUTOR_CERTIFICATE}
                    onCopyLink={onCopyLink}
                    onDownload={onDownload}
                    onAddToLinkedIn={onAddToLinkedIn}
                />,
            );

            const dialog = screen.getByRole('dialog', { name: 'You earned your certificate' });
            await user.click(within(dialog).getByRole('button', { name: 'Copy link' }));
            await user.click(within(dialog).getByRole('button', { name: 'Download' }));
            await user.click(within(dialog).getByRole('button', { name: 'Add to LinkedIn' }));

            expect(onCopyLink).toHaveBeenCalledTimes(1);
            expect(onDownload).toHaveBeenCalledTimes(1);
            expect(onAddToLinkedIn).toHaveBeenCalledTimes(1);
            expect(onCopyLink).toHaveBeenCalledWith(CERTIFIED_TUTOR_CERTIFICATE);
        });

        it('closes on one Escape while the Copy link Tooltip shows', async () => {
            const user = userEvent.setup();
            const onClose = vi.fn();
            render(<CertificateModal show name={TUTOR.name} certificate={CERTIFIED_TUTOR_CERTIFICATE} onClose={onClose} />);
            await user.tab();
            within(screen.getByTestId('home-certificate')).getByRole('button', { name: 'Copy link' }).focus();
            await screen.findByRole('tooltip');
            await user.keyboard('{Escape}');
            expect(onClose).toHaveBeenCalledTimes(1);
        });
    });

    describe('Copy link', () => {
        it('puts the link on the clipboard and says Copied', async () => {
            const user = userEvent.setup();
            const onCopyLink = vi.fn();
            render(<CertificateModal show name={TUTOR.name} certificate={CERTIFIED_TUTOR_CERTIFICATE} onCopyLink={onCopyLink} />);

            const dialog = screen.getByRole('dialog', { name: 'You earned your certificate' });
            const copy = within(dialog).getByRole('button', { name: 'Copy link' });
            await user.hover(copy);
            expect(await screen.findByRole('tooltip')).toHaveTextContent('Copy link');
            expect(screen.queryByText('Copied')).toBeNull();
            await user.click(copy);

            expect(await screen.findByText('Copied')).toBeInTheDocument();
            expect(await navigator.clipboard.readText()).toBe(CERTIFIED_TUTOR_CERTIFICATE.link);
            expect(onCopyLink).toHaveBeenCalledWith(CERTIFIED_TUTOR_CERTIFICATE);
        });

        it('announces Copied once when copy succeeds and announces Copy failed when copy fails', async () => {
            const user = userEvent.setup();
            const { said, stop } = listen();
            render(<CertificateModal show name={TUTOR.name} certificate={CERTIFIED_TUTOR_CERTIFICATE} />);

            const dialog = screen.getByRole('dialog', { name: 'You earned your certificate' });
            const copy = within(dialog).getByRole('button', { name: 'Copy link' });

            await user.click(copy);
            await waitFor(() => expect(heard()).toBe('Copied'));
            expect(said.filter((s) => s.trim() === 'Copied')).toHaveLength(1);

            vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('Copy failed'));
            await user.click(copy);
            await waitFor(() => expect(heard()).toBe('Copy failed'));
            expect(said.filter((s) => s.trim() === 'Copy failed')).toHaveLength(1);
            expect(await screen.findByText('Copy failed')).toBeInTheDocument();

            stop();
        });
    });

    describe('Claim certificate on the To do row', () => {
        it('draws the finished Certified Tutor row with Claim certificate as the one primary button', () => {
            render(<HomePage account={TUTOR} todoItems={CERTIFICATE_EARNED_TODO_ITEMS} />);

            const list = screen.getByTestId('home-todo-list');
            expect(within(list).getByText('Certified Tutor · 27 of 27 lessons')).toBeInTheDocument();
            expect(within(list).getByText('All 27 lessons done')).toBeInTheDocument();
            const claim = within(list).getByRole('button', { name: 'Claim certificate' });
            expect(claim).toHaveClass('plus-btn--primary');
            expect(list.querySelectorAll('.plus-btn--primary')).toHaveLength(1);
        });

        it('keeps Claim certificate the one primary when sessions fail and reflections are owed', () => {
            render(<HomePage account={TUTOR} todoItems={CERTIFICATE_EARNED_TODO_ITEMS} sessionsStatus="error" />);

            const list = screen.getByTestId('home-todo-list');
            const primaries = list.querySelectorAll('.plus-btn--primary');
            expect(primaries).toHaveLength(1);
            expect(primaries[0]).toHaveAccessibleName('Claim certificate');
            expect(within(list).getByRole('button', { name: 'Write reflection' })).not.toHaveClass('plus-btn--primary');
        });

        it('reads All 5, To do 2 and Done 3 on the To do tabs', () => {
            render(<HomePage account={TUTOR} todoItems={CERTIFICATE_EARNED_TODO_ITEMS} />);

            expect(screen.getByRole('tab', { name: /All.*5/ })).toBeInTheDocument();
            expect(screen.getByRole('tab', { name: /To do.*2/ })).toBeInTheDocument();
            expect(screen.getByRole('tab', { name: /Done.*3/ })).toBeInTheDocument();
        });

        it('covers the whole Frame: the Sidebar and page behind the modal are inert and hidden', async () => {
            const user = userEvent.setup();
            render(<HomePage account={TUTOR} todoItems={CERTIFICATE_EARNED_TODO_ITEMS} />);

            const nav = screen.getByRole('navigation', { name: 'Main' });
            const sidebarHome = within(nav).getByRole('button', { name: 'Home' });
            await user.click(screen.getByRole('button', { name: 'Claim certificate' }));

            const dialog = await screen.findByRole('dialog', { name: 'You earned your certificate' });
            await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Add to LinkedIn' })).toHaveFocus());

            const inertAncestor = sidebarHome.closest('[inert]');
            expect(inertAncestor).not.toBeNull();
            expect(inertAncestor).toHaveAttribute('aria-hidden', 'true');
            expect(inertAncestor).toContainElement(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Jordan', hidden: true }));
            expect(inertAncestor).not.toContainElement(dialog);
            expect(dialog.closest('[inert]')).toBeNull();
        });

        it('opens the modal over Home, closes on Close and returns focus to Claim certificate', async () => {
            const user = userEvent.setup();
            const onClaimCertificate = vi.fn();
            render(<HomePage account={TUTOR} todoItems={CERTIFICATE_EARNED_TODO_ITEMS} onClaimCertificate={onClaimCertificate} />);

            expect(screen.queryByRole('dialog', { name: 'You earned your certificate' })).toBeNull();
            const claim = screen.getByRole('button', { name: 'Claim certificate' });
            await user.click(claim);

            const dialog = await screen.findByRole('dialog', { name: 'You earned your certificate' });
            expect(within(dialog).getByText('Jordan Diaz')).toBeInTheDocument();
            expect(onClaimCertificate).toHaveBeenCalledTimes(1);

            await user.click(within(dialog).getByRole('button', { name: 'Close' }));
            await waitFor(() => {
                expect(screen.queryByRole('dialog', { name: 'You earned your certificate' })).toBeNull();
            });
            await waitFor(() => expect(claim).toHaveFocus());
        });

        it('closes on Escape', async () => {
            const user = userEvent.setup();
            render(<HomePage account={TUTOR} todoItems={CERTIFICATE_EARNED_TODO_ITEMS} />);

            await user.click(screen.getByRole('button', { name: 'Claim certificate' }));
            await screen.findByRole('dialog', { name: 'You earned your certificate' });
            await user.keyboard('{Escape}');

            await waitFor(() => {
                expect(screen.queryByRole('dialog', { name: 'You earned your certificate' })).toBeNull();
            });
        });

        it('passes the modal actions through from HomePage', async () => {
            const user = userEvent.setup();
            const onAddCertificateToLinkedIn = vi.fn();
            render(
                <HomePage
                    account={TUTOR}
                    todoItems={CERTIFICATE_EARNED_TODO_ITEMS}
                    onAddCertificateToLinkedIn={onAddCertificateToLinkedIn}
                />,
            );

            await user.click(screen.getByRole('button', { name: 'Claim certificate' }));
            const dialog = await screen.findByRole('dialog', { name: 'You earned your certificate' });
            await user.click(within(dialog).getByRole('button', { name: 'Add to LinkedIn' }));
            expect(onAddCertificateToLinkedIn).toHaveBeenCalledTimes(1);
        });
    });

    describe('In the connected app', () => {
        it('Claim certificate on Home opens the certificate modal', async () => {
            const user = userEvent.setup();
            render(
                <AppFlow
                    role="tutor"
                    initialSignedIn
                    hasAccepted
                    initialArea="home"
                    homeTodoItems={CERTIFICATE_EARNED_TODO_ITEMS}
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            await user.click(screen.getByRole('button', { name: 'Claim certificate' }));

            const dialog = await screen.findByRole('dialog', { name: 'You earned your certificate' });
            expect(within(dialog).getByRole('button', { name: 'Add to LinkedIn' })).toHaveClass('plus-btn--primary');

            const sidebarHome = within(screen.getByRole('navigation', { name: 'Main', hidden: true }))
                .getByRole('button', { name: 'Home', hidden: true });
            expect(sidebarHome.closest('[inert]')).toHaveAttribute('aria-hidden', 'true');
            expect(dialog.closest('[inert]')).toBeNull();
        });
    });
});
