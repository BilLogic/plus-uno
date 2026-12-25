/** The size text is drawn at to be measured, in px. */
const EM = 400;

const drawn = new Map();

/**
 * A text's ink as shares of its font size, read from its pixels drawn large: a browser's text measurements carry padding.
 * `middle` is its height above the baseline.
 *
 * `setAt` is the size, in px, the font is set at before it is enlarged. A text font can change a letter's shape with its
 * size, so pass the size on the page when the width of a letter matters. An icon has one shape and needs none.
 */
export const inkOf = (text, { fontWeight, fontFamily }, setAt = EM) => {
    const key = [text, fontWeight, fontFamily, setAt].join();
    if (!drawn.has(key)) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = EM * 2;
        const pen = canvas.getContext('2d', { willReadFrequently: true });
        pen.translate(EM / 2, EM * 1.5);
        pen.scale(EM / setAt, EM / setAt);
        pen.font = `${fontWeight} ${setAt}px ${fontFamily}`;
        pen.fillText(text, 0, 0);
        const { data } = pen.getImageData(0, 0, EM * 2, EM * 2);
        let [left, right, top, bottom] = [EM * 2, 0, EM * 2, 0];
        for (let y = 0; y < EM * 2; y += 1) {
            for (let x = 0; x < EM * 2; x += 1) {
                if (data[(y * EM * 2 + x) * 4 + 3] > 127) {
                    [left, right] = [Math.min(left, x), Math.max(right, x + 1)];
                    [top, bottom] = [Math.min(top, y), Math.max(bottom, y + 1)];
                }
            }
        }
        drawn.set(key, { width: (right - left) / EM, middle: (EM * 1.5 - (top + bottom) / 2) / EM });
    }
    return drawn.get(key);
};
