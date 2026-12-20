import { contrastRatio, convertColor, parseColor } from '@ui-sdk/react/color';

// These are the light-mode values of PLUS's accent tokens. A picked color is
// stored data, so it stays the same in dark mode; that is why the value is
// written out and a test holds it to the token.
export const COLOR_PRESETS = Object.freeze([
    { value: '#b64f46', label: 'Red', token: '--ds-background-accent-red-bolder' },
    { value: '#a06022', label: 'Orange', token: '--ds-background-accent-orange-bolder' },
    { value: '#8b6b11', label: 'Yellow', token: '--ds-background-accent-yellow-bolder' },
    { value: '#63762b', label: 'Lime', token: '--ds-background-accent-lime-bolder' },
    { value: '#327c56', label: 'Green', token: '--ds-background-accent-green-bolder' },
    { value: '#147d6a', label: 'Teal', token: '--ds-background-accent-teal-bolder' },
    { value: '#2272ba', label: 'Blue', token: '--ds-background-accent-blue-bolder' },
    { value: '#8a5caa', label: 'Purple', token: '--ds-background-accent-purple-bolder' },
    { value: '#a9527e', label: 'Magenta', token: '--ds-background-accent-magenta-bolder' },
    { value: '#73726e', label: 'Gray', token: '--ds-background-accent-gray-bolder' },
]);

// ui-sdk has these words inside but does not export them.
const HUE_NAMES = [
    [20, 'pink'],
    [45, 'red'],
    [70, 'orange'],
    [110, 'yellow'],
    [135, 'lime'],
    [170, 'green'],
    [215, 'teal'],
    [270, 'blue'],
    [320, 'purple'],
    [350, 'magenta'],
    [360, 'pink'],
];

/**
 * Returns spoken words for a color, matching a preset label first or describing
 * the color from its OKLCH coordinates for screen readers.
 */
export function colorName(value, presets = COLOR_PRESETS) {
    const normalized = String(value ?? '').toLowerCase();
    const preset = presets.find((item) => item.value.toLowerCase() === normalized);
    if (preset) return preset.label;

    const color = parseColor(value);
    if (!color) return String(value);

    const [l = 0, c = 0, h = 0] = convertColor(color, 'oklch').coords.map((n) => n ?? 0);
    const tone = l < 0.45 ? 'dark ' : l > 0.82 ? 'light ' : '';

    if (c < 0.02) {
        if (l < 0.15) return 'black';
        if (l > 0.97) return 'white';
        return `${tone}gray`;
    }

    const strength = c < 0.08 ? 'grayish ' : c > 0.2 ? 'vivid ' : '';
    const [, hue] = HUE_NAMES.find(([limit]) => h < limit) ?? [360, 'pink'];
    return `${tone}${strength}${hue}`;
}

/**
 * Returns true when text parses as a valid opaque color.
 */
export function isSolidColor(text) {
    if (typeof text !== 'string') return false;
    const color = parseColor(text);
    return color !== null && color.alpha === 1;
}

/**
 * Returns true when a white check mark over the color has contrast below 3.
 */
export function needsDarkCheck(value) {
    const color = parseColor(value);
    if (!color) return false;
    return contrastRatio(parseColor('#ffffff'), color) < 3;
}
