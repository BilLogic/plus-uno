import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Avatar from './Avatar';
import Tag from '../../tags/Tag';

const photoIn = (container) => container.querySelector('img');

describe('Avatar', () => {
    it('shows the initials while the picture loads, then the picture alone', () => {
        const { container } = render(<Avatar name="Jane Park" src="/jane.png" />);
        expect(screen.getByText('JP')).toBeVisible();
        expect(photoIn(container)).not.toBeVisible();

        fireEvent.load(photoIn(container));
        expect(photoIn(container)).toBeVisible();
        expect(screen.queryByText('JP')).toBeNull();
    });

    it('keeps the initials when the picture fails, and gives a new picture a new chance', () => {
        const { container, rerender } = render(<Avatar name="Jane Park" src="/gone.png" />);
        fireEvent.error(photoIn(container));
        expect(screen.getByText('JP')).toBeVisible();
        expect(photoIn(container)).not.toBeVisible();

        rerender(<Avatar name="Jane Park" src="/new.png" />);
        fireEvent.load(photoIn(container));
        expect(photoIn(container)).toBeVisible();
        expect(screen.queryByText('JP')).toBeNull();
    });

    it('is one named picture in every state, with its status said', () => {
        const { container } = render(<Avatar name="Jane Park" src="/jane.png" status="away" />);
        expect(screen.getAllByRole('img')).toHaveLength(1);
        expect(screen.getByRole('img', { name: 'Jane Park, away' })).toBeInTheDocument();
        fireEvent.load(photoIn(container));
        expect(screen.getAllByRole('img')).toHaveLength(1);
        expect(screen.getByRole('img', { name: 'Jane Park, away' })).toBeInTheDocument();
    });

    it('is hidden from assistive technology without a name', () => {
        const { container } = render(<Avatar icon="robot" data-testid="bot" />);
        expect(screen.getByTestId('bot')).toHaveAttribute('aria-hidden', 'true');
        expect(photoIn(container)).toBeNull();
    });
});

describe("Tag's avatar", () => {
    it('shows one letter until the picture loads, and again when it fails', () => {
        const { container } = render(<Tag type="person" avatar="/rosa.png">Rosa Chen</Tag>);
        expect(screen.getByText('R')).toBeVisible();
        fireEvent.load(photoIn(container));
        expect(photoIn(container)).toBeVisible();
        expect(screen.queryByText('R')).toBeNull();
        fireEvent.error(photoIn(container));
        expect(screen.getByText('R')).toBeVisible();
    });

    it('goes back to a loaded picture, or to its letter, after a save without fetching again', () => {
        const { container, rerender } = render(<Tag type="person" avatar="/rosa.png">Rosa Chen</Tag>);
        const picture = photoIn(container);
        fireEvent.load(picture);

        rerender(<Tag type="person" avatar="/rosa.png" isLoading>Rosa Chen</Tag>);
        expect(container.querySelector('.plus-tag__avatar-spinner')).toBeInTheDocument();
        expect(screen.queryByText('R')).toBeNull();

        rerender(<Tag type="person" avatar="/rosa.png">Rosa Chen</Tag>);
        expect(photoIn(container)).toBe(picture);
        expect(picture).toBeVisible();
        expect(container.querySelector('.plus-tag__avatar-spinner')).toBeNull();
    });

    it('takes a node as it is', () => {
        const { container } = render(<Tag type="team" avatar={<em>M</em>}>Math team</Tag>);
        expect(container.querySelector('.plus-tag__avatar em')).toHaveTextContent('M');
        expect(container.querySelector('.plus-tag__avatar').textContent).toBe('M');
    });

    it('shows a robot for an agent until its picture loads, with nothing extra to read out', () => {
        const { container } = render(<Tag type="agent" avatar="/coach.png">Coach</Tag>);
        expect(container.querySelector('.fa-robot')).toBeVisible();
        expect(container.querySelector('.plus-tag__avatar').textContent).toBe('');
        fireEvent.load(photoIn(container));
        expect(container.querySelector('.fa-robot')).toBeNull();
    });
});
