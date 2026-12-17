/**
 * Cover pictures for the onboarding modules, one per module id, from
 * `assets/images/onboarding/banners/<module-id>.webp`. A module with no file
 * returns undefined, and its row shows no thumbnail.
 */
const COVERS = import.meta.glob('../../../assets/images/onboarding/banners/*.webp', {
    eager: true,
    import: 'default',
});

const BY_ID = Object.fromEntries(
    Object.entries(COVERS).map(([path, url]) => [path.split('/').pop().replace(/\.webp$/, ''), url]),
);

export const moduleCover = (id) => BY_ID[id];

export default moduleCover;
