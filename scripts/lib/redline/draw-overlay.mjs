/**
 * In-page overlay drawer: runs inside page.evaluate to paint marks on the DOM.
 *
 * Self-contained: no imports, no closures. Appends one top-level container
 * at the page origin with outlines, tags, guides, and an unplaced legend.
 */

/**
 * Draws the overlay marks directly on document.body.
 *
 * @param {Array<{ kind: 'fail' | 'report' | 'pass', rule: string, box: { left: number, top: number, width: number, height: number } | null, text: string, guide?: { axis: 'x' | 'y', at: number } }>} marks
 */
export function drawOverlay(marks) {
  const CONTAINER_ID = 'redline-overlay-root';
  const existing = document.getElementById(CONTAINER_ID);
  if (existing) existing.remove();

  // Colors are literals here on purpose: this is a tool drawing on any page, not PLUS UI.
  const COLORS = {
    fail: '#d32f2f',
    report: '#d97706',
    pass: '#16a34a',
    guide: '#0284c7',
  };

  const container = document.createElement('div');
  container.id = CONTAINER_ID;
  container.setAttribute('aria-hidden', 'true');
  container.style.cssText = [
    'position: absolute',
    'top: 0',
    'left: 0',
    'width: 100%',
    'min-height: 100%',
    'pointer-events: none',
    'z-index: 2147483647',
    'font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    'font-size: 11px',
    'line-height: 14px',
  ].join(';');
  document.body.appendChild(container);

  const pageHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight, window.innerHeight);
  const pageWidth = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth, window.innerWidth);

  // 1. Guides: 1px dashed line across the page along the given axis. A passing
  // row's center line is left out: one line per aligned row buries the page, and
  // its green dot already says it sits on the line. Columns stay, since a column
  // is what the dots are checked against.
  const drawnGuides = new Set();
  for (const mark of marks) {
    if (!mark.guide?.axis || typeof mark.guide?.at !== 'number') continue;
    if (mark.kind === 'pass' && mark.guide.axis === 'y') continue;
    const guideKey = `${mark.guide.axis}:${mark.guide.at}`;
    if (drawnGuides.has(guideKey)) continue;
    drawnGuides.add(guideKey);

    const guideLine = document.createElement('div');
    guideLine.className = 'redline-guide';
    if (mark.guide.axis === 'x') {
      guideLine.style.cssText = [
        'position: absolute',
        `left: ${mark.guide.at}px`,
        'top: 0',
        'width: 0',
        `height: ${pageHeight}px`,
        `border-left: 1px dashed ${COLORS.guide}`,
        'box-sizing: border-box',
      ].join(';');
    } else {
      guideLine.style.cssText = [
        'position: absolute',
        'left: 0',
        `top: ${mark.guide.at}px`,
        `width: ${pageWidth}px`,
        'height: 0',
        `border-top: 1px dashed ${COLORS.guide}`,
        'box-sizing: border-box',
      ].join(';');
    }
    container.appendChild(guideLine);
  }

  // 2. Pass marks: small green dot centered on its box or alignment guide.
  for (const mark of marks) {
    if (mark.kind !== 'pass' || !mark.box) continue;
    const cx = mark.guide?.axis === 'x' ? mark.guide.at : mark.box.left + mark.box.width / 2;
    const cy = mark.guide?.axis === 'y' ? mark.guide.at : mark.box.top + mark.box.height / 2;
    const dot = document.createElement('div');
    dot.className = 'redline-pass-dot';
    dot.style.cssText = [
      'position: absolute',
      `left: ${cx - 4}px`,
      `top: ${cy - 4}px`,
      'width: 8px',
      'height: 8px',
      'border-radius: 50%',
      `background: ${COLORS.pass}`,
      'box-sizing: border-box',
    ].join(';');
    container.appendChild(dot);
  }

  // 3. Fail and report outline boxes.
  for (const mark of marks) {
    if (!mark.box || mark.kind === 'pass') continue;
    const outline = document.createElement('div');
    outline.className = `redline-box redline-box--${mark.kind}`;
    const borderStyle = mark.kind === 'fail' ? `1px solid ${COLORS.fail}` : `1px dashed ${COLORS.report}`;
    outline.style.cssText = [
      'position: absolute',
      `left: ${mark.box.left}px`,
      `top: ${mark.box.top}px`,
      `width: ${mark.box.width}px`,
      `height: ${mark.box.height}px`,
      `outline: ${borderStyle}`,
      'box-sizing: border-box',
    ].join(';');
    container.appendChild(outline);
  }

  // SVG layer for leader lines connecting moved tags back to their boxes.
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.style.cssText = 'position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible;';
  container.appendChild(svg);

  function intersects(a, b, gap = 0) {
    if (!a || !b) return false;
    return (
      a.left < b.left + b.width + gap &&
      a.left + a.width + gap > b.left &&
      a.top < b.top + b.height + gap &&
      a.top + a.height + gap > b.top
    );
  }

  // 4. Tags for placed marks (fail, report, and pass with box if any).
  const placedTags = [];
  const obstacles = marks
    .map((m) => m.box)
    .filter((b) => b && b.height > 0 && b.height <= 80);

  for (const mark of marks) {
    if (!mark.box) continue;
    if (mark.kind === 'pass' && !mark.text) continue;

    const tag = document.createElement('div');
    tag.className = `redline-tag redline-tag--${mark.kind}`;
    tag.textContent = mark.text;
    const bgColor = mark.kind === 'fail' ? COLORS.fail : mark.kind === 'report' ? COLORS.report : COLORS.pass;
    tag.style.cssText = [
      'position: absolute',
      `background: ${bgColor}`,
      'color: #ffffff',
      'padding: 1px 4px',
      'border-radius: 2px',
      'font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      'font-size: 11px',
      'font-weight: 500',
      'line-height: 14px',
      'white-space: nowrap',
      'box-sizing: border-box',
    ].join(';');
    container.appendChild(tag);

    const tagW = tag.offsetWidth || (mark.text.length * 7 + 8);
    const tagH = tag.offsetHeight || 16;
    const maxLeft = Math.max(0, pageWidth - tagW);
    const maxTop = Math.max(0, pageHeight - tagH);

    let initialTop = mark.box.top - tagH;
    if (initialTop < 0) {
      initialTop = mark.box.top + mark.box.height + 2;
    }
    if (initialTop > maxTop) {
      initialTop = Math.max(0, mark.box.top);
    }

    let initialLeft = mark.box.left;
    if (initialLeft < 0) initialLeft = 0;
    if (initialLeft > maxLeft) initialLeft = maxLeft;

    let currLeft = initialLeft;
    let currTop = initialTop;
    let attempts = 0;
    let found = false;

    while (!found && attempts++ < 200) {
      if (currLeft > maxLeft) currLeft = maxLeft;

      if (currTop > maxTop) {
        const colBox = { left: currLeft, top: 0, width: tagW, height: pageHeight };
        const inCol = placedTags.filter((p) => intersects(colBox, p, 4));
        const rightEdge = inCol.length > 0 ? Math.max(...inCol.map((p) => p.left + p.width)) + 4 : currLeft + tagW + 4;
        if (rightEdge <= maxLeft) {
          currLeft = rightEdge;
          currTop = Math.min(initialTop, maxTop);
          continue;
        } else {
          currTop = maxTop;
          break;
        }
      }

      const testBox = { left: currLeft, top: currTop, width: tagW, height: tagH };

      const hitTag = placedTags.find((p) => intersects(testBox, p, 2));
      if (hitTag) {
        currTop = hitTag.top + hitTag.height + 2;
        const hitObstacleAfterTag = obstacles.find((a) => intersects({ left: currLeft, top: currTop, width: tagW, height: tagH }, a, 0));
        if (hitObstacleAfterTag) {
          currTop = hitObstacleAfterTag.top + hitObstacleAfterTag.height + 2;
        }
        continue;
      }

      if (currLeft !== initialLeft || currTop !== initialTop) {
        const hitObstacle = obstacles.find((a) => intersects(testBox, a, 0));
        if (hitObstacle) {
          currTop = hitObstacle.top + hitObstacle.height + 2;
          continue;
        }
      }

      found = true;
    }

    const moved = currLeft !== initialLeft || currTop !== initialTop;
    placedTags.push({ left: currLeft, top: currTop, width: tagW, height: tagH });
    tag.style.left = `${currLeft}px`;
    tag.style.top = `${currTop}px`;

    // Leader line from moved tag back to its box
    if (moved) {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      const startX = currLeft + Math.min(tagW / 2, 20);
      const startY = currTop > mark.box.top ? currTop : currTop + tagH;
      const targetX = mark.box.left + Math.min(mark.box.width / 2, 20);
      const targetY = currTop > mark.box.top ? mark.box.top + mark.box.height : mark.box.top;
      line.setAttribute('x1', String(Math.round(startX)));
      line.setAttribute('y1', String(Math.round(startY)));
      line.setAttribute('x2', String(Math.round(targetX)));
      line.setAttribute('y2', String(Math.round(targetY)));
      line.setAttribute('stroke', bgColor);
      line.setAttribute('stroke-width', '1');
      line.setAttribute('stroke-dasharray', '2,2');
      line.setAttribute('opacity', '0.7');
      svg.appendChild(line);
    }
  }

  // 5. Marks with box: null listed in a legend in the top-right corner.
  const unplaced = marks.filter((m) => !m.box);
  if (unplaced.length > 0) {
    const legend = document.createElement('div');
    legend.className = 'redline-legend';
    legend.style.cssText = [
      'position: fixed',
      'top: 8px',
      'right: 8px',
      'background: rgba(0, 0, 0, 0.85)',
      'color: #ffffff',
      'padding: 8px 12px',
      'border-radius: 4px',
      'font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      'font-size: 11px',
      'line-height: 16px',
      'display: flex',
      'flex-direction: column',
      'gap: 4px',
      'max-width: 320px',
      'z-index: 2147483647',
      'box-sizing: border-box',
    ].join(';');

    for (const mark of unplaced) {
      const item = document.createElement('div');
      item.className = `redline-tag redline-tag--${mark.kind}`;
      item.textContent = mark.text;
      const badgeColor = mark.kind === 'fail' ? COLORS.fail : mark.kind === 'report' ? COLORS.report : COLORS.pass;
      item.style.cssText = [
        'display: inline-block',
        `background: ${badgeColor}`,
        'color: #ffffff',
        'padding: 1px 4px',
        'border-radius: 2px',
        'font-size: 11px',
        'line-height: 14px',
        'white-space: nowrap',
      ].join(';');
      legend.appendChild(item);
    }
    container.appendChild(legend);
  }
}
