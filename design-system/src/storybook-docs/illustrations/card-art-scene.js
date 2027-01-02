import { PAINT } from './paint.js';

/**
 * Card image art that survives a crop: a Card crops its picture to 16:9, 4:3,
 * 1:1 or a narrower side column, so the fill runs edge to edge and the chart
 * stays inside the middle 46 of 160 units. `scripts/export-kit-art.mjs` writes
 * the light and dark SVGs from this scene.
 */
export const CARD_ART_BOX = {
  width: 160,
  height: 90,
  exportWidth: 320,
  exportHeight: 180,
};

const BAR_HEIGHTS = [22, 16, 28, 20, 36];
const BAR_WIDTH = 6;
const BAR_GAP = 4;

export const cardArtNodes = ({ x = 0, y = 0, w = CARD_ART_BOX.width, h = CARD_ART_BOX.height, accent = false } = {}) => {
  const chartWidth = BAR_HEIGHTS.length * BAR_WIDTH + (BAR_HEIGHTS.length - 1) * BAR_GAP;
  const left = x + (w - chartWidth) / 2;
  const bottom = y + (h + Math.max(...BAR_HEIGHTS)) / 2;
  return [
    // Two fills: the neutral one is translucent, and the picture must not take the card's own surface.
    { kind: 'rect', x, y, w, h, fill: PAINT.pageSurface, corner: 'shape' },
    { kind: 'rect', x, y, w, h, fill: PAINT.shape, corner: 'shape' },
    ...BAR_HEIGHTS.map((height, index) => ({
      kind: 'rect',
      x: left + index * (BAR_WIDTH + BAR_GAP),
      y: bottom - height,
      w: BAR_WIDTH,
      h: height,
      fill: accent && index === BAR_HEIGHTS.length - 1 ? PAINT.accent : PAINT.pageSurface,
      corner: 'shape',
    })),
  ];
};
