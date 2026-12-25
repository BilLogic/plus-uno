import React from 'react';
import { render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, expect, it, vi } from 'vitest';
import ProgressRing, { PROGRESS_RING_APPEARANCES, PROGRESS_RING_SIZES } from '.';

describe('ProgressRing', () => {
    it('renders a determinate progressbar named by label with min 0 and max 100', () => {
        render(<ProgressRing value={64} label="Uploading session recording" />);

        const ring = screen.getByRole('progressbar', { name: 'Uploading session recording' });
        expect(ring).toHaveAttribute('aria-valuenow', '64');
        expect(ring).toHaveAttribute('aria-valuemin', '0');
        expect(ring).toHaveAttribute('aria-valuemax', '100');
    });

    it('renders 0, partial and 100 states on both aria-valuenow and the SVG arc', () => {
        const { rerender } = render(<ProgressRing value={0} label="Upload progress" />);
        const ring = screen.getByRole('progressbar', { name: 'Upload progress' });
        const fill = () => ring.querySelector('circle:nth-of-type(2)');

        expect(ring).toHaveAttribute('aria-valuenow', '0');
        expect(fill()).toHaveAttribute('pathLength', '100');
        expect(fill()).toHaveAttribute('stroke-dasharray', '100');
        expect(fill()).toHaveAttribute('stroke-dashoffset', '100');

        rerender(<ProgressRing value={45} label="Upload progress" />);
        expect(ring).toHaveAttribute('aria-valuenow', '45');
        expect(fill()).toHaveAttribute('stroke-dashoffset', '55');

        rerender(<ProgressRing value={100} label="Upload progress" />);
        expect(ring).toHaveAttribute('aria-valuenow', '100');
        expect(fill()).toHaveAttribute('stroke-dashoffset', '0');
    });

    it('clamps values outside 0–100 on both aria-valuenow and the drawn arc', () => {
        const { rerender } = render(<ProgressRing value={-25} label="Upload progress" />);
        const ring = screen.getByRole('progressbar', { name: 'Upload progress' });
        const fill = () => ring.querySelector('circle:nth-of-type(2)');

        expect(ring).toHaveAttribute('aria-valuenow', '0');
        expect(fill()).toHaveAttribute('stroke-dashoffset', '100');

        rerender(<ProgressRing value={140} label="Upload progress" />);
        expect(ring).toHaveAttribute('aria-valuenow', '100');
        expect(fill()).toHaveAttribute('stroke-dashoffset', '0');

        rerender(<ProgressRing value={Number.NaN} label="Upload progress" />);
        expect(ring).toHaveAttribute('aria-valuenow', '0');
        expect(fill()).toHaveAttribute('stroke-dashoffset', '100');
    });

    it('defaults to size 16 and supports 16 and 24 with unclipped 2 px stroke geometry', () => {
        expect(PROGRESS_RING_SIZES).toEqual([16, 24]);

        const { rerender } = render(<ProgressRing value={50} label="Upload progress" />);
        const ring = screen.getByRole('progressbar', { name: 'Upload progress' });
        expect(ring).toHaveAttribute('data-size', '16');
        expect(ring.querySelector('svg')).toHaveAttribute('viewBox', '0 0 16 16');
        expect(ring.querySelector('circle')).toHaveAttribute('r', '7');

        rerender(<ProgressRing value={50} size={20} label="Upload progress" />);
        expect(ring).toHaveAttribute('data-size', '16');

        rerender(<ProgressRing value={50} size="24" label="Upload progress" />);
        expect(ring).toHaveAttribute('data-size', '24');
        expect(ring.querySelector('svg')).toHaveAttribute('viewBox', '0 0 24 24');
        expect(ring.querySelector('circle')).toHaveAttribute('r', '11');
    });

    it('supports default and inverse appearances and keeps the SVG hidden from assistive tech', () => {
        expect(PROGRESS_RING_APPEARANCES).toEqual(['default', 'inverse']);

        const { rerender } = render(<ProgressRing value={60} label="Upload progress" id="ring-1" />);
        const ring = screen.getByRole('progressbar', { name: 'Upload progress' });
        expect(ring).toHaveAttribute('id', 'ring-1');
        expect(ring.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
        expect(ring.querySelector('svg')).toHaveAttribute('focusable', 'false');

        rerender(<ProgressRing value={60} appearance="inverse" label="Upload progress" />);
        expect(screen.getByRole('progressbar', { name: 'Upload progress' })).toHaveAttribute('aria-valuenow', '60');
    });

    it('runs on ui-sdk\'s progress and stays a span, so it sits inside a line of text', () => {
        render(<ProgressRing value={64} label="Upload progress" />);
        const ring = screen.getByRole('progressbar', { name: 'Upload progress' });

        expect(ring.tagName).toBe('SPAN');
        expect(ring).toHaveAttribute('data-slot', 'progress');
    });

    it('announces the number alone, with no value text of its own', () => {
        const { rerender } = render(<ProgressRing value={33.333} label="Upload progress" />);
        const ring = screen.getByRole('progressbar', { name: 'Upload progress' });

        for (const value of [33.333, 0, 100]) {
            rerender(<ProgressRing value={value} label="Upload progress" />);
            expect(ring).toHaveAttribute('aria-valuenow', String(value));
            expect(ring).not.toHaveAttribute('aria-valuetext');
        }
    });

    it('reads a numeric string as its number and anything else as 0, never as unknown', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const { rerender } = render(<ProgressRing value="64" label="Upload progress" />);
        const ring = screen.getByRole('progressbar', { name: 'Upload progress' });
        expect(ring).toHaveAttribute('aria-valuenow', '64');

        for (const value of [undefined, null, 'soon', Infinity]) {
            rerender(<ProgressRing value={value} label="Upload progress" />);
            expect(ring).toHaveAttribute('aria-valuenow', '0');
            expect(ring).not.toHaveAttribute('data-indeterminate');
        }
        spy.mockRestore();
    });

    it('lists each ring for an agent by its name and value, with nothing to act on', () => {
        render(<ProgressRing value={140} label="Uploading recording" />);

        const rings = createAgent().snapshot().filter((c) => c.component === 'progress');
        expect(rings).toHaveLength(1);
        expect(rings[0]).toMatchObject({ label: 'Uploading recording', value: 100, min: 0, max: 100 });
        expect(rings[0].actions ?? []).toHaveLength(0);
    });
});
