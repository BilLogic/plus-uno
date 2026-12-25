import React, { useState } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { heard } from '@/lib/heard';
import Tree from '.';

afterEach(() => vi.restoreAllMocks());

const LESSONS = [
    {
        value: 'build-relationships',
        label: 'Build Relationships',
        elemAfter: '3',
        children: [
            { value: 'getting-to-know-students', label: 'Getting to Know Students' },
            { value: 'establishing-norms', label: 'Establishing Norms' },
            { value: 'generating-trust', label: 'Generating Trust' },
        ],
    },
    {
        value: 'motivation-to-learn',
        label: 'Motivation to Learn',
        elemAfter: '2',
        children: [
            { value: 'fostering-curiosity', label: 'Fostering Curiosity' },
            { value: 'goal-setting', label: 'Goal Setting' },
        ],
    },
    { value: 'understand-content', label: 'Understand Content' },
];

describe('Tree', () => {
    it('names the tree and draws treeitems with level, position, set size, and the count in the name', () => {
        render(
            <Tree
                label="Lessons by skill"
                items={LESSONS}
                defaultExpanded={['build-relationships']}
            />,
        );

        const tree = screen.getByRole('tree', { name: 'Lessons by skill' });
        const rows = within(tree).getAllByRole('treeitem');
        expect(rows.map((r) => r.getAttribute('aria-level'))).toEqual(['1', '2', '2', '2', '1', '1']);
        expect(rows[0]).toHaveAttribute('aria-posinset', '1');
        expect(rows[0]).toHaveAttribute('aria-setsize', '3');
        expect(rows[1]).toHaveAttribute('aria-posinset', '1');
        expect(rows[1]).toHaveAttribute('aria-setsize', '3');

        // The end count is part of the row's name, because it is part of its text.
        expect(rows[0]).toHaveAccessibleName('Build Relationships 3');
        expect(rows[1]).toHaveAccessibleName('Getting to Know Students');
    });

    it('uses one Tab stop and navigates with Down, Up, Home, End, Right, Left, typing, and asterisk', async () => {
        const user = userEvent.setup();
        render(
            <>
                <button type="button">Before</button>
                <Tree label="Lessons by skill" items={LESSONS} />
                <button type="button">After</button>
            </>,
        );

        const before = screen.getByRole('button', { name: 'Before' });
        const after = screen.getByRole('button', { name: 'After' });
        const tree = screen.getByRole('tree', { name: 'Lessons by skill' });
        const initialRows = within(tree).getAllByRole('treeitem');
        expect(initialRows.filter((r) => r.tabIndex === 0)).toHaveLength(1);

        before.focus();
        await user.tab();
        expect(screen.getByRole('treeitem', { name: /^Build Relationships/ })).toHaveFocus();
        await user.tab();
        expect(after).toHaveFocus();

        const buildRow = screen.getByRole('treeitem', { name: /^Build Relationships/ });
        buildRow.focus();

        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('treeitem', { name: /^Motivation to Learn/ })).toHaveFocus();

        await user.keyboard('{End}');
        expect(screen.getByRole('treeitem', { name: 'Understand Content' })).toHaveFocus();

        await user.keyboard('{ArrowUp}');
        expect(screen.getByRole('treeitem', { name: /^Motivation to Learn/ })).toHaveFocus();

        await user.keyboard('{Home}');
        expect(buildRow).toHaveFocus();

        await user.keyboard('{ArrowRight}');
        expect(buildRow).toHaveAttribute('aria-expanded', 'true');
        await user.keyboard('{ArrowRight}');
        expect(screen.getByRole('treeitem', { name: 'Getting to Know Students' })).toHaveFocus();

        await user.keyboard('{ArrowLeft}');
        expect(buildRow).toHaveFocus();
        await user.keyboard('{ArrowLeft}');
        expect(buildRow).toHaveAttribute('aria-expanded', 'false');

        // Type-ahead jumps by label.
        await user.keyboard('u');
        expect(screen.getByRole('treeitem', { name: 'Understand Content' })).toHaveFocus();

        // Asterisk opens all sibling branches at the current level.
        await user.keyboard('*');
        expect(screen.getByRole('treeitem', { name: /^Build Relationships/ })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('treeitem', { name: /^Motivation to Learn/ })).toHaveAttribute('aria-expanded', 'true');
    });

    it('selects and opens on click with details, while the caret opens without selecting', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Tree label="Lessons by skill" items={LESSONS} onValueChange={onValueChange} />);

        const motivation = screen.getByRole('treeitem', { name: /^Motivation to Learn/ });
        await user.click(motivation.querySelector('.plus-option-row-toggle'));
        expect(motivation).toHaveAttribute('aria-expanded', 'true');
        expect(motivation).toHaveAttribute('aria-selected', 'false');
        expect(onValueChange).not.toHaveBeenCalled();

        const build = screen.getByRole('treeitem', { name: /^Build Relationships/ });
        await user.click(build);
        expect(build).toHaveAttribute('aria-selected', 'true');
        expect(build).toHaveAttribute('aria-expanded', 'true');
        expect(onValueChange).toHaveBeenCalledWith(
            'build-relationships',
            expect.objectContaining({ reason: expect.any(String) }),
        );
    });

    it('keeps controlled value and expanded fixed until the parent updates them', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const onExpandedChange = vi.fn();
        const { rerender } = render(
            <Tree
                label="Lessons by skill"
                items={LESSONS}
                value="understand-content"
                expanded={[]}
                onValueChange={onValueChange}
                onExpandedChange={onExpandedChange}
            />,
        );

        const build = screen.getByRole('treeitem', { name: /^Build Relationships/ });
        await user.click(build);
        expect(onValueChange).toHaveBeenCalledWith('build-relationships', expect.any(Object));
        expect(onExpandedChange).toHaveBeenCalledWith(['build-relationships'], expect.any(Object));
        expect(build).toHaveAttribute('aria-selected', 'false');
        expect(build).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByRole('treeitem', { name: 'Understand Content' })).toHaveAttribute('aria-selected', 'true');

        rerender(
            <Tree
                label="Lessons by skill"
                items={LESSONS}
                value="build-relationships"
                expanded={['build-relationships']}
                onValueChange={onValueChange}
                onExpandedChange={onExpandedChange}
            />,
        );
        expect(build).toHaveAttribute('aria-selected', 'true');
        expect(build).toHaveAttribute('aria-expanded', 'true');
    });

    it('lets keyboard reach a disabled row without choosing it', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const items = [
            { value: 'build-relationships', label: 'Build Relationships' },
            { value: 'understand-content', label: 'Understand Content', disabled: true },
        ];
        render(<Tree label="Lessons by skill" items={items} onValueChange={onValueChange} />);

        const first = screen.getByRole('treeitem', { name: /^Build Relationships/ });
        const second = screen.getByRole('treeitem', { name: 'Understand Content' });
        first.focus();
        await user.keyboard('{ArrowDown}');
        expect(second).toHaveFocus();
        expect(second).toHaveAttribute('aria-disabled', 'true');

        await user.keyboard('{Enter}');
        await user.click(second);
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('supports checkable mode with parent cascade, mixed state, caret isolation, and disabled children', async () => {
        const user = userEvent.setup();
        const onCheckedChange = vi.fn();
        const items = [
            {
                value: 'build-relationships',
                label: 'Build Relationships',
                children: [
                    { value: 'getting-to-know-students', label: 'Getting to Know Students' },
                    { value: 'establishing-norms', label: 'Establishing Norms' },
                    { value: 'generating-trust', label: 'Generating Trust', disabled: true },
                ],
            },
            { value: 'understand-content', label: 'Understand Content' },
        ];

        render(
            <Tree
                label="Lessons by skill"
                items={items}
                checkable
                defaultChecked={['getting-to-know-students']}
                onCheckedChange={onCheckedChange}
            />,
        );

        const build = screen.getByRole('treeitem', { name: /^Build Relationships/ });
        expect(build).toHaveAttribute('aria-checked', 'mixed');

        // Caret expands without changing checked state.
        await user.click(build.querySelector('.plus-option-row-toggle'));
        expect(build).toHaveAttribute('aria-expanded', 'true');
        expect(onCheckedChange).not.toHaveBeenCalled();

        // Clicking a leaf checks it; Space checks the focused row.
        const norms = screen.getByRole('treeitem', { name: 'Establishing Norms' });
        await user.click(norms);
        expect(norms).toHaveAttribute('aria-checked', 'true');

        const understand = screen.getByRole('treeitem', { name: 'Understand Content' });
        understand.focus();
        await user.keyboard(' ');
        expect(understand).toHaveAttribute('aria-checked', 'true');

        // Every child a person can check is checked, so the parent clears them.
        await user.click(build);
        expect(norms).toHaveAttribute('aria-checked', 'false');

        // Checking the parent checks enabled children, and skips the disabled child, which leaves the parent partly checked.
        onCheckedChange.mockClear();
        await user.click(build);
        expect(screen.getByRole('treeitem', { name: 'Getting to Know Students' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('treeitem', { name: 'Generating Trust' })).not.toHaveAttribute('aria-checked', 'true');
        expect(build).toHaveAttribute('aria-checked', 'mixed');
        const lastList = onCheckedChange.mock.calls.at(-1)[0];
        expect(lastList).not.toContain('build-relationships');
        expect(lastList).not.toContain('generating-trust');
    });

    it('loads children lazily, shows loading state, opens on resolve, and retries on Try again or Right arrow', async () => {
        const user = userEvent.setup();
        let attempt = 0;
        let resolveLoad;

        const AsyncHarness = () => {
            const [items, setItems] = useState([
                { value: 'build-relationships', label: 'Build Relationships', children: [] },
            ]);
            const loadChildren = () => {
                attempt += 1;
                if (attempt === 1) {
                    return Promise.reject(new Error('Network error'));
                }
                return new Promise((resolve) => {
                    resolveLoad = () => {
                        setItems([
                            {
                                value: 'build-relationships',
                                label: 'Build Relationships',
                                children: [
                                    { value: 'getting-to-know-students', label: 'Getting to Know Students' },
                                ],
                            },
                        ]);
                        resolve();
                    };
                });
            };
            return <Tree label="Lessons by skill" items={items} loadChildren={loadChildren} />;
        };

        render(<AsyncHarness />);
        const build = screen.getByRole('treeitem', { name: /^Build Relationships/ });

        // First expand rejects and shows Try again.
        await user.click(build);
        await waitFor(() => expect(screen.getByText('Couldn’t load.')).toBeInTheDocument());
        const retryButton = screen.getByRole('button', { name: 'Try again', hidden: true });

        // Clicking Try again retries and enters loading state.
        await user.click(retryButton);
        expect(screen.getByText('Loading items')).toBeInTheDocument();
        expect(build).toHaveAttribute('aria-busy', 'true');

        await act(async () => {
            resolveLoad();
        });

        await waitFor(() => {
            expect(build).toHaveAttribute('aria-expanded', 'true');
            expect(screen.getByRole('treeitem', { name: 'Getting to Know Students' })).toBeInTheDocument();
        });
    });

    it('retries failed loadChildren with Right arrow', async () => {
        const user = userEvent.setup();
        let attempt = 0;
        const RetryHarness = () => {
            const [items, setItems] = useState([
                { value: 'build-relationships', label: 'Build Relationships', children: [] },
            ]);
            const loadChildren = async () => {
                attempt += 1;
                if (attempt === 1) throw new Error('Network error');
                setItems([
                    {
                        value: 'build-relationships',
                        label: 'Build Relationships',
                        children: [{ value: 'generating-trust', label: 'Generating Trust' }],
                    },
                ]);
            };
            return <Tree label="Lessons by skill" items={items} loadChildren={loadChildren} />;
        };

        render(<RetryHarness />);
        const build = screen.getByRole('treeitem', { name: /^Build Relationships/ });
        build.focus();
        await user.keyboard('{ArrowRight}');
        await waitFor(() => expect(screen.getByText('Couldn’t load.')).toBeInTheDocument());
        await waitFor(() => expect(heard()).toContain("Build Relationships didn't load. Try again."));
        expect(heard()).not.toMatch(/Arrow/);

        await user.keyboard('{ArrowRight}');
        await waitFor(() => {
            expect(screen.getByRole('treeitem', { name: 'Generating Trust' })).toBeInTheDocument();
        });
    });

    it('forwards ref, className, and data attributes to the tree element', () => {
        const ref = React.createRef();
        render(
            <Tree
                ref={ref}
                label="Lessons by skill"
                items={LESSONS}
                className="custom-tree"
                data-testid="lessons-tree"
            />,
        );
        const tree = screen.getByTestId('lessons-tree');
        expect(ref.current).toBe(tree);
        expect(tree).toHaveClass('plus-tree', 'custom-tree');
    });
});

describe('Tree — agent layer', () => {
    it('exposes tree and tree-items entries and selects through setValue', async () => {
        const agent = createAgent();
        const items = [
            {
                value: 'build-relationships',
                label: 'Build Relationships',
                children: [
                    { value: 'getting-to-know-students', label: 'Getting to Know Students' },
                    { value: 'generating-trust', label: 'Generating Trust', disabled: true },
                ],
            },
            { value: 'understand-content', label: 'Understand Content' },
        ];

        render(
            <Tree
                label="Lessons by skill"
                items={items}
                defaultExpanded={['build-relationships']}
            />,
        );

        const snap = agent.snapshot();
        const treeEntry = snap.find((entry) => entry.component === 'tree');
        const itemsEntry = snap.find((entry) => entry.component === 'tree-items');

        expect(treeEntry).toBeDefined();
        expect(treeEntry.label).toBe('Lessons by skill');
        expect(treeEntry.expanded).toEqual(['build-relationships']);
        expect(treeEntry.actions).toBeDefined();

        expect(itemsEntry).toBeDefined();
        expect(itemsEntry.items).toEqual([
            {
                value: 'build-relationships',
                label: 'Build Relationships',
                parent: null,
                hasItems: true,
                disabled: false,
            },
            {
                value: 'getting-to-know-students',
                label: 'Getting to Know Students',
                parent: 'build-relationships',
                hasItems: false,
                disabled: false,
            },
            {
                value: 'generating-trust',
                label: 'Generating Trust',
                parent: 'build-relationships',
                hasItems: false,
                disabled: true,
            },
            {
                value: 'understand-content',
                label: 'Understand Content',
                parent: null,
                hasItems: false,
                disabled: false,
            },
        ]);
        expect(itemsEntry.loading).toEqual([]);
        expect(itemsEntry.failed).toEqual([]);

        await act(async () => {
            await agent.act({
                steps: [{ ref: treeEntry.ref, action: 'setValue', args: ['getting-to-know-students'] }],
            });
        });

        expect(screen.getByRole('treeitem', { name: 'Getting to Know Students' })).toHaveAttribute('aria-selected', 'true');
    });
});
