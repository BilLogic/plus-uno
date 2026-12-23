/**
 * The Font Awesome Free font as a page has it: its faces, and how wide it draws
 * each glyph. `generate:icon-widths` reads the wide icons with it and the Icon
 * story checks them with it, so the list and its test cannot read the font two ways.
 */

/** The height of Font Awesome's grid, and so the width of a glyph that fits its square. */
export const GRID = 512;

/** Each Free style's face at a CSS size, as `document.fonts` and a canvas take it. */
export const iconFaces = (size) => ({
    solid: `900 ${size} "Font Awesome 7 Free"`,
    regular: `400 ${size} "Font Awesome 7 Free"`,
    brands: `400 ${size} "Font Awesome 7 Brands"`,
});

/**
 * Every glyph the page's Font Awesome stylesheet names, as `{ names, widths }`:
 * all its names, and its width in each style `drawn` lists one of them in. A style
 * that lacks a glyph would answer with a stand-in from some other font, so it is
 * never asked, and a glyph no style lists comes back with no widths.
 *
 * A generator runs this inside a page, where nothing outside it exists: it
 * uses only what it is given.
 */
export async function measureGlyphs({ drawn, faces }) {
    for (const face of Object.values(faces)) {
        if (!(await document.fonts.load(face)).length) throw new Error(`${face} did not load.`);
    }
    const pen = document.createElement('canvas').getContext('2d');
    const probe = document.body.appendChild(document.createElement('i'));
    const glyphs = [];
    for (const sheet of [...document.styleSheets].filter(({ href }) => href?.includes('fontawesome-free'))) {
        for (const rule of sheet.cssRules) {
            if (!rule.selectorText || !/--fa:/.test(rule.cssText)) continue;
            const names = [...rule.selectorText.matchAll(/\.fa-([a-z0-9-]+)/g)].map((m) => m[1]);
            probe.className = `fa-solid fa-${names[0]}`;
            const glyph = JSON.parse(getComputedStyle(probe, '::before').content.match(/"(?:[^"\\]|\\.)*"/)[0]);
            const styles = Object.keys(faces).filter((style) => names.some((name) => drawn[style].includes(name)));
            glyphs.push({
                names,
                widths: Object.fromEntries(styles.map((style) => {
                    pen.font = faces[style];
                    return [style, pen.measureText(glyph).width];
                })),
            });
        }
    }
    probe.remove();
    return glyphs;
}
