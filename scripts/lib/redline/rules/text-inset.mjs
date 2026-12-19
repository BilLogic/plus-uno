/**
 * Text in a filled tile has room.
 *
 * A filled tile in a repeated set (tiles that sit at the same place in
 * siblings that share a parent: a day of a week, a time slot) keeps its text
 * at least the side padding token (`--pad-x-sm`) from its edge, has side
 * padding no smaller than its top padding, and shares a width, and a line
 * count for each field, with its siblings: a time that wraps in three tiles
 * and not in the other two reads as an error, not as content. A Tag, Count,
 * Avatar or other chip, a pill (fully rounded), a table or calendar cell and
 * any control have their own padding and rules and are not judged here, and a
 * set of fewer than three has no majority to be off.
 *
 * A shared width and line count are meant only where the tiles are cells of
 * one grid laid out in one row (a week of days). Siblings that size to their
 * content, or stack in a column (buttons, demo frames, rows whose text wraps
 * by content), are not held to one width or one line count. Neither are Cards:
 * each holds its own content.
 */

import { TOLERANCE, boxOf, groupBy, mode, round, sameLine } from './shared.mjs';
import { PART_CLASSES } from '../parts.mjs';

const CHIPS = ['tag', 'countTag', 'avatar', 'status', 'date', 'flag', 'tile', 'choiceTile'].map((p) => PART_CLASSES[p]);
const CELL_ROLES = ['gridcell', 'cell', 'columnheader', 'rowheader'];
/** Fully rounded: the radius reaches half the shorter side. */
const isPill = (e) => e.radius > 0 && e.radius * 2 >= Math.min(e.box.width, e.box.height) - TOLERANCE;
const isCell = (e) => ['td', 'th'].includes(e.tag) || CELL_ROLES.includes(e.role);
// A chip's own parts (a tag's avatar, a change tag's inner tag) keep the chip's padding too: match by prefix.
// Change tag has no parts-table entry of its own; its class is the only signal.
const CHIP_FAMILIES = [PART_CLASSES.tag, PART_CLASSES.avatar, 'plus-change-tag'];
const isChipClass = (c) => c === PART_CLASSES.button || CHIPS.includes(c) || CHIP_FAMILIES.some((f) => c === f || c.startsWith(`${f}__`));
const isChip = (e) => e.control || e.classes?.some(isChipClass) || isPill(e) || isCell(e);
/** Cells of one grid on one line: the only siblings whose width and line counts are meant to match. */
const isTrack = (set) => set.every((t) => t.cohortGrid && sameLine(t.box, set[0].box));

export default {
  id: 'text-inset',
  description: 'Text in a filled tile keeps the side padding token from its edge; side padding is not below top padding; sibling tiles share a width and a line count per field.',
  severity: 'report',
  source: 'design-system/guidelines/foundations/craft-rules.md § Tile inset',
  judge({ elements }, { tileInset = 8 } = {}) {
    const findings = [];
    const tiles = elements.filter((e) => e.filled && e.cohort && e.textInset && !isChip(e));
    for (const set of groupBy(tiles, (e) => e.cohort).values()) {
      if (set.length < 3) continue;
      for (const tile of set) {
        const room = Math.min(tile.textInset.left, tile.textInset.right);
        if (room < tileInset - TOLERANCE) {
          findings.push({
            selector: tile.selector,
            label: tile.label,
            expected: `text at least ${tileInset} from the tile's edge (the side padding token)`,
            measured: round(room),
            offset: round(room - tileInset),
            at: boxOf(tile.box),
          });
        }
        const [top, right, bottom, left] = tile.padding;
        const padX = (right + left) / 2;
        const padY = (top + bottom) / 2;
        if (padX < padY - TOLERANCE) {
          findings.push({
            selector: tile.selector,
            label: tile.label,
            expected: `side padding no smaller than top padding (${round(padY)})`,
            measured: round(padX),
            offset: round(padX - padY),
            at: boxOf(tile.box),
          });
        }
      }
      // Cards in a row hold different content: one width is the grid's job, and line counts are the content's.
      if (!isTrack(set) || set.every((t) => t.classes?.includes(PART_CLASSES.card))) continue;
      const width = mode(set.map((t) => t.box.width));
      for (const tile of set) {
        const offset = round(tile.box.width - width);
        if (Math.abs(offset) <= TOLERANCE) continue;
        findings.push({
          selector: tile.selector,
          label: tile.label,
          expected: `tile width ${round(width)}, the width its siblings share`,
          measured: round(tile.box.width),
          offset,
          at: boxOf(tile.box),
        });
      }
      const fields = Math.max(...set.map((t) => t.items?.length ?? 0));
      for (let at = 0; at < fields; at += 1) {
        const having = set.filter((t) => t.items?.[at]);
        if (having.length < 3) continue;
        const lines = mode(having.map((t) => t.items[at].lines ?? 0));
        for (const tile of having) {
          const n = tile.items[at].lines ?? 0;
          if (n === lines) continue;
          findings.push({
            selector: tile.selector,
            label: tile.label,
            expected: `${lines} ${lines === 1 ? 'line' : 'lines'} in field ${at + 1}, as in the tile's siblings`,
            measured: n,
            offset: n - lines,
            at: boxOf(tile.box),
          });
        }
      }
    }
    return findings;
  },
};
