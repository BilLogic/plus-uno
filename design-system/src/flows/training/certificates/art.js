/**
 * Certificate frames and milestone badges, from `assets/images/certificates/`.
 * The art carries no words: names, titles and dates are drawn over it as text.
 */
const urlsByName = (files) => Object.fromEntries(
    Object.entries(files).map(([path, url]) => [path.split('/').pop().replace(/\.webp$/, ''), url]),
);

/** `frame-onboarding`, `frame-certified` and `frame-lead`, the last waiting for a finished lead state. */
export const CERTIFICATE_FRAMES = urlsByName(import.meta.glob('../../../assets/images/certificates/*.webp', {
    eager: true,
    import: 'default',
}));

export const BADGE_ART = urlsByName(import.meta.glob('../../../assets/images/certificates/badges/*.webp', {
    eager: true,
    import: 'default',
}));
