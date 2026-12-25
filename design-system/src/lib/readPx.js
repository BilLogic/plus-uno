/** A length token's value in px, read from the document, or `fallback`. */
export function readPx(name, fallback) {
    if (typeof window === 'undefined' || typeof document === 'undefined') return fallback;
    const styles = window.getComputedStyle(document.documentElement);
    let raw = styles.getPropertyValue(name).trim();
    const seen = new Set([name]);
    // Follow `var(--other)` aliases (such as `--stack-lg` → `--space-075` → `12px`) without touching the DOM.
    for (let depth = 0; depth < 8; depth += 1) {
        const ref = /^var\(\s*(--[\w-]+)(?:\s*,.*)?\)$/.exec(raw);
        if (!ref || seen.has(ref[1])) break;
        seen.add(ref[1]);
        raw = styles.getPropertyValue(ref[1]).trim();
    }
    const px = parseFloat(raw);
    return Number.isFinite(px) ? px : fallback;
}
