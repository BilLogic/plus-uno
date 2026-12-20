import { fireEvent, render, screen } from '@testing-library/react';
import PropTypes from 'prop-types';
import { describe, expect, it, vi } from 'vitest';
import Link from './Link';

describe('Link', () => {
    it('renders an anchor with the given href', () => {
        render(<Link href="/plan">Plan</Link>);
        expect(screen.getByRole('link', { name: 'Plan' })).toHaveAttribute('href', '/plan');
    });

    it('opens in a new tab when isOpenInNewWindow is set, with a safe rel', () => {
        render(<Link href="https://example.com" isOpenInNewWindow>External</Link>);
        const link = screen.getByRole('link', { name: /External/ });
        expect(link).toHaveAttribute('target', '_blank');
        expect(link.getAttribute('rel')).toContain('noopener');
    });

    it('lets a caller override target and rel', () => {
        render(<Link href="/x" target="_self" rel="author">X</Link>);
        const link = screen.getByRole('link', { name: 'X' });
        expect(link).toHaveAttribute('target', '_self');
        expect(link).toHaveAttribute('rel', 'author');
    });

    it('declares onClick and hands the anchor’s click to it, which may keep the page in place', () => {
        expect(Link.propTypes.onClick).toBe(PropTypes.func);
        let target = null;
        const onClick = vi.fn((event) => {
            target = event.currentTarget;
            event.preventDefault();
        });
        render(<Link href="#profile" onClick={onClick}>Profile</Link>);
        const link = screen.getByRole('link', { name: 'Profile' });
        expect(fireEvent.click(link)).toBe(false);
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(target).toBe(link);
    });
});
