import { useRef } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useScrollTabStop } from './useScrollTabStop';

const Probe = ({ overflow = true, children }) => {
    const ref = useRef(null);
    const tabIndex = useScrollTabStop(ref);
    return (
        <div
            data-testid="surface"
            tabIndex={tabIndex}
            ref={(el) => {
                ref.current = el;
                if (el) {
                    Object.defineProperty(el, 'scrollHeight', { configurable: true, value: overflow ? 500 : 100 });
                    Object.defineProperty(el, 'clientHeight', { configurable: true, value: 100 });
                }
            }}
        >
            {children}
        </div>
    );
};

describe('useScrollTabStop', () => {
    it('is a tab stop when the surface overflows and holds no controls', () => {
        render(<Probe><p>Long text</p></Probe>);
        expect(screen.getByTestId('surface')).toHaveAttribute('tabindex', '0');
    });

    it('is none when a button can be tabbed to', () => {
        render(<Probe><button type="button">Go</button></Probe>);
        expect(screen.getByTestId('surface')).not.toHaveAttribute('tabindex');
    });

    it('is a tab stop when the only button is disabled', () => {
        render(<Probe><button type="button" disabled>Go</button></Probe>);
        expect(screen.getByTestId('surface')).toHaveAttribute('tabindex', '0');
    });

    it('is none without overflow', () => {
        render(<Probe overflow={false}><p>Short</p></Probe>);
        expect(screen.getByTestId('surface')).not.toHaveAttribute('tabindex');
    });

    it('holds -1 while focused when a button arrives, then none after blur', async () => {
        const { rerender } = render(<Probe><p>Long text</p></Probe>);
        const surface = screen.getByTestId('surface');
        surface.focus();
        expect(surface).toHaveFocus();
        rerender(<Probe><p>Long text</p><button type="button">Go</button></Probe>);
        await waitFor(() => expect(surface).toHaveAttribute('tabindex', '-1'));
        surface.blur();
        await waitFor(() => expect(surface).not.toHaveAttribute('tabindex'));
    });
});
