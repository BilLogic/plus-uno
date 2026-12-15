import React, { useEffect } from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StepStage } from './navigationMotion';

describe('StepStage', () => {
    it('(a) current slot shows changed value live before the slide settles', () => {
        function Child({ value }) {
            return <div data-testid="child">{value}</div>;
        }

        const { rerender } = render(
            <StepStage step={0}>
                <Child value="step-0-val" />
            </StepStage>
        );

        // Step changes to 1
        rerender(
            <StepStage step={1}>
                <Child value="initial-val" />
            </StepStage>
        );

        // Rerender again at step 1 with changed value before slide settles
        rerender(
            <StepStage step={1}>
                <Child value="changed-val" />
            </StepStage>
        );

        const currentSlot = document.querySelector('[data-step-role="current"]');
        expect(currentSlot).toHaveTextContent('changed-val');
    });

    it('(b) outgoing step keeps its identity and does not unmount while in previous slot', () => {
        let mountCount = 0;
        let unmountCount = 0;

        function Step0Child() {
            useEffect(() => {
                mountCount++;
                return () => {
                    unmountCount++;
                };
            }, []);
            return <div>Step 0 content</div>;
        }

        const { rerender } = render(
            <StepStage step={0}>
                <Step0Child />
            </StepStage>
        );

        expect(mountCount).toBe(1);
        expect(unmountCount).toBe(0);

        // Step changes to 1
        rerender(
            <StepStage step={1}>
                <div>Step 1 content</div>
            </StepStage>
        );

        // Step-0 child should still be mounted once and not unmounted
        expect(mountCount).toBe(1);
        expect(unmountCount).toBe(0);
        expect(document.querySelector('[data-step-role="previous"]')).toHaveTextContent('Step 0 content');
    });
});
