import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Button, useShowMore } from '@/components';
import { listen } from '@/lib/heard';
import { focusByKeyboard } from '@/components/_internal/overflowPlays';
import { fitsCanvas } from '@/storybook-docs/lib/anatomy-asserts.js';
import { FitStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { expectFullScale, expectNotInert } from '@/storybook-docs/lib/live-example-asserts.js';
import { expectShowMoreHeard } from '@/storybook-docs/lib/show-more-play.js';
import { pressAt, pressKey } from '@/storybook-docs/lib/test-viewport.js';
import { ShowMoreWithCount } from './OverflowExamples.jsx';
import {
    ClippedCell,
    FOLD_STAGE,
    FoldedTags,
    LONG_ERROR,
    LONG_NOTE,
    LONG_STATUS,
    LONG_TAG,
    LONG_TITLE,
    LongTags,
    NARROW,
    PagedTable,
    SUBJECTS,
    TABLE_STAGE,
    Wrap,
} from './overflowDemo.jsx';

/**
 * Overflow: the pattern page's examples, run in the Storybook tests. Each
 * composes the real parts holding text longer than their room and asserts the
 * answer: titles and messages wrap, cells and tags end in an ellipsis with the
 * full text reachable only while clipped, a TagGroup folds the rest into +n,
 * and a table pages in its footer.
 *
 * Run: npx vitest run --project=storybook design-system/src/storybook-docs/patterns/Overflow/Overflow.stories.jsx
 */
export default {
    // A test harness and the page's figures: `!dev` keeps it out of the sidebar. The page is Patterns/States/Overflow (Overflow.mdx).
    title: 'Patterns/States/Overflow/Examples',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'padded' },
};

const rect = (el) => el.getBoundingClientRect();
const bodyOf = (canvasElement) => within(canvasElement.ownerDocument.body);
const staged = (story, width) => <FitStage width={width} scrollable>{story}</FitStage>;

/** True while an element's text is cut: its content is wider than its box. */
const isClipped = (el) => el.scrollWidth > el.clientWidth;

/** The element that holds a label's text and ellipsizes, inside a tag. */
const textOf = (root, label) => {
    const hit = [...root.querySelectorAll('*')].find((el) => el.children.length === 0 && el.textContent === label);
    return hit;
};

/* ------------------------------------------------------------------- wrap */

/** A long title and a long error take more lines; nothing is cut. */
export const WrapTitlesAndErrors = {
    name: 'Wrap: titles and messages',
    render: () => staged(<Wrap />, NARROW),
    play: async ({ canvas, canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const title = canvas.getByRole('heading', { name: LONG_TITLE });
        const error = canvas.getByText(LONG_ERROR);
        for (const [name, el] of [['title', title], ['error', error]]) {
            await expect(el.scrollWidth, `the ${name} is never wider than its box`).toBeLessThanOrEqual(el.clientWidth + 1);
            await expect(getComputedStyle(el).textOverflow, `the ${name} has no ellipsis`).not.toBe('ellipsis');
        }
        const lineHeight = parseFloat(getComputedStyle(title).lineHeight);
        await expect(rect(title).height, 'the title runs to more than one line').toBeGreaterThan(lineHeight * 1.5);
        await expect(rect(error).height, 'the error runs to more than one line').toBeGreaterThan(parseFloat(getComputedStyle(error).lineHeight) * 1.5);
        await fitsCanvas(canvasElement);
    },
};

/* --------------------------------------------------------------- truncate */

/** A cell longer than its column ends in an ellipsis on one line, and is a tab stop only while clipped. The picture holds its Tooltip open, as the heading says. */
export const TruncatedCell = {
    name: 'Truncate: a cell',
    render: () => staged(<ClippedCell held />, TABLE_STAGE),
    play: async ({ canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        await waitFor(() => expect(bodyOf(canvasElement).getAllByRole('tooltip').some((tip) => tip.textContent === LONG_NOTE), 'the picture shows the full note in its Tooltip').toBe(true));
        const clipped = textOf(canvasElement, LONG_NOTE);
        await expect(getComputedStyle(clipped).textOverflow, 'the cell ends in an ellipsis').toBe('ellipsis');
        await expect(getComputedStyle(clipped).whiteSpace, 'on one line').toBe('nowrap');
        await expect(isClipped(clipped), 'the note is cut').toBe(true);
        await expect(clipped.closest('[title]'), 'never the browser title attribute').toBeNull();
        await expect(clipped.closest('[tabindex="0"]') ?? clipped.getAttribute('tabindex') !== null, 'a clipped cell is a tab stop').toBeTruthy();
        const fits = textOf(canvasElement, 'On track');
        await expect(isClipped(fits), 'a short note is not cut').toBe(false);
        await expect(fits.getAttribute('tabindex'), 'an unclipped cell is not a tab stop').toBeNull();
        await fitsCanvas(canvasElement);
    },
};

/** A clipped cell opens its full text in a Tooltip on focus; the full text is in the DOM throughout. */
export const TruncatedCellTooltip = {
    name: 'Test: a clipped cell opens its text',
    render: () => staged(<ClippedCell />, TABLE_STAGE),
    play: async ({ canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const clipped = textOf(canvasElement, LONG_NOTE);
        await expect(clipped.textContent, 'the full text is always in the DOM').toBe(LONG_NOTE);
        const stop = clipped.getAttribute('tabindex') !== null ? clipped : clipped.closest('[tabindex="0"]');
        focusByKeyboard(stop);
        await waitFor(() => expect(bodyOf(canvasElement).getAllByRole('tooltip').some((tip) => tip.textContent === LONG_NOTE), 'the Tooltip opens on focus').toBe(true));
    },
};

/** A short cell gets no Tooltip. */
export const UnclippedCellNoTooltip = {
    name: 'Test: an unclipped cell has no Tooltip',
    render: () => staged(<ClippedCell note="Starts with number lines" />, TABLE_STAGE),
    play: async ({ canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const short = textOf(canvasElement, 'Starts with number lines');
        await expect(isClipped(short)).toBe(false);
        await expect(short.getAttribute('tabindex'), 'not a tab stop').toBeNull();
        await expect(short.closest('[title]'), 'no title attribute either').toBeNull();
        await userEvent.hover(short);
        await new Promise((resolve) => setTimeout(resolve, 400));
        await expect(bodyOf(canvasElement).queryAllByRole('tooltip').some((tip) => tip.textContent === 'Starts with number lines'), 'no Tooltip for a value that fits').toBe(false);
    },
};

/** A Tag past 180 and a StatusTag past 200 end in an ellipsis, with the full text in a Tooltip. */
export const TruncatedTags = {
    name: 'Truncate: a Tag and a StatusTag',
    render: () => staged(<LongTags />, NARROW),
    play: async ({ canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const tag = textOf(canvasElement, LONG_TAG);
        const status = textOf(canvasElement, LONG_STATUS);
        await expect(isClipped(tag), 'the Tag is clipped').toBe(true);
        await expect(isClipped(status), 'the StatusTag is clipped').toBe(true);
        const box = (el) => el.closest('.plus-tag, .plus-status');
        await expect(rect(box(tag)).width, 'a Tag stops at 180').toBeLessThanOrEqual(180.5);
        await expect(rect(box(status)).width, 'a StatusTag stops at 200').toBeLessThanOrEqual(200.5);
        await expect(tag.textContent, 'the full text stays in the DOM').toBe(LONG_TAG);
        await fitsCanvas(canvasElement);
    },
};

/* ------------------------------------------------------------------- fold */

/** A TagGroup that collapses keeps one line and folds the rest behind +n. */
export const FoldedTagGroup = {
    name: 'Fold: a TagGroup',
    render: () => staged(<FoldedTags />, FOLD_STAGE),
    play: async ({ canvas, canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const list = canvas.getByRole('list', { name: 'Subjects' });
        const fold = () => within(list).queryByRole('button', { name: /more tags?$/ });
        // A tag on the row, not a measuring copy and not one hidden past the edge.
        const shown = () => SUBJECTS.flatMap((subject) => within(list).queryAllByText(subject)
            .filter((el) => el.checkVisibility({ visibilityProperty: true })));
        await waitFor(() => expect(fold(), 'the rest fold behind a +n').toBeTruthy());
        await expect(fold().textContent, 'the fold says how many it holds').toMatch(/^\+\d+$/);
        await expect(shown().length + Number(fold().textContent.slice(1)), 'shown plus folded is every tag').toBe(SUBJECTS.length);
        await expect(new Set(shown().map((el) => Math.round(rect(el).top))).size, 'one line').toBe(1);
        await fitsCanvas(canvasElement);

        await userEvent.click(fold());
        const history = await canvas.findByRole('menuitem', { name: 'History' });
        await waitFor(() => expect(history).toBeVisible());
        await userEvent.keyboard('{Escape}');
    },
};

/* ------------------------------------------------------------------- page */

/** A Dynamic table pages in its own footer, the pager at the end, instead of growing. */
export const PagedInFooter = {
    name: 'Page: a table',
    render: () => staged(<PagedTable />, TABLE_STAGE),
    play: async ({ canvas, canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const footer = canvasElement.querySelector('.plus-table-footer');
        const pager = within(footer).getByRole('navigation', { name: 'Students pages' });
        await expect(canvasElement.querySelector('.plus-container-section-footer'), 'the Section holds no footer of its own').toBeNull();
        await expect(within(footer).getByText('1–4 of 8 students')).toBeVisible();
        // The footer pads its own end, so the pager ends where that padding starts.
        const footerEnd = rect(footer).right - parseFloat(getComputedStyle(footer).paddingRight);
        await expect(rect(pager).right, 'the pager sits at the end of the footer').toBeCloseTo(footerEnd, -1);
        await expect(canvas.getAllByRole('row').length, 'the rows stay at one page').toBe(5);
        await expect(canvas.getByText('Ava Thompson')).toBeVisible();
        await fitsCanvas(canvasElement);

        await userEvent.click(within(pager).getByRole('button', { name: 'Page 2' }));
        await expect(within(pager).getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
        await expect(canvas.getByText('Emily Chen')).toBeVisible();
        await expect(canvas.queryByText('Ava Thompson')).toBeNull();
    },
};

/* ------------------------------------------------------------- show n more */

/** The page's "Show n more" example says how many students show, once a press, by keyboard, mouse and touch. */
export const ShowMoreHeard = {
    name: 'Test: Show n more says the count',
    render: () => <ShowMoreWithCount />,
    play: async ({ canvas }) => {
        await expectShowMoreHeard(canvas.getByRole('button', { name: 'Show 4 more' }), {
            open: 'Showing 6 of 6 students',
            close: 'Showing 2 of 6 students',
        });
    },
};

/** A list of subjects with no "Show less": its button goes away with the last press. */
const OneWayList = ({ label, row }) => {
    const [all, setAll] = useState(false);
    const shown = all ? SUBJECTS.length : 2;
    const { listRef, buttonRef, press } = useShowMore({ shown, total: SUBJECTS.length, noun: 'subjects' });
    return (
        <div>
            <ul ref={listRef} aria-label={label}>
                {SUBJECTS.slice(0, shown).map((subject) => <li key={subject}>{row(subject)}</li>)}
            </ul>
            {all ? null : <Button ref={buttonRef} text={`Show ${SUBJECTS.length - 2} more`} onClick={press(() => setAll(true))} />}
        </div>
    );
};

/** When the button goes away, focus moves to the first new item: its control, or the item itself for as long as focus is there. */
export const ShowMoreButtonLeaves = {
    name: 'Test: focus moves to the first new item when the button goes',
    render: () => (
        <>
            <OneWayList label="Subjects as text" row={(subject) => subject} />
            <OneWayList label="Subjects as links" row={(subject) => <a href="#subject">{subject}</a>} />
            <OneWayList label="Subjects by mouse" row={(subject) => subject} />
            <Button text="After the lists" />
        </>
    ),
    play: async ({ canvas }) => {
        const text = canvas.getByRole('list', { name: 'Subjects as text' });
        const links = canvas.getByRole('list', { name: 'Subjects as links' });
        const mouse = canvas.getByRole('list', { name: 'Subjects by mouse' });
        const buttonOf = (list) => within(list.parentElement).getByRole('button');
        const words = `Showing ${SUBJECTS.length} of ${SUBJECTS.length} subjects`;
        const { said, stop } = listen();
        try {
            buttonOf(text).focus();
            if (!await pressKey('Enter')) return;
            await waitFor(() => expect(said).toEqual([words]));
            const item = text.children[2];
            await expect(document.activeElement, 'the first new item').toBe(item);

            await pressKey('Tab');
            await expect(item, 'the item is no tab stop once focus leaves').not.toHaveAttribute('tabindex');
            await expect(document.activeElement).toBe(links.querySelector('a'));

            buttonOf(links).focus();
            await pressKey('Space');
            await expect(document.activeElement, 'the first new item’s link').toBe(links.children[2].querySelector('a'));
            await waitFor(() => expect(said).toEqual([words, words]));

            const { left, top, width, height } = buttonOf(mouse).getBoundingClientRect();
            await pressAt(left + width / 2, top + height / 2);
            await expect(document.activeElement).toBe(mouse.children[2]);
            await expect(mouse.children[2].matches(':focus-visible'), 'a mouse press draws no focus ring').toBe(false);
            await waitFor(() => expect(said).toEqual([words, words, words]));
        } finally {
            stop();
        }
    },
};
