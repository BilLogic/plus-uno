/**
 * Fixed colors a design-system stylesheet keeps on purpose, each with its
 * reason. `ds/no-raw-literal` lets a color through only when its file and
 * property match an entry here and its value contains the entry's `value`.
 *
 * An entry nothing matches fails the same rule when its file is checked, and
 * on the whole scope an entry whose file is gone fails too: the list can't
 * outlive what it excuses. Add an entry only when no token could hold the
 * color, and say why in `why`.
 *
 * @type {{file: string, property: string, value: string, why: string}[]}
 */
export const KEPT_COLORS = [
  {
    file: 'design-system/src/components/forms-and-inputs/ColorPicker/ColorPicker.scss',
    property: 'background',
    value: 'linear-gradient(to top, black, transparent)',
    why: 'The picking area draws the color space itself (white to the hue, black from below), so it never changes with a theme or mode.',
  },
  {
    file: 'design-system/src/components/forms-and-inputs/ColorPicker/ColorPicker.scss',
    property: 'background',
    value: 'linear-gradient(to right, red, yellow, lime, cyan, blue, magenta, red)',
    why: 'The hue strip draws every hue in order, the color space itself, so it never changes with a theme or mode.',
  },
];

/** The entry that keeps a color at this file and declaration, or undefined. */
export const keptColor = (file, property, value, kept = KEPT_COLORS) => {
  const flat = value.replace(/\s+/g, ' ');
  return kept.find((entry) => entry.file === file && entry.property === property && flat.includes(entry.value));
};
