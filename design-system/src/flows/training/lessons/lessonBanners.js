/**
 * Banner pictures for the lesson cards, one per lesson id, from
 * `assets/images/lessons/banners/<lesson-id>.webp`. A "-2" lesson (the 2.0
 * version) shows its original's banner. A lesson with no file returns
 * undefined, and its card keeps the skill band.
 */
const BANNERS = import.meta.glob('../../../assets/images/lessons/banners/*.webp', {
    eager: true,
    import: 'default',
});

const BY_ID = Object.fromEntries(
    Object.entries(BANNERS).map(([path, url]) => [path.split('/').pop().replace(/\.webp$/, ''), url]),
);

export const lessonBanner = (id) => BY_ID[id] ?? BY_ID[id.replace(/-2$/, '')];

export default lessonBanner;
