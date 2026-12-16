/**
 * Pure tag layout: places annotations so no two tags overlap and boxes stay readable.
 *
 * Runs without a DOM: given anchor boxes, tag dimensions, and a viewport, computes
 * the non-overlapping coordinates for each tag in order. When a tag would overlap
 * an already placed tag or the anchor box's interior, it is moved down first, then
 * to the right, remaining within the viewport.
 */

const TAG_GAP_Y = 2;
const TAG_GAP_X = 4;
const DEFAULT_TAG_HEIGHT = 16;
const MAX_PLACEMENT_ATTEMPTS = 200;

/**
 * Checks whether two boxes overlap with an optional margin gap.
 *
 * @param {{ left: number, top: number, width: number, height: number }} a
 * @param {{ left: number, top: number, width: number, height: number }} b
 * @param {number} [gap=0]
 * @returns {boolean}
 */
export function intersects(a, b, gap = 0) {
  if (!a || !b) return false;
  return (
    a.left < b.left + b.width + gap &&
    a.left + a.width + gap > b.left &&
    a.top < b.top + b.height + gap &&
    a.top + a.height + gap > b.top
  );
}

/**
 * Places a single tag clear of already placed tags and anchor box interiors.
 *
 * @param {{ anchor?: object, box?: object, width: number, height?: number }} candidate
 * @param {Array<{ left: number, top: number, width: number, height: number }>} placed
 * @param {{ width?: number, height?: number }} [viewport]
 * @param {Array<object>} [obstacles]
 * @returns {{ left: number, top: number, width: number, height: number, moved: boolean, anchor: object }}
 */
export function placeTag(candidate, placed = [], viewport = { width: 1440, height: 900 }, obstacles = []) {
  const anchor = candidate.anchor ?? candidate.box ?? { left: 0, top: 0, width: 0, height: 0 };
  const allObstacles = obstacles.length > 0 ? obstacles : [anchor];
  const tagW = candidate.width;
  const tagH = candidate.height ?? DEFAULT_TAG_HEIGHT;
  const viewW = viewport.width ?? 1440;
  const viewH = viewport.height ?? 900;

  const maxLeft = Math.max(0, viewW - tagW);
  const maxTop = Math.max(0, viewH - tagH);

  let initialTop = anchor.top - tagH;
  if (initialTop < 0) {
    initialTop = anchor.top + anchor.height + TAG_GAP_Y;
  }
  if (initialTop > maxTop) {
    initialTop = Math.max(0, anchor.top);
  }

  let initialLeft = anchor.left;
  if (initialLeft < 0) initialLeft = 0;
  if (initialLeft > maxLeft) initialLeft = maxLeft;

  // Second choice, before scanning down: beside the anchor on its right, level with its top,
  // so a tag stays next to what it names instead of joining a stack below the page.
  const isClear = (box) =>
    box.left >= 0 && box.left <= maxLeft && box.top >= 0 && box.top <= maxTop &&
    !placed.some((p) => intersects(box, p, TAG_GAP_Y)) &&
    !allObstacles.some((a) => a.height > 0 && intersects(box, a, 0));
  const above = { left: initialLeft, top: initialTop, width: tagW, height: tagH };
  const beside = { left: anchor.left + anchor.width + TAG_GAP_X, top: Math.max(0, anchor.top), width: tagW, height: tagH };
  if (!isClear(above) && isClear(beside)) {
    return { ...beside, moved: true, anchor };
  }

  let currLeft = initialLeft;
  let currTop = initialTop;
  let attempts = 0;
  let found = false;

  while (!found && attempts++ < MAX_PLACEMENT_ATTEMPTS) {
    if (currLeft > maxLeft) currLeft = maxLeft;

    if (currTop > maxTop) {
      // Hit bottom of the viewport: move right past tags and obstacles in this column, restart from initialTop.
      const colBox = { left: currLeft, top: 0, width: tagW, height: viewH };
      const inCol = [...placed, ...allObstacles].filter((p) => intersects(colBox, p, TAG_GAP_X));
      const rightEdge = inCol.length > 0 ? Math.max(...inCol.map((p) => p.left + p.width)) + TAG_GAP_X : currLeft + tagW + TAG_GAP_X;
      if (rightEdge <= maxLeft) {
        currLeft = rightEdge;
        currTop = Math.min(initialTop, maxTop);
        continue;
      } else {
        // Can move no further right inside the viewport; clamp and finish.
        currTop = maxTop;
        break;
      }
    }

    const testBox = { left: currLeft, top: currTop, width: tagW, height: tagH };

    // 1. Collision with an already placed tag.
    const hitTag = placed.find((p) => intersects(testBox, p, TAG_GAP_Y));
    if (hitTag) {
      currTop = hitTag.top + hitTag.height + TAG_GAP_Y;
      const hitObstacleAfterTag = allObstacles.find((a) => a.height > 0 && intersects({ left: currLeft, top: currTop, width: tagW, height: tagH }, a, 0));
      if (hitObstacleAfterTag) {
        currTop = hitObstacleAfterTag.top + hitObstacleAfterTag.height + TAG_GAP_Y;
      }
      continue;
    }

    // 2. Collision with any obstacle (such as heading or label text, or anchor interior).
    const hitObstacle = allObstacles.find((a) => a.height > 0 && intersects(testBox, a, 0));
    if (hitObstacle) {
      currTop = hitObstacle.top + hitObstacle.height + TAG_GAP_Y;
      continue;
    }

    found = true;
  }

  const moved = currLeft !== initialLeft || currTop !== initialTop;
  return { left: currLeft, top: currTop, width: tagW, height: tagH, moved, anchor };
}

/**
 * Places an array of tags in order, ensuring no two placed tags intersect.
 *
 * @param {Array<{ anchor?: object, box?: object, width?: number, height?: number, text?: string }>} items
 * @param {{ width?: number, height?: number }} [viewport]
 * @param {Array<object>} [customObstacles]
 * @returns {Array<{ left: number, top: number, width: number, height: number, moved: boolean, anchor: object }>}
 */
export function placeTags(items, viewport = { width: 1440, height: 900 }, customObstacles = null) {
  const placed = [];
  const obstacles = customObstacles
    ? customObstacles.filter((a) => a && a.height > 0)
    : items
        .flatMap((i) => [i.anchor ?? i.box, ...(i.obstacles ?? [])])
        .filter((a) => a && a.height > 0 && a.height <= 80);

  for (const item of items) {
    const width = item.width ?? (item.text ? item.text.length * 7 + 8 : 60);
    const height = item.height ?? DEFAULT_TAG_HEIGHT;
    const anchor = item.anchor ?? item.box ?? { left: 0, top: 0, width: 0, height: 0 };
    const placedBox = placeTag({ ...item, anchor, width, height }, placed, viewport, obstacles);
    placed.push({ ...item, ...placedBox });
  }
  return placed;
}
