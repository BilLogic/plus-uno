import React from 'react';
import { render } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, expect, it } from 'vitest';
import { Button, Checkbox, IconButton, Tabs, Tooltip } from '@/components';
import { unnamedEntries } from '../../../.storybook/agent-names.js';

const buttons = (count) => Array.from({ length: count }, (_, i) => <Button key={i}>{`Row ${i + 1}`}</Button>);
const tabs = (props) => <Tabs {...props}><Tabs.Tab value="a">A</Tabs.Tab><Tabs.Tab value="b">B</Tabs.Tab></Tabs>;

/** The rendered agent check (`.storybook/agent-names.js`) on real pages longer than the 100 controls ui-sdk lists at a time. */
describe('the rendered agent check, on a long page', () => {
    it('finds an unnamed control past the first 100, and leaves the page as it was', () => {
        const { container } = render(<>{buttons(120)}{tabs()}</>);
        const before = container.innerHTML;
        expect(unnamedEntries(createAgent())).toEqual([expect.stringMatching(/^tabs /)]);
        expect(container.innerHTML).toBe(before);
    });

    it('reads past more than 100 controls that have parts of their own', () => {
        const many = Array.from({ length: 110 }, (_, i) => <React.Fragment key={i}>{tabs({ 'aria-label': `Set ${i + 1}` })}</React.Fragment>);
        render(<>{many}{tabs()}</>);
        expect(unnamedEntries(createAgent())).toEqual([expect.stringMatching(/^tabs /)]);
    });

    it('reads past more than 100 tab sets with panels, which take their names from tabs in the same set', () => {
        const many = Array.from({ length: 105 }, (_, i) => (
            <Tabs key={i} aria-label={`Set ${i + 1}`} defaultValue="a"><Tabs.Tab value="a">A</Tabs.Tab><Tabs.Panel value="a">Notes</Tabs.Panel></Tabs>
        ));
        render(many);
        expect(unnamedEntries(createAgent())).toEqual([]);
    });

    it('reads past more than 100 rows of a checkbox named by its row and an icon button in a Tooltip', () => {
        const rows = Array.from({ length: 60 }, (_, i) => (
            <div key={i}>
                <Checkbox aria-labelledby={`row-${i}`} />
                <Button id={`row-${i}`}>{`Row ${i + 1}`}</Button>
                <IconButton icon="ellipsis" label={`Actions for row ${i + 1}`} />
            </div>
        ));
        render(<>{rows}{tabs()}</>);
        expect(unnamedEntries(createAgent())).toEqual([expect.stringMatching(/^tabs /)]);
    });

    it.each([1, 30])('finds an unnamed control inside a listed one, with %i Tooltips around other controls', (count) => {
        render(
            <>
                {Array.from({ length: count }, (_, i) => <Tooltip key={i} text="Tip"><div role="group" aria-label={`Group ${i + 1}`}>{buttons(1)}</div></Tooltip>)}
                {buttons(99 - count)}
                <Tabs aria-label="Outer" defaultValue="a"><Tabs.Tab value="a">A</Tabs.Tab><Tabs.Panel value="a">{tabs()}</Tabs.Panel></Tabs>
                {buttons(10)}
            </>,
        );
        expect(unnamedEntries(createAgent())).toEqual([expect.stringMatching(/^tabs /)]);
    });

    it.each([
        ['before', <>{tabs({ 'aria-labelledby': 'heading' })}{buttons(120)}</>],
        ['past', <>{buttons(120)}{tabs({ 'aria-labelledby': 'heading' })}</>],
    ])('keeps a name that comes from another control, %s the first 100', (_, page) => {
        render(<><Button id="heading">Sites</Button>{page}</>);
        expect(unnamedEntries(createAgent())).toEqual([]);
    });
});
