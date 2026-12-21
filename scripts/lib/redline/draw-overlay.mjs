/**
 * In-page overlay drawer: runs inside page.evaluate to paint marks on the DOM.
 *
 * Self-contained: no imports, no closures. Appends one top-level container
 * at the page origin with outlines, tags, guides, and an unplaced legend.
 */

/**
 * Draws the overlay marks directly on document.body.
 *
 * @param {Array<{ kind: 'fail' | 'report' | 'pass', rule: string, box: { left: number, top: number, width: number, height: number } | null, text: string, band?: object, tag?: object, guide?: { axis: 'x' | 'y', at: number } }>} marks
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

  // 1. Guides: 1px dashed line across the page (or bounded span when start/end are given) along the given axis.
  const drawnGuides = new Set();
  for (const mark of marks) {
    if (!mark.guide?.axis || typeof mark.guide?.at !== 'number') continue;
    const hasBounds = typeof mark.guide.start === 'number' && typeof mark.guide.end === 'number';
    if (mark.kind === 'pass' && mark.guide.axis === 'y' && !hasBounds) continue;
    const guideKey = `${mark.guide.axis}:${mark.guide.at}:${mark.guide.start ?? ''}:${mark.guide.end ?? ''}`;
    if (drawnGuides.has(guideKey)) continue;
    drawnGuides.add(guideKey);

    const guideLine = document.createElement('div');
    guideLine.className = 'redline-guide';
    if (mark.guide.axis === 'x') {
      const top = hasBounds ? mark.guide.start : 0;
      const height = hasBounds ? Math.max(1, mark.guide.end - mark.guide.start) : pageHeight;
      guideLine.style.cssText = [
        'position: absolute',
        `left: ${mark.guide.at}px`,
        `top: ${top}px`,
        'width: 0',
        `height: ${height}px`,
        `border-left: 1px dashed ${COLORS.guide}`,
        'box-sizing: border-box',
      ].join(';');
    } else {
      const left = hasBounds ? mark.guide.start : 0;
      const width = hasBounds ? Math.max(1, mark.guide.end - mark.guide.start) : pageWidth;
      guideLine.style.cssText = [
        'position: absolute',
        `left: ${left}px`,
        `top: ${mark.guide.at}px`,
        `width: ${width}px`,
        'height: 0',
        `border-top: 1px dashed ${COLORS.guide}`,
        'box-sizing: border-box',
      ].join(';');
    }
    container.appendChild(guideLine);
  }

  // 2. Pass marks: one dot per passing guide, placed at the guide's end just outside the
  // elements it lines up (above the first for a column, left of the first for a row),
  // so no dot sits on text or an icon.
  const passGuides = new Map();
  for (const mark of marks) {
    if (mark.kind !== 'pass' || !mark.box) continue;
    const axis = mark.rule === 'center-line' || mark.guide?.axis === 'y' ? 'y' : 'x';
    const at = typeof mark.guide?.at === 'number'
      ? mark.guide.at
      : axis === 'y' ? mark.box.top + mark.box.height / 2 : mark.box.left;
    const key = `${mark.rule}:${axis}:${at}`;
    const prev = passGuides.get(key);
    const start = axis === 'y' ? mark.box.left : mark.box.top;
    if (!prev || start < prev.start) passGuides.set(key, { axis, at, start });
  }
  for (const { axis, at, start } of passGuides.values()) {
    const cx = axis === 'y' ? start - 8 : at;
    const cy = axis === 'y' ? at : start - 8;
    const dot = document.createElement('div');
    dot.className = 'redline-pass-dot';
    dot.style.cssText = [
      'position: absolute',
      `left: ${cx - 3}px`,
      `top: ${cy - 3}px`,
      'width: 6px',
      'height: 6px',
      'border-radius: 50%',
      `background: ${COLORS.pass}`,
      'box-sizing: border-box',
    ].join(';');
    container.appendChild(dot);
  }

  // 3. Gap rule bands (group-gap, heading-gap, token-step, container-spec): thin band between measured boxes.
  for (const mark of marks) {
    if (!mark.band) continue;
    const band = document.createElement('div');
    band.className = `redline-band redline-band--${mark.kind}`;
    const bandColor = mark.kind === 'fail' ? COLORS.fail : mark.kind === 'pass' ? COLORS.pass : COLORS.report;
    band.style.cssText = [
      'position: absolute',
      `left: ${mark.band.left}px`,
      `top: ${mark.band.top}px`,
      `width: ${mark.band.width}px`,
      `height: ${mark.band.height}px`,
      `background: ${bandColor}`,
      'opacity: 0.2',
      `outline: 1px dashed ${bandColor}`,
      'box-sizing: border-box',
    ].join(';');
    container.appendChild(band);
  }

  // 4. Fail and report outline boxes.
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

  // 5. Tags for placed marks (fail, report, and pass with text). Uses coordinates computed in Node.
  for (const mark of marks) {
    if (!mark.box) continue;
    if (mark.kind === 'pass' && !mark.text) continue;

    const tag = document.createElement('div');
    tag.className = `redline-tag redline-tag--${mark.kind}`;
    tag.textContent = mark.text;
    const bgColor = mark.kind === 'fail' ? COLORS.fail : mark.kind === 'report' ? COLORS.report : COLORS.pass;

    const left = mark.tag ? mark.tag.left : mark.box.left;
    const top = mark.tag ? mark.tag.top : Math.max(0, mark.box.top - 16);
    const moved = mark.tag ? mark.tag.moved : false;

    tag.style.cssText = [
      'position: absolute',
      `left: ${left}px`,
      `top: ${top}px`,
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

    // Leader line from moved tag back to its box
    if (moved) {
      const tagW = mark.tag ? mark.tag.width : (tag.offsetWidth || mark.text.length * 7 + 8);
      const tagH = mark.tag ? mark.tag.height : 16;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      const startX = left + Math.min(tagW / 2, 20);
      const startY = top > mark.box.top ? top : top + tagH;
      const targetX = mark.box.left + Math.min(mark.box.width / 2, 20);
      const targetY = top > mark.box.top ? mark.box.top + mark.box.height : mark.box.top;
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

  // 6. Marks with box: null listed in a legend in the top-right corner.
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
