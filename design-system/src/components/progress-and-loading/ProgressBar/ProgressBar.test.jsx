import React from 'react';
import { render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, expect, it } from 'vitest';
import ProgressBar from '.';

describe('ProgressBar', () => {
    it('renders progress role, name, values, and fill width', () => {
        render(<ProgressBar value={40} ariaLabel="Course progress" />);
        const bar = screen.getByRole('progressbar', { name: 'Course progress' });
        expect(bar).toHaveAttribute('aria-valuemin', '0');
        expect(bar).toHaveAttribute('aria-valuemax', '100');
        expect(bar).toHaveAttribute('aria-valuenow', '40');
        expect(bar.querySelector('.plus-progressbar-fill').style.width).toBe('40%');
    });

    it('renders measurement as meter with min and max', () => {
        render(
            <ProgressBar
                type="measurement"
                value={35}
                min={0}
                max={60}
                ariaLabel="Minutes tutored"
            />,
        );
        const meter = screen.getByRole('meter', { name: 'Minutes tutored' });
        expect(meter).toHaveAttribute('aria-valuemin', '0');
        expect(meter).toHaveAttribute('aria-valuemax', '60');
        expect(meter).toHaveAttribute('aria-valuenow', '35');
        const width = parseFloat(meter.querySelector('.plus-progressbar-fill').style.width);
        expect(width).toBeCloseTo(58.3333, 3);
    });

    it('clamps out-of-range values at both ends with fill width and aria-valuenow in agreement', () => {
        render(
            <>
                <ProgressBar value={140} ariaLabel="Over" />
                <ProgressBar value={-20} ariaLabel="Under" />
                <ProgressBar type="measurement" value={80} min={10} max={50} ariaLabel="Meter over" />
                <ProgressBar type="measurement" value={2} min={10} max={50} ariaLabel="Meter under" />
            </>,
        );

        const over = screen.getByRole('progressbar', { name: 'Over' });
        expect(over).toHaveAttribute('aria-valuenow', '100');
        expect(over.querySelector('.plus-progressbar-fill').style.width).toBe('100%');

        const under = screen.getByRole('progressbar', { name: 'Under' });
        expect(under).toHaveAttribute('aria-valuenow', '0');
        expect(under.querySelector('.plus-progressbar-fill').style.width).toBe('0%');

        const meterOver = screen.getByRole('meter', { name: 'Meter over' });
        expect(meterOver).toHaveAttribute('aria-valuenow', '50');
        expect(meterOver.querySelector('.plus-progressbar-fill').style.width).toBe('100%');

        const meterUnder = screen.getByRole('meter', { name: 'Meter under' });
        expect(meterUnder).toHaveAttribute('aria-valuenow', '10');
        expect(meterUnder.querySelector('.plus-progressbar-fill').style.width).toBe('0%');
    });

    it('omits aria-valuenow when indeterminate on progress and ignores it on measurement', () => {
        render(
            <>
                <ProgressBar isIndeterminate ariaLabel="Loading" />
                <ProgressBar
                    type="measurement"
                    isIndeterminate
                    value={35}
                    min={0}
                    max={60}
                    ariaLabel="Minutes tutored"
                />
            </>,
        );

        const bar = screen.getByRole('progressbar', { name: 'Loading' });
        expect(bar).not.toHaveAttribute('aria-valuenow');
        expect(bar).toHaveAttribute('aria-valuemin', '0');
        expect(bar).toHaveAttribute('aria-valuemax', '100');
        expect(bar.querySelector('.plus-progressbar-fill').style.width).toBe('');

        const meter = screen.getByRole('meter', { name: 'Minutes tutored' });
        expect(meter).toHaveAttribute('aria-valuenow', '35');
        expect(meter).not.toHaveClass('plus-progressbar--indeterminate');
    });

    it('passes getValueLabel to aria-valuetext', () => {
        render(
            <ProgressBar
                type="measurement"
                value={35}
                min={0}
                max={60}
                ariaLabel="Minutes tutored"
                getValueLabel={(value, details) => `${value} of ${details.max} minutes`}
            />,
        );
        const meter = screen.getByRole('meter', { name: 'Minutes tutored' });
        expect(meter).toHaveAttribute('aria-valuetext', '35 of 60 minutes');
    });

    it('forwards id and className to the root element', () => {
        render(
            <ProgressBar
                id="upload-bar"
                className="custom-bar"
                value={25}
                ariaLabel="Upload"
            />,
        );
        const bar = screen.getByRole('progressbar', { name: 'Upload' });
        expect(bar).toHaveAttribute('id', 'upload-bar');
        expect(bar).toHaveClass('plus-progressbar', 'custom-bar');
    });

    it('appears in agent snapshots', () => {
        render(
            <>
                <ProgressBar value={50} ariaLabel="Upload" />
                <ProgressBar type="measurement" value={35} min={0} max={60} ariaLabel="Minutes tutored" />
            </>,
        );
        const agent = createAgent();
        const snapshot = agent.snapshot();
        const progressEntry = snapshot.find((c) => c.component === 'progress');
        expect(progressEntry).toBeDefined();
        expect(progressEntry).toMatchObject({ label: 'Upload', value: 50, min: 0, max: 100 });

        const meterEntry = snapshot.find((c) => c.component === 'meter');
        expect(meterEntry).toBeDefined();
        expect(meterEntry).toMatchObject({ label: 'Minutes tutored', value: 35, min: 0, max: 60 });
    });
});
