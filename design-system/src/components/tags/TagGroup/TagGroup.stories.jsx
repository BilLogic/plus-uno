import React, { useState } from 'react';
import { Button, Tag, Suggestion } from '@/components';
import { expect, fn, spyOn, userEvent, waitFor, within } from 'storybook/test';

import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { px, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { inEveryColorMode } from '@/storybook-docs/lib/color-modes.js';
import { centerOf, inTestRunner, pressAt, pressKey } from '@/storybook-docs/lib/test-viewport.js';
import TagGroup from './TagGroup';
import { expectGroundUnder, expectNoStateChange } from '@/storybook-docs/lib/label-states.js';

/**
 * `TagGroup` — the gaps, the wrapping, the alignment and the disabled field.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser. The assertions are about the SET, and about what a person
 * could observe: that it announces itself as a list, where its members land,
 * that `+n` counts what is really hidden and reaches it from the keyboard, and
 * that a disabled group leaves nothing to press. Never a class name.
 */

export default {
    title: 'Components/Tags/Tag group',
    component: TagGroup,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Owns what a single tag cannot decide: the 8px gap between tags, whether a long '
                    + 'set wraps or collapses behind a `+n` overflow tag, which edge the tags line up '
                    + 'on, and whether the whole set is disabled.',
            },
        },
    },
};

const SUBJECTS = ['Science', 'Mathematics', 'History', 'Geography', 'Music', 'Art', 'Drama'];

const box = (el) => el.getBoundingClientRect();

/** Tags whose top edge matches, grouped into rows, top to bottom. */
const rowsOf = (elements) => {
    const rows = new Map();
    for (const el of elements) {
        const top = Math.round(box(el).top);
        rows.set(top, [...(rows.get(top) || []), el]);
    }
    return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, row]) => row);
};

/* -------------------------------------------------------------------- wrap */

export const Wrapping = () => (
    <div style={{ width: '320px' /* demo frame */ }}>
        <TagGroup label="Subjects">
            {SUBJECTS.map((s) => <Tag key={s} color="blue" data-testid={`tag-${s}`}>{s}</Tag>)}
        </TagGroup>
    </div>
);

/**
 * The set announces itself as a list, and wraps with 8 between tags in both
 * directions.
 *
 * Without the list role a screen reader reads seven unrelated words in a row.
 * The gap is measured between the tags themselves, so a margin on a tag would
 * show up here as a gap wider than 8.
 */
Wrapping.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole('list', { name: 'Subjects' });
    await expect(within(list).getAllByRole('listitem')).toHaveLength(SUBJECTS.length);

    const tags = SUBJECTS.map((s) => canvas.getByTestId(`tag-${s}`));
    const rows = rowsOf(tags);
    await expect(rows.length, 'seven subjects at 320 wrap onto more than one line').toBeGreaterThan(1);

    for (const row of rows) {
        for (let i = 1; i < row.length; i += 1) {
            await expect(Math.round(box(row[i]).left - box(row[i - 1]).right), 'gap between tags').toBe(8);
        }
    }
    for (let r = 1; r < rows.length; r += 1) {
        await expect(Math.round(box(rows[r][0]).top - box(rows[r - 1][0]).bottom), 'gap between rows').toBe(8);
    }
    // Rows start at the start edge by default.
    for (const row of rows) {
        await expect(Math.round(box(row[0]).left)).toBe(Math.round(box(list).left));
    }
};

/* ---------------------------------------------------------------- collapse */

/**
 * `collapse` keeps one line: as many tags as fit, then a `+n` that opens a menu
 * of the rest. The container here is a fixed 300 wide, and the play function
 * resizes it to show that the count follows the width.
 */
export const Collapse = () => (
    <div data-testid="frame" style={{ width: '300px' /* token gap: 300px */ }}>
        <TagGroup label="Subjects" overflow="collapse">
            {SUBJECTS.map((s) => <Tag key={s} color="green" data-testid={`tag-${s}`}>{s}</Tag>)}
        </TagGroup>
    </div>
);

/**
 * The visible line for `words` in an open `+n` menu, whatever its role. The
 * menu portals to the document body, outside `list`, so it is found by
 * scoping to the menu surface itself rather than to `list`.
 */
const menuRow = (list, words) => within(list.ownerDocument.body).queryAllByText(words)
    .find((el) => el.closest('.plus-dropdown-menu:not([data-closed], [data-ending-style])')
        && el.checkVisibility({ visibilityProperty: true })) ?? null;

/**
 * The line for `words` once the `+n` menu is open and takes presses. A menu
 * that was just closed stays in the page while it fades out, with
 * `pointer-events: none`, and a reopened one mounts beside it: `menuRow` skips
 * the closing one, and this waits for the open one to be there and live.
 */
const pressableRow = (list, words) => waitFor(() => {
    const row = menuRow(list, words);
    expect(row, `${words} is in the open menu`).not.toBeNull();
    expect(getComputedStyle(row).pointerEvents, `${words} takes presses`).not.toBe('none');
    return row;
});

/** How many tags a person can see, and what `+n` says is hidden. */
const readCollapse = (canvasElement) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole('list', { name: 'Subjects' });
    const more = within(list).queryByRole('button', { name: /more tags$/ });
    // A tag on the row, not a row in the `+n` menu (which sits in the `+n`
    // item), and not one hidden past the edge.
    const onRow = (s) => within(list).queryAllByText(s)
        .some((el) => !el.closest('[role="listitem"]')?.querySelector('[aria-expanded]')
            && el.checkVisibility({ visibilityProperty: true }));
    const shown = SUBJECTS.filter(onRow);
    return { list, more, shown };
};

/**
 * "As many as fit" is checked from both sides: nothing that shows runs past the
 * edge, and the first hidden tag would not have fit beside `+n`.
 */
const expectFits = async (canvasElement) => {
    const canvas = within(canvasElement);
    const { list, more, shown } = readCollapse(canvasElement);
    const right = box(list).right;
    const hiddenCount = SUBJECTS.length - shown.length;

    await expect(shown.length, 'at least one tag shows').toBeGreaterThan(0);
    for (const s of shown) {
        await expect(box(canvas.getByTestId(`tag-${s}`)).right).toBeLessThanOrEqual(right + 0.5);
        // A tag is only cut short when it is the one tag that shows.
        if (shown.length > 1) {
            const words = within(canvas.getByTestId(`tag-${s}`)).getByText(s);
            await expect(words.scrollWidth, `${s} is not truncated`).toBeLessThanOrEqual(words.clientWidth);
        }
    }
    if (hiddenCount === 0) {
        await expect(more, 'everything fits, so there is no +n').toBeNull();
        return;
    }
    await expect(more).not.toBeNull();
    await expect(more).toHaveAccessibleName(`+${hiddenCount} more tags`);
    await expect(more).toHaveTextContent(`+${hiddenCount}`);
    await expect(box(more).right).toBeLessThanOrEqual(right + 0.5);

    // One more tag, at its own width plus a gap, would have run past the edge.
    const next = canvas.getByTestId(`tag-${SUBJECTS[shown.length]}`);
    const lastShown = canvas.getByTestId(`tag-${shown[shown.length - 1]}`);
    await expect(box(lastShown).right + 8 + box(next).width + 8 + box(more).width).toBeGreaterThan(right);
};

Collapse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const frame = canvas.getByTestId('frame');

    await waitFor(() => expectFits(canvasElement));
    const at300 = readCollapse(canvasElement).shown.length;
    await expect(at300, 'at 300 some tags are hidden').toBeLessThan(SUBJECTS.length);
    await expect(px(getComputedStyle(readCollapse(canvasElement).list).height), 'one line').toBe(20);

    // Wider: more tags show, and +n counts fewer.
    frame.style.width = '480px';
    await waitFor(() => expect(readCollapse(canvasElement).shown.length).toBeGreaterThan(at300));
    await waitFor(() => expectFits(canvasElement));

    // Narrow enough that a second tag would only fit by squeezing the first.
    frame.style.width = '200px';
    await waitFor(() => expect(readCollapse(canvasElement).shown.length).toBeLessThan(at300));
    await waitFor(() => expectFits(canvasElement));

    // Narrower than one tag and +n: the first tag still shows, and truncates.
    frame.style.width = '70px';
    await waitFor(() => {
        const { shown, more, list } = readCollapse(canvasElement);
        expect(shown).toEqual(['Science']);
        expect(box(more).right).toBeLessThanOrEqual(box(list).right + 0.5);
    });
    const science = within(canvas.getByTestId('tag-Science')).getByText('Science');
    await expect(science.scrollWidth, 'the one tag truncates').toBeGreaterThan(science.clientWidth);

    // Wide enough for all of them: no +n at all.
    frame.style.width = '800px';
    await waitFor(() => expect(readCollapse(canvasElement).shown).toHaveLength(SUBJECTS.length));
    await expect(readCollapse(canvasElement).more).toBeNull();

    frame.style.width = '300px';
    await waitFor(() => expect(readCollapse(canvasElement).shown).toHaveLength(at300));
};

/**
 * The `+n` menu lists the hidden tags and works without a pointer: Enter opens
 * it, Tab reaches the hidden tags, Escape closes it and puts focus back.
 */
export const CollapseMenu = () => (
    <div style={{ width: '300px' /* token gap: 300px */, paddingBottom: '240px' /* demo frame */ }}>
        <TagGroup label="Subjects" overflow="collapse">
            {SUBJECTS.map((s) => (
                <Tag key={s} href={`#${s}`} onClick={(e) => e.preventDefault()} color="green">{s}</Tag>
            ))}
        </TagGroup>
    </div>
);

CollapseMenu.play = async ({ canvasElement }) => {
    // The menu portals to the document body, so its rows are queried there.
    const body = within(canvasElement.ownerDocument.body);
    const { shown, more } = readCollapse(canvasElement);
    const hidden = SUBJECTS.slice(shown.length);

    await expect(more).toHaveAttribute('aria-expanded', 'false');
    for (const s of hidden) {
        await expect(body.queryByRole('menuitem', { name: s }), `${s} is not reachable while closed`).toBeNull();
    }

    more.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(more).toHaveAttribute('aria-expanded', 'true'));

    // The menu lists exactly the hidden tags, in order.
    for (const s of hidden) {
        await expect(body.getByRole('menuitem', { name: s })).toBeVisible();
    }
    for (const s of shown) {
        await expect(body.getAllByRole('link', { name: s }), `${s} is on the row, not also in the menu`).toHaveLength(1);
        await expect(body.queryByRole('menuitem', { name: s })).toBeNull();
    }

    // Opening by keyboard moves focus straight to the first row, the
    // standard WAI-ARIA menu pattern.
    await waitFor(() => expect(body.getByRole('menuitem', { name: hidden[0] }), 'opening focuses the first hidden tag').toHaveFocus());

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(more).toHaveAttribute('aria-expanded', 'false'));
    await waitFor(() => expect(more, 'Escape returns focus to +n').toHaveFocus());
    await waitFor(() => expect(body.queryByRole('menuitem', { name: hidden[0] })).toBeNull());

    // Space opens it too, and choosing an item closes it.
    await userEvent.keyboard(' ');
    await waitFor(() => expect(more).toHaveAttribute('aria-expanded', 'true'));
    await waitFor(() => expect(body.getByRole('menuitem', { name: hidden[0] })).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(more).toHaveAttribute('aria-expanded', 'false'));
};

/**
 * Suggestions are never counted into `+n` and never go into its menu. They
 * stay on the row after `+n`, and the fit reserves their width, so what `+n`
 * counts is only the tags that did not fit beside them. One is passed among
 * the tags here to show it still lands at the end.
 */
export const CollapseWithSuggestions = {
    args: { onAccept: fn() },
    render: ({ onAccept }) => (
        <div data-testid="frame" style={{ width: '420px' /* token gap: 420px */, paddingBottom: '240px' /* demo frame */ }}>
            <TagGroup label="Subjects" overflow="collapse">
                {SUBJECTS.slice(0, 2).map((s) => <Tag key={s} color="green" data-testid={`tag-${s}`}>{s}</Tag>)}
                <Suggestion label="Fractions" onAccept={onAccept} />
                {SUBJECTS.slice(2).map((s) => <Tag key={s} color="green" data-testid={`tag-${s}`}>{s}</Tag>)}
                <Suggestion type="prompt" label="Summarize" onAccept={onAccept} />
            </TagGroup>
        </div>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        // The menu portals to the document body, so its rows are queried there.
        const body = within(canvasElement.ownerDocument.body);
        const frame = canvas.getByTestId('frame');
        const list = canvas.getByRole('list', { name: 'Subjects' });
        const insert = () => within(list).getByRole('button', { name: 'Add Fractions, suggested' });
        const prompt = () => within(list).getByRole('button', { name: 'Summarize, suggested' });

        const check = async () => {
            const { more, shown } = readCollapse(canvasElement);
            await expect(shown.length).toBeLessThan(SUBJECTS.length);
            await expect(more, 'only the hidden tags are counted')
                .toHaveAccessibleName(`+${SUBJECTS.length - shown.length} more tags`);
            // Both suggestions show, after +n, in order, and inside the row.
            await expect(insert()).toBeVisible();
            await expect(prompt()).toBeVisible();
            await expect(box(insert()).left, 'the suggestion is after +n').toBeGreaterThan(box(more).right);
            await expect(box(prompt()).left).toBeGreaterThan(box(insert()).right);
            await expect(box(prompt()).right, 'the fit reserved their width').toBeLessThanOrEqual(box(list).right + 0.5);
            await expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
            // One more tag would not have fit beside +n and the suggestions.
            const next = canvas.getByTestId(`tag-${SUBJECTS[shown.length]}`);
            const lastShown = canvas.getByTestId(`tag-${shown[shown.length - 1]}`);
            await expect(box(lastShown).right + 8 + box(next).width + 8 + box(list).right - box(more).left)
                .toBeGreaterThan(box(list).right);
        };

        await waitFor(check);
        const atInitialWidth = readCollapse(canvasElement).shown.length;
        frame.style.width = '560px';
        await waitFor(check);
        // Too narrow for a second tag: the first squeezes, suggestions stay whole.
        frame.style.width = '330px';
        await waitFor(() => expect(readCollapse(canvasElement).shown).toEqual(['Science']));
        await expect(box(prompt()).right).toBeLessThanOrEqual(box(list).right + 0.5);
        await expect(prompt().scrollWidth, 'a suggestion never truncates').toBeLessThanOrEqual(prompt().clientWidth);
        frame.style.width = '420px';
        // Back to the first count, so the row has settled, not just fitted.
        await waitFor(() => expect(readCollapse(canvasElement).shown).toHaveLength(atInitialWidth));
        await waitFor(check);

        // The menu lists the hidden tags only, never a suggestion.
        const { more, shown } = readCollapse(canvasElement);
        await userEvent.click(more);
        await waitFor(() => expect(more).toHaveAttribute('aria-expanded', 'true'));
        for (const s of SUBJECTS.slice(shown.length)) {
            await expect(menuRow(list, s), `${s} is in the menu`).not.toBeNull();
        }
        await expect(menuRow(list, 'Fractions')).toBeNull();
        await expect(body.queryByRole('button', { name: 'Fractions' })).toBeNull();
        await expect(body.queryByRole('button', { name: 'Summarize' })).toBeNull();
        await expect(canvas.getAllByRole('button', { name: /suggested$/ })).toHaveLength(2);
        await userEvent.keyboard('{Escape}');

        // And they are still pressable.
        await userEvent.click(insert());
        await expect(args.onAccept).toHaveBeenCalledWith('Fractions', expect.anything());
    },
};

/**
 * A tag in the `+n` menu keeps its action. A selectable tag toggles there and
 * shows it; a link tag is a link there, with a trailing arrow; a read-only or
 * removable tag is a plain item, because removing stays on the row.
 */
export const MenuKeepsActions = {
    args: { onRemove: fn(), onFollow: fn(), onSaving: fn() },
    render: function Render({ onRemove, onFollow, onSaving }) {
        const [picked, setPicked] = useState(false);
        return (
            <div style={{ width: '600px' /* token gap: 600px */, paddingBottom: '240px' /* demo frame */ }}>
                <TagGroup label="Filters" overflow="collapse" maxVisible={1}>
                    <Tag color="blue">Science</Tag>
                    <Tag  color="blue" isSelected={picked} onClick={() => setPicked((p) => !p)}>
                        Mathematics
                    </Tag>
                    <Tag
                        color="blue"
                        href="#history"
                        onClick={(e) => { e.preventDefault(); onFollow(); }}
                    >
                        History
                    </Tag>
                    <Tag isRemovable color="blue" onAfterRemoveAction={onRemove}>Geography</Tag>
                    <Tag color="blue">Music</Tag>
                    <Tag isSelected={false} color="blue" isLoading onClick={onSaving}>Art</Tag>
                    <Tag color="blue" isLoading>Latin</Tag>
                </TagGroup>
                <p className="body-default">{picked ? 'Mathematics picked' : 'Nothing picked'}</p>
            </div>
        );
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        // The menu portals to the document body, so its rows are queried there.
        const body = within(canvasElement.ownerDocument.body);
        const more = await canvas.findByRole('button', { name: '+6 more tags' });
        await userEvent.click(more);
        await waitFor(() => expect(more).toHaveAttribute('aria-expanded', 'true'));

        // Selectable: a toggle, off, then on and still in the open menu.
        // `aria-checked` carries the state on `role="menuitemcheckbox"` — the
        // one menu row role that allows a toggle state; `aria-pressed` is not
        // an allowed attribute on a plain `menuitem`. `keepOpen` behavior
        // holds the menu open across the pick, so the change is seen where
        // it was made.
        const toggle = await body.findByRole('menuitemcheckbox', { name: 'Mathematics' });
        await expect(toggle).toHaveAttribute('aria-checked', 'false');
        await userEvent.click(toggle);
        await expect(canvas.getByText('Mathematics picked')).toBeInTheDocument();
        await waitFor(() => expect(more, 'toggling keeps the menu open').toHaveAttribute('aria-expanded', 'true'));
        await expect(body.getByRole('menuitemcheckbox', { name: 'Mathematics' })).toHaveAttribute('aria-checked', 'true');
        // Waited for: the item's background eases in. The token is read once,
        // outside the wait: its probe element would otherwise wake the wait's
        // own mutation observer on every read.
        const selectedGround = tokenColor(canvasElement, '--ds-background-selected');
        await waitFor(() => expect(
            getComputedStyle(body.getByRole('menuitemcheckbox', { name: 'Mathematics' })).backgroundColor,
            'the item shows the menu\'s selected state',
        ).toBe(selectedGround));

        // Link: a real link to the tag's href, named by its words, with an
        // arrow that is not read out. The tag's own onClick still fires.
        const link = body.getByRole('menuitem', { name: 'History' });
        await expect(link.tagName).toBe('A');
        await expect(link).toHaveAttribute('href', '#history');
        const arrow = link.querySelector('[aria-hidden="true"]:last-child');
        await expect(arrow, 'a trailing arrow').not.toBeNull();
        await expect(box(arrow).left).toBeGreaterThan(box(within(link).getByText('History')).right);
        await userEvent.click(link);
        await expect(args.onFollow).toHaveBeenCalledTimes(1);

        // Read-only and removable: rows that only say the words. Not buttons,
        // not focusable, never a ×, and pressing one leaves the menu open.
        await userEvent.click(more);
        await waitFor(() => expect(more).toHaveAttribute('aria-expanded', 'true'));
        const list = canvas.getByRole('list', { name: 'Filters' });
        for (const s of ['Geography', 'Music']) {
            await expect(body.queryByRole('button', { name: s }), `${s} is not a button`).toBeNull();
            const row = await pressableRow(list, s);
            // Scoped to the row's own `menuitem`, not `.closest()` all the way
            // up: the popup itself carries `tabindex="-1"` as an ancestor of
            // every row, focusable or not.
            const owner = row.closest('[role="menuitem"]');
            await expect(owner.matches('button, a, [tabindex]:not([tabindex="-1"])'), `${s} is not focusable`).toBe(false);
        }
        await userEvent.click(await pressableRow(list, 'Music'));
        await waitFor(() => expect(more, 'a plain row does not close the menu').toHaveAttribute('aria-expanded', 'true'));
        await expect(body.queryByRole('button', { name: /^Remove/ }), 'remove stays on the row').toBeNull();
        await expect(args.onRemove).not.toHaveBeenCalled();

        // Still saving, whatever the behavior: disabled and busy, and
        // pressing it does nothing.
        for (const s of ['Art', 'Latin']) {
            const saving = body.getByRole('menuitem', { name: s });
            await expect(saving, `${s} is disabled`).toHaveAttribute('aria-disabled', 'true');
            await expect(saving, `${s} is busy`).toHaveAttribute('aria-busy', 'true');
            await userEvent.click(saving, { pointerEventsCheck: 0 });
        }
        await expect(args.onSaving).not.toHaveBeenCalled();
    },
};

/**
 * `maxVisible` caps the count even when more would fit.
 */
export const MaxVisible = () => (
    <div style={{ width: '600px' /* token gap: 600px */ }}>
        <TagGroup label="Subjects" overflow="collapse" maxVisible={3}>
            {SUBJECTS.map((s) => <Tag key={s} color="green">{s}</Tag>)}
        </TagGroup>
    </div>
);

MaxVisible.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Three tags plus the overflow tag itself.
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(4));
    await expect(canvas.getByRole('button', { name: '+4 more tags' })).toHaveTextContent('+4');
};

/**
 * One hidden tag is "+1 more tag", not "+1 more tags". The name starts with
 * the visible label, so a person who says what they see can press it.
 */
export const OneMoreTag = () => (
    <div style={{ width: '600px' /* token gap: 600px */ }}>
        <TagGroup label="Subjects" overflow="collapse" maxVisible={1}>
            <Tag color="green">Science</Tag>
            <Tag color="green">History</Tag>
        </TagGroup>
    </div>
);

OneMoreTag.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const more = await canvas.findByRole('button', { name: '+1 more tag' });
    await expect(more).toHaveTextContent('+1');
};

/**
 * The cap is not the width. `maxVisible={0}` puts every tag behind `+n` and
 * squeezes nothing, and a cap of 1 with room to spare shows its tag whole.
 */
export const CapNeverSqueezes = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', width: '600px' /* token gap: 600px */ }}>
        <TagGroup label="None shown" overflow="collapse" maxVisible={0}>
            {SUBJECTS.map((s) => <Tag key={s} color="green">{s}</Tag>)}
        </TagGroup>
        <TagGroup label="One shown" overflow="collapse" maxVisible={1}>
            {SUBJECTS.map((s) => <Tag key={s} color="green" data-testid={`one-${s}`}>{s}</Tag>)}
        </TagGroup>
    </div>
);

CapNeverSqueezes.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const none = canvas.getByRole('list', { name: 'None shown' });
    await expect(
        await within(none).findByRole('button', { name: `+${SUBJECTS.length} more tags` }),
        'every tag is behind +n',
    ).toBeInTheDocument();
    await expect(readCollapseList(none), 'no tag shows, squeezed or not').toBe(0);

    const one = canvas.getByRole('list', { name: 'One shown' });
    await within(one).findByRole('button', { name: `+${SUBJECTS.length - 1} more tags` });
    const words = within(canvas.getByTestId('one-Science')).getByText('Science');
    await expect(words.scrollWidth, 'the one tag is whole').toBeLessThanOrEqual(words.clientWidth);
};

/**
 * A Suggestion is found by the marker it carries, so a memoized Suggestion,
 * or a wrapper that forwards the marker, is still never counted into `+n`.
 */
const MemoSuggestion = React.memo(Suggestion);
const WrappedSuggestion = (props) => <Suggestion {...props} />;
WrappedSuggestion.isSuggestion = Suggestion.isSuggestion;

export const WrappedSuggestionsAreNotCounted = () => (
    <div style={{ width: '600px' /* token gap: 600px */ }}>
        <TagGroup label="Subjects" overflow="collapse" maxVisible={2}>
            {SUBJECTS.slice(0, 4).map((s) => <Tag key={s} color="green">{s}</Tag>)}
            <MemoSuggestion label="Fractions" />
            <WrappedSuggestion label="Ratios" />
        </TagGroup>
    </div>
);

WrappedSuggestionsAreNotCounted.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const more = await canvas.findByRole('button', { name: '+2 more tags' });
    await expect(canvas.getByRole('button', { name: 'Add Fractions, suggested' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Add Ratios, suggested' })).toBeVisible();
    await expect(box(canvas.getByRole('button', { name: 'Add Fractions, suggested' })).left).toBeGreaterThan(box(more).right);
};

/**
 * A set short enough to fit shows no overflow tag.
 *
 * `+0` is the failure this guards: an off-by-one would render an overflow tag
 * claiming nothing is hidden.
 */
export const NoOverflowWhenItFits = () => (
    <TagGroup label="Subjects" overflow="collapse">
        {SUBJECTS.slice(0, 3).map((s) => <Tag key={s} color="teal">{s}</Tag>)}
    </TagGroup>
);

NoOverflowWhenItFits.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
    await expect(canvas.queryByRole('button', { name: /more tags$/ })).toBeNull();
};

/**
 * Conditional children are skipped, not counted.
 *
 * `{cond && <Tag/>}` is ordinary JSX and yields `false`. Counting those would
 * make `+n` claim tags that do not exist.
 */
export const ConditionalChildrenAreNotCounted = () => (
    <TagGroup label="Subjects" overflow="collapse" maxVisible={2}>
        <Tag color="blue">Science</Tag>
        {false && <Tag color="blue">Hidden</Tag>}
        {null}
        <Tag color="blue">History</Tag>
    </TagGroup>
);

ConditionalChildrenAreNotCounted.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
    await expect(canvas.queryByRole('button', { name: /more tags$/ })).toBeNull();
};

/**
 * `+n` is the Figma set's: a gray selectable tag with no swatch, hover the
 * on-surface-variant 08 state layer and pressed its 12. It opens a menu, so it
 * reports expanded, never pressed.
 */
export const OverflowTag = () => (
    <div style={{ width: '240px' /* demo frame */ }}>
        <TagGroup label="Subjects" overflow="collapse" maxVisible={2}>
            {SUBJECTS.map((s) => <Tag key={s} color="green">{s}</Tag>)}
        </TagGroup>
    </div>
);

OverflowTag.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const more = await canvas.findByRole('button', { name: '+5 more tags' });

    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expect(more, 'a menu button, not a toggle').not.toHaveAttribute('aria-pressed');
    await expect(more.textContent).toBe('+5');
    await expect(px(getComputedStyle(more).height)).toBe(20);

    // No swatch: the label is the only thing inside, so the text starts at
    // the padding.
    const words = within(more).getByText('+5');
    await expect(Math.round(box(words).left - box(more).left)).toBe(
        Math.round(px(getComputedStyle(more).paddingLeft) + px(getComputedStyle(more).borderLeftWidth)),
    );

    const bg = (pseudo) => withForcedPseudo(more, pseudo, () => getComputedStyle(more).backgroundColor);
    // A gray tag's colors, in every color mode.
    await inEveryColorMode(async (mode) => {
        await expect(getComputedStyle(more).backgroundColor, `${mode}: rest is clear`).toBe('rgba(0, 0, 0, 0)');
        await expect(getComputedStyle(more).borderTopColor, `${mode}: the gray subtle border`)
            .toBe(tokenColor(canvasElement, '--ds-border-accent-gray-subtle'));
        await expect(getComputedStyle(more).color, `${mode}: neutral words`).toBe(tokenColor(canvasElement, '--ds-text'));
        await expect(bg(':hover'), `${mode}: hover`).toBe(tokenColor(canvasElement, '--ds-background-accent-gray-subtlest'));
        await expect(bg(':active'), `${mode}: pressed`)
            .toBe(tokenColor(canvasElement, '--ds-background-accent-gray-subtlest-pressed'));
    });
};

const MANY = ['Math', 'ELA', 'Art', 'ESL', 'STEM', 'Band', 'Code', 'Film', 'Gym', 'Law', 'Bio', 'Chem', 'Tech', 'Latin'];

/**
 * Fourteen short tags, so `+n` goes from `+10` to `+9` as the row widens. At
 * every width across that boundary the count settles after one measurement
 * and stays settled: it never flips between two values as the label gains or
 * loses a digit.
 */
export const DigitBoundary = () => (
    <div data-testid="frame" style={{ width: '160px' /* demo frame */ }}>
        <TagGroup label="Subjects" overflow="collapse">
            {MANY.map((s) => <Tag key={s} color="blue">{s}</Tag>)}
        </TagGroup>
    </div>
);

const frames = (n) => new Promise((resolve) => {
    const step = (left) => (left ? requestAnimationFrame(() => step(left - 1)) : resolve());
    step(n);
});

DigitBoundary.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const frame = canvas.getByTestId('frame');
    const list = canvas.getByRole('list', { name: 'Subjects' });
    const label = () => within(list).queryByRole('button', { name: /more tags$/ })?.textContent ?? '';

    const seen = new Set();
    for (let width = 120; width <= 360; width += 2) {
        frame.style.width = `${width}px`;
        await frames(3);
        const settled = label();
        // Watch the label for a few more frames: a flip would change it.
        const flips = [];
        const watch = new MutationObserver(() => flips.push(label()));
        watch.observe(list, { subtree: true, characterData: true, childList: true });
        await frames(4);
        watch.disconnect();
        await expect(flips, `at ${width}px the count settled on ${settled}`).toEqual([]);
        await expect(list.scrollWidth, `at ${width}px nothing runs past the edge`).toBeLessThanOrEqual(list.clientWidth);
        seen.add(settled);
    }
    await expect(seen.has('+10'), 'the sweep reaches +10').toBe(true);
    await expect(seen.has('+9'), 'and crosses to +9').toBe(true);
};

/**
 * A parent that re-renders with the same tags measures nothing and keeps its
 * resize observer: only a change to the set, a resize, or a new cap measures.
 */
export const StableOnParentRender = () => {
    const [renders, setRenders] = useState(0);
    const [extra, setExtra] = useState(false);
    const tags = extra ? [...SUBJECTS, 'Latin'] : SUBJECTS;
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', width: '300px' /* token gap: 300px */ }}>
            <TagGroup label="Subjects" overflow="collapse">
                {tags.map((s) => <Tag key={s} color="green">{s}</Tag>)}
            </TagGroup>
            <Button onClick={() => setRenders((n) => n + 1)}>Re-render ({renders})</Button>
            <Button onClick={() => setExtra(true)}>Add Latin</Button>
        </div>
    );
};

StableOnParentRender.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole('list', { name: 'Subjects' });
    await canvas.findByRole('button', { name: /more tags$/ });
    // Let the observer's first report after mounting land before counting.
    await frames(4);

    const measured = spyOn(window, 'getComputedStyle');
    const rebuilt = spyOn(ResizeObserver.prototype, 'disconnect');
    const readsOfList = () => measured.mock.calls.filter(([el]) => el === list).length;
    try {
        for (let i = 0; i < 3; i += 1) {
            await userEvent.click(canvas.getByRole('button', { name: /^Re-render/ }));
        }
        await expect(canvas.getByRole('button', { name: 'Re-render (3)' })).toBeInTheDocument();
        await expect(readsOfList(), 'the same tags are not measured again').toBe(0);
        await expect(rebuilt, 'the observer is kept').not.toHaveBeenCalled();

        // A new tag is a new set: that measures.
        await userEvent.click(canvas.getByRole('button', { name: 'Add Latin' }));
        await waitFor(() => expect(readsOfList()).toBeGreaterThan(0));
        await expect(canvas.getByRole('button', { name: /more tags$/ })).toHaveAccessibleName(
            `+${SUBJECTS.length + 1 - readCollapseList(list)} more tags`,
        );
    } finally {
        measured.mockRestore();
        rebuilt.mockRestore();
    }
};

/** How many tags a person can see on a row. */
const readCollapseList = (list) => Array.from(list.querySelectorAll('[role="listitem"]'))
    .filter((el) => el.checkVisibility({ visibilityProperty: true }) && !el.querySelector('[aria-expanded]')).length;

/**
 * The first tag is replaced while it is squeezed: the row settles on the new
 * tag's own width in the same frame, with no frame showing a wrong count.
 */
export const SqueezedFirstReplaced = () => {
    const [first, setFirst] = useState('Science');
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
            <div style={{ width: '90px' /* token gap: 90px */ }}>
                <TagGroup label="Squeezed" overflow="collapse">
                    {[first, ...SUBJECTS.slice(1)].map((s) => <Tag key={s} color="green">{s}</Tag>)}
                </TagGroup>
            </div>
            <Button onClick={() => setFirst('Art history and visual culture')}>Replace first</Button>
        </div>
    );
};

SqueezedFirstReplaced.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole('list', { name: 'Squeezed' });
    await waitFor(() => expect(readCollapseList(list)).toBe(1));

    // Record every count the row shows, frame by frame, across the swap.
    const counts = [];
    let watching = true;
    const sample = () => {
        counts.push(readCollapseList(list));
        if (watching) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    await userEvent.click(canvas.getByRole('button', { name: 'Replace first' }));
    await new Promise((resolve) => { setTimeout(resolve, 200); });
    watching = false;

    await expect(counts.every((n) => n === 1), `every frame shows one tag: ${counts.join(',')}`).toBe(true);
    await expect(box(within(list).getByRole('button', { name: /more tags$/ })).right)
        .toBeLessThanOrEqual(box(list).right + 0.5);
};

/* --------------------------------------------------------------- alignment */

/**
 * `alignment="end"` lines the tags up on the right edge, for a right-aligned
 * table column: every wrapped row, and the `+n` of a collapsed one.
 */
export const AlignmentRight = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', width: '320px' /* demo frame */ }}>
        <TagGroup label="Wrapped subjects" alignment="end">
            {SUBJECTS.map((s) => <Tag key={s} color="purple" data-testid={`wrap-${s}`}>{s}</Tag>)}
        </TagGroup>
        <TagGroup label="Collapsed subjects" alignment="end" overflow="collapse">
            {SUBJECTS.map((s) => <Tag key={s} color="purple">{s}</Tag>)}
        </TagGroup>
    </div>
);

AlignmentRight.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const wrapped = canvas.getByRole('list', { name: 'Wrapped subjects' });
    const rows = rowsOf(SUBJECTS.map((s) => canvas.getByTestId(`wrap-${s}`)));
    await expect(rows.length).toBeGreaterThan(1);
    for (const row of rows) {
        await expect(Math.round(box(row[row.length - 1]).right), 'each row ends on the right edge')
            .toBe(Math.round(box(wrapped).right));
    }

    const collapsed = canvas.getByRole('list', { name: 'Collapsed subjects' });
    const more = await within(collapsed).findByRole('button', { name: /more tags$/ });
    await expect(Math.round(box(more).right), '+n ends on the right edge').toBe(Math.round(box(collapsed).right));
};

/* ---------------------------------------------------------------- disabled */

/**
 * `disabled` disables every tag and suggestion in the group through the same
 * context a field uses: nothing takes focus, nothing responds, and the group
 * and its controls are announced as disabled.
 */
export const Disabled = {
    args: { onAccept: fn(), onSelect: fn() },
    render: ({ onAccept, onSelect }) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', width: '360px' /* token gap: 360px */ }}>
            <Button>Before</Button>
            <TagGroup label="Focus areas" disabled>
                <Tag color="blue" data-testid="read-only">Read only</Tag>
                <Tag isRemovable color="blue" onAfterRemoveAction={() => {}} data-testid="removable">Removable</Tag>
                <Tag isSelected={false} color="blue" onClick={onSelect}>Selectable</Tag>
                <Tag color="blue" href="#tag" data-testid="link">Link</Tag>
                <Suggestion label="Fractions" onAccept={onAccept} />
                <Suggestion type="prompt" label="Summarize" onAccept={onAccept} />
            </TagGroup>
            <div style={{ width: '200px' /* token gap: 200px */ }}>
                <TagGroup label="Collapsed focus areas" overflow="collapse" disabled>
                    {SUBJECTS.map((s) => <Tag key={s} color="blue" data-testid={`collapsed-${s}`}>{s}</Tag>)}
                    <Suggestion label="Latin" onAccept={onAccept} />
                </TagGroup>
            </div>
            <Button>After</Button>
        </div>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);

        const group = canvas.getByRole('list', { name: 'Focus areas' });

        // Every tag is inert and says so itself: no ×, no link, a disabled
        // toggle, and each tag that is not a button reads "<label>, disabled"
        // (a generic span has no disabled state a screen reader reliably
        // announces), and carries `aria-disabled` so it reads as inactive.
        await expect(within(group).queryByRole('button', { name: /^Remove/ })).toBeNull();
        await expect(within(group).queryByRole('link')).toBeNull();
        await expect(within(group).getByRole('button', { name: 'Selectable' })).toBeDisabled();
        for (const [id, words] of [['read-only', 'Read only'], ['removable', 'Removable'], ['link', 'Link']]) {
            const tag = canvas.getByTestId(id);
            await expect(tag, `${id} is read as disabled`).toHaveTextContent(`${words}, disabled`);
            await expect(tag, `${id} is marked inactive`).toHaveAttribute('aria-disabled', 'true');
            // The words are for a screen reader only: nothing on screen changes.
            const extra = within(tag).getByText(', disabled');
            await expect(px(getComputedStyle(extra).width)).toBeLessThanOrEqual(1);
            await expect(box(tag).width).toBeGreaterThan(box(within(tag).getByText(words)).width);
        }

        // Suggestions read the same context: still named, announced disabled.
        const insert = within(group).getByRole('button', { name: 'Add Fractions, suggested' });
        const prompt = within(group).getByRole('button', { name: 'Summarize, suggested' });
        await expect(insert).toBeDisabled();
        await expect(prompt).toBeDisabled();

        // The collapsed group's +n is disabled with the rest.
        const collapsed = canvas.getByRole('list', { name: 'Collapsed focus areas' });
        const collapsedMore = await within(collapsed).findByRole('button', { name: /more tags$/ });
        await expect(collapsedMore).toBeDisabled();
        // Its suggestion stays on the row after +n, disabled with the group.
        const latin = within(collapsed).getByRole('button', { name: 'Add Latin, suggested' });
        await expect(latin).toBeDisabled();
        await expect(box(latin).left).toBeGreaterThan(box(collapsedMore).right);
        await expect(canvas.getByTestId('collapsed-Science')).toHaveTextContent('Science, disabled');

        // Nothing between Before and After takes focus.
        canvas.getByRole('button', { name: 'Before' }).focus();
        await userEvent.tab();
        await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus();

        // And nothing responds to a press.
        await userEvent.click(insert, { pointerEventsCheck: 0 });
        await userEvent.click(prompt, { pointerEventsCheck: 0 });
        await userEvent.click(latin, { pointerEventsCheck: 0 });
        await userEvent.click(within(group).getByRole('button', { name: 'Selectable' }), { pointerEventsCheck: 0 });
        await expect(args.onAccept).not.toHaveBeenCalled();
        await expect(args.onSelect).not.toHaveBeenCalled();
    },
};

/* ----------------------------------------------------------------- content */

/**
 * A removable set: the group holds the gaps, the tags hold the values.
 */
export const RemovableSet = () => {
    const [picked, setPicked] = useState(SUBJECTS.slice(0, 4));
    return (
        <TagGroup label="Chosen subjects">
            {picked.map((s) => (
                <Tag
                    key={s}
                    isRemovable
                    color="purple"
                    onAfterRemoveAction={() => setPicked((prev) => prev.filter((x) => x !== s))}
                >
                    {s}
                </Tag>
            ))}
        </TagGroup>
    );
};

RemovableSet.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('listitem')).toHaveLength(4);

    await userEvent.click(canvas.getByRole('button', { name: 'Remove History' }));

    // The list shrinks with it — the group counts what is really there.
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
    await expect(canvas.queryByText('History')).toBeNull();
};

/**
 * `onOverflowClick` replaces the menu, for opening a picker instead.
 */
export const CustomOverflowAction = () => {
    const [opened, setOpened] = useState(0);
    return (
        <div>
            <TagGroup
                label="Subjects"
                overflow="collapse"
                maxVisible={2}
                overflowLabel={(n) => `${n} more`}
                onOverflowClick={() => setOpened((n) => n + 1)}
            >
                {SUBJECTS.map((s) => <Tag key={s} color="yellow">{s}</Tag>)}
            </TagGroup>
            <p className="body-default">Picker opened {opened} time(s)</p>
        </div>
    );
};

CustomOverflowAction.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // A custom label still leads the name, then the count in words.
    const more = await canvas.findByRole('button', { name: '5 more, 5 more tags' });
    await expect(more).toHaveTextContent('5 more');

    await userEvent.click(more);
    await expect(canvas.getByText('Picker opened 1 time(s)')).toBeInTheDocument();

    // The menu must NOT also open, or the caller's picker opens over it.
    await expect(canvas.queryByRole('button', { name: 'History' })).toBeNull();
};

/* -------------------------------------------------------------- playground */

/**
 * Interactive playground.
 *
 * The tags are fixed so the controls change the SET: whether it wraps or
 * collapses, which edge it lines up on, and whether it is disabled.
 */
export const Interactive = (args) => (
    <div style={{ maxWidth: '360px' /* token gap: 360px */ }}>
        <TagGroup {...args}>
            {SUBJECTS.map((s) => <Tag key={s} color="blue">{s}</Tag>)}
        </TagGroup>
    </div>
);
Interactive.args = {
    label: 'Subjects',
    overflow: 'wrap',
    alignment: 'start',
    disabled: false,
};

/* ------------------------------------------------------------------- states */

const Group = (props) => {
    const [selected, setSelected] = useState(false);
    return (
        <TagGroup label="Focus areas" {...props}>
            <Tag color="blue">Science</Tag>
            <Tag isSelected={selected} onClick={() => setSelected((was) => !was)} color="blue">Selectable</Tag>
        </TagGroup>
    );
};

/** Rest: a named list; each tag keeps its own state. */
export const Rest = {
    render: () => <Group />,
    play: async ({ canvasElement }) => {
        const list = within(canvasElement).getByRole('list', { name: 'Focus areas' });
        await expect(within(list).getAllByRole('listitem')).toHaveLength(2);
        await expect(list).not.toHaveAttribute('tabindex');
    },
};

/** Hovered: the group has no ground of its own; the tag under the pointer reacts. */
export const Hovered = {
    render: () => <Group />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectNoStateChange(canvas.getByRole('list', { name: 'Focus areas' }), ':hover', 'TagGroup');
        await expectGroundUnder(canvasElement, canvas.getByRole('button', { name: 'Selectable' }), ':hover', '--ds-background-accent-blue-subtlest', 'tag in group');
    },
};

/** Pressed: the group does not react; the tag does. */
export const Pressed = {
    render: () => <Group />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectNoStateChange(canvas.getByRole('list', { name: 'Focus areas' }), ':active', 'TagGroup');
        await expectGroundUnder(canvasElement, canvas.getByRole('button', { name: 'Selectable' }), ':active', '--ds-background-accent-blue-subtlest-pressed', 'tag in group');
    },
};

/** Focused: Tab skips the list and lands on the first control inside it. */
export const Focused = {
    render: () => <Group />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.tab();
        await expect(canvas.getByRole('list', { name: 'Focus areas' })).not.toHaveFocus();
        await expect(canvas.getByRole('button', { name: 'Selectable' })).toHaveFocus();
    },
};

/** Disabled: the set's, passed to every tag. */
export const DisabledSet = {
    render: () => <Group disabled />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const tag = canvas.getByRole('button', { name: 'Selectable' });
        await expect(tag).toBeDisabled();
        await expectGroundUnder(canvasElement, tag, undefined, '--ds-background-disabled', 'tag in disabled group');
        await userEvent.tab();
        await expect(tag).not.toHaveFocus();
    },
};

/** The arrow keys stop on every selectable tag behind `+n`, and a press picks the one under it. */
export const ArrowsReachEveryHiddenTag = {
    render: function Render() {
        const [picked, setPicked] = useState([]);
        return (
            <div style={{ paddingBottom: '240px' /* demo frame */ }}>
                <TagGroup label="Filters" overflow="collapse" maxVisible={1}>
                    {SUBJECTS.slice(0, 5).map((subject) => (
                        <Tag key={subject} color="blue" isSelected={picked.includes(subject)} onClick={() => setPicked((all) => (all.includes(subject) ? all.filter((s) => s !== subject) : [...all, subject]))}>
                            {subject}
                        </Tag>
                    ))}
                </TagGroup>
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const body = within(canvasElement.ownerDocument.body);
        const more = await within(canvasElement).findByRole('button', { name: '+4 more tags' });
        const ticked = () => body.queryAllByRole('menuitemcheckbox', { checked: true }).map((row) => row.textContent);
        more.focus();
        await pressKey('Enter');
        for (const subject of SUBJECTS.slice(1, 5)) {
            await waitFor(() => expect(body.getByRole('menuitemcheckbox', { name: subject })).toHaveFocus());
            await pressKey('ArrowDown');
        }
        await pressKey('Space');
        await waitFor(() => expect(ticked()).toEqual(['Mathematics']));
        await waitFor(() => expect(body.getByRole('menu').getAnimations({ subtree: true })).toHaveLength(0));
        await pressAt(...centerOf(body.getByRole('menuitemcheckbox', { name: 'Geography' })));
        await waitFor(() => expect(ticked()).toEqual(['Mathematics', 'Geography']));
        await pressKey('Escape');
        await waitFor(() => expect(body.queryByRole('menu')).toBeNull());
    },
};
