import React, { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Modal } from '@/components';

describe('Modal footer refs', () => {
    it('hands each footer button to the ref in its config', () => {
        const back = createRef();
        const send = createRef();
        render(
            <Modal open inline title="Cancel this session?" primaryButton={{ text: 'Send', ref: send }} secondaryButton={{ text: 'Keep', ref: back }}>
                Body
            </Modal>,
        );
        expect(back.current).toBe(screen.getByRole('button', { name: 'Keep' }));
        expect(send.current).toBe(screen.getByRole('button', { name: 'Send' }));
    });
});
