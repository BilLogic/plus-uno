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

    describe('segments', () => {
        it('renders segmented progress with equal aria-hidden pieces and keeps ARIA on the root', () => {
            render(
                <ProgressBar
                    value={3}
                    min={0}
                    max={5}
                    segments={5}
                    ariaLabel="Modules"
                    getValueLabel={(val, details) => `${val} of ${details.max} modules`}
                />,
            );
            const bar = screen.getByRole('progressbar', { name: 'Modules' });
            expect(bar).toHaveAttribute('aria-valuenow', '3');
            expect(bar).toHaveAttribute('aria-valuemin', '0');
            expect(bar).toHaveAttribute('aria-valuemax', '5');
            expect(bar).toHaveAttribute('aria-valuetext', '3 of 5 modules');
            expect(bar).toHaveClass('plus-progressbar--segmented');
            expect(bar.querySelector('.plus-progressbar-fill')).toBeNull();

            const pieces = bar.querySelectorAll('.plus-progressbar-segment');
            expect(pieces).toHaveLength(5);
            pieces.forEach((piece) => {
                expect(piece).toHaveAttribute('aria-hidden', 'true');
            });

            const filled = bar.querySelectorAll('.plus-progressbar-segment--filled');
            expect(filled).toHaveLength(3);
        });

        it('calculates filled pieces with at least 1 when value > min and never all unless value >= max', () => {
            const { rerender } = render(
                <ProgressBar value={0} min={0} max={100} segments={5} ariaLabel="Test" />,
            );
            let bar = screen.getByRole('progressbar', { name: 'Test' });
            expect(bar.querySelectorAll('.plus-progressbar-segment--filled')).toHaveLength(0);

            // value > min but round gives 0: must fill at least 1
            rerender(<ProgressBar value={1} min={0} max={100} segments={5} ariaLabel="Test" />);
            bar = screen.getByRole('progressbar', { name: 'Test' });
            expect(bar.querySelectorAll('.plus-progressbar-segment--filled')).toHaveLength(1);

            // regular round: 40/100 * 5 = 2
            rerender(<ProgressBar value={40} min={0} max={100} segments={5} ariaLabel="Test" />);
            bar = screen.getByRole('progressbar', { name: 'Test' });
            expect(bar.querySelectorAll('.plus-progressbar-segment--filled')).toHaveLength(2);

            // value < max but round gives 5: must never be all unless value >= max
            rerender(<ProgressBar value={99} min={0} max={100} segments={5} ariaLabel="Test" />);
            bar = screen.getByRole('progressbar', { name: 'Test' });
            expect(bar.querySelectorAll('.plus-progressbar-segment--filled')).toHaveLength(4);

            // value >= max fills all pieces
            rerender(<ProgressBar value={100} min={0} max={100} segments={5} ariaLabel="Test" />);
            bar = screen.getByRole('progressbar', { name: 'Test' });
            expect(bar.querySelectorAll('.plus-progressbar-segment--filled')).toHaveLength(5);
        });

        it('works for type="measurement" with segments', () => {
            render(
                <ProgressBar
                    type="measurement"
                    value={2}
                    min={0}
                    max={4}
                    segments={4}
                    ariaLabel="Quota"
                />,
            );
            const meter = screen.getByRole('meter', { name: 'Quota' });
            expect(meter).toHaveAttribute('aria-valuenow', '2');
            expect(meter).toHaveClass('plus-progressbar--segmented');
            expect(meter.querySelectorAll('.plus-progressbar-segment')).toHaveLength(4);
            expect(meter.querySelectorAll('.plus-progressbar-segment--filled')).toHaveLength(2);
        });

        it('ignores segments when isIndeterminate is true', () => {
            render(
                <ProgressBar
                    isIndeterminate
                    value={3}
                    segments={5}
                    ariaLabel="Loading segments"
                />,
            );
            const bar = screen.getByRole('progressbar', { name: 'Loading segments' });
            expect(bar).toHaveClass('plus-progressbar--indeterminate');
            expect(bar).not.toHaveClass('plus-progressbar--segmented');
            expect(bar.querySelectorAll('.plus-progressbar-segment')).toHaveLength(0);
            expect(bar.querySelector('.plus-progressbar-fill')).not.toBeNull();
        });

        it('does not render segments when segments < 2 or undefined', () => {
            const { rerender } = render(
                <ProgressBar value={1} max={1} segments={1} ariaLabel="Single total" />,
            );
            let bar = screen.getByRole('progressbar', { name: 'Single total' });
            expect(bar).not.toHaveClass('plus-progressbar--segmented');
            expect(bar.querySelectorAll('.plus-progressbar-segment')).toHaveLength(0);
            expect(bar.querySelector('.plus-progressbar-fill')).not.toBeNull();

            rerender(<ProgressBar value={50} ariaLabel="No segments" />);
            bar = screen.getByRole('progressbar', { name: 'No segments' });
            expect(bar).not.toHaveClass('plus-progressbar--segmented');
            expect(bar.querySelectorAll('.plus-progressbar-segment')).toHaveLength(0);
            expect(bar.querySelector('.plus-progressbar-fill')).not.toBeNull();
        });
    });
});
