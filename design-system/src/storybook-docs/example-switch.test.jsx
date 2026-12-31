import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openSection } from './lib/section-links.js';

vi.mock('@storybook/addon-docs/blocks', () => ({
    Canvas: ({ of }) => <div data-testid="canvas">{of.name}</div>,
    useOf: () => ({}),
}));

const { ComponentExample, ExampleSwitch } = await import('./ds-docs-layout.jsx');

const example = (name, title) => <ComponentExample of={{ name }} title={title} description={`About ${name}.`} />;
const three = () => (
    <ExampleSwitch>
        {example('flag', 'Review a flag')}
        {example('cancel', 'Cancel session')}
        {example('swap', 'Ask for a swap')}
    </ExampleSwitch>
);
const tab = (name) => screen.getByRole('tab', { name });
const shown = () => screen.getAllByTestId('canvas').map((canvas) => canvas.textContent);

describe('ExampleSwitch', () => {
    afterEach(() => window.history.replaceState(null, '', '/'));

    it('shows one example at a time, under a tab named by its title', async () => {
        const user = userEvent.setup();
        render(three());
        expect(tab('Review a flag')).toHaveAttribute('aria-selected', 'true');
        expect(shown()).toEqual(['flag']);
        expect(screen.queryByRole('heading')).toBeNull();
        await user.click(tab('Cancel session'));
        expect(shown()).toEqual(['cancel']);
        expect(screen.getByText('About cancel.')).toBeInTheDocument();
    });

    it('moves between examples with the arrow keys', async () => {
        const user = userEvent.setup();
        render(three());
        await user.tab();
        expect(tab('Review a flag')).toHaveFocus();
        await user.keyboard('{ArrowRight}{Enter}');
        expect(shown()).toEqual(['cancel']);
    });

    it('draws a single example with its heading and no tabs', () => {
        render(<ExampleSwitch>{example('flag', 'Review a flag')}</ExampleSwitch>);
        expect(screen.queryByRole('tablist')).toBeNull();
        expect(screen.getByRole('heading', { name: 'Review a flag' })).toBeInTheDocument();
    });

    it('opens the example a link names, on load and afterwards', () => {
        window.history.replaceState(null, '', '/#ask-for-a-swap');
        render(three());
        expect(shown()).toEqual(['swap']);
        act(() => { expect(openSection('cancel-session')).toBe(true); });
        expect(shown()).toEqual(['cancel']);
        expect(document.getElementById('cancel-session')).not.toBeNull();
    });
});

describe('In use sections', () => {
    const src = path.resolve(__dirname, '..');
    const pages = fs.readdirSync(src, { recursive: true }).filter((file) => file.endsWith('.mdx'));

    it('never stack two examples outside an ExampleSwitch', () => {
        const stacked = pages.filter((file) => {
            const section = /^## In use\n([\s\S]*?)(?=^## |^<\/DocsTab>|(?![\s\S]))/m.exec(fs.readFileSync(path.join(src, file), 'utf8'))?.[1] ?? '';
            return !section.includes('<ExampleSwitch') && section.split('<ComponentExample').length > 2;
        });
        expect(stacked).toEqual([]);
    });
});
