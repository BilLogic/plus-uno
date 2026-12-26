# Image Assets Directory

This directory contains all static image assets for the PLUS Design System, organized by category.

## Directory Structure

- `icons/` - Custom icon images (if not using Font Awesome)
- `kit/` - Static light/dark SVGs exported from `design-system/src/storybook-docs/illustrations/` via `scripts/export-kit-art.mjs`
- `illustrations/scenes/` - The PLUS scene illustrations (Direction 2), as flat-color SVGs traced from the approved drawings by `scripts/illustrations/trace-scene.py`, or as raster webp. A traced scene's paper is transparent and its soft blob takes `--ds-surface-sunken`; every other color belongs to the drawing. Trace a changed drawing again; never edit the paths by hand. New drawings ship as raster webp, like the banners below; tracing is optional. Raster scenes (`first-sign-in`, `module-complete`, `certified`, `no-access`, `no-matches`, `what-a-goal-is`, `demo-supervisor`, `demo-tutor`) are transparent webp with no blob; `Illustration` shows them as an image. The empty and error scenes (`all-caught-up`, `couldnt-load`, `no-students-yet`, `no-students-yet-object`) are transparent webp too, 800 × 706, and the component draws their blob behind them
- `certificates/` - Certificate frames (`frame-onboarding`, `frame-certified`, `frame-lead`, 1536 × 1024 webp) and, under `badges/`, the milestone badges (320px transparent webp). The art carries no words: the app draws names, titles and dates over it as text (`flows/training/certificates/`)
- `lessons/banners/` - One 16:9 banner per Training lesson, named by the lesson `id` in `flows/training/lessons/fixtures.js`, as webp about 1200px wide. `lessonBanners.js` beside the fixtures picks them up by file name; a "-2" lesson reuses its original's banner, and a lesson with no file keeps a plain skill band. The onboarding steps table shows the same banner as the lesson row thumbnail. Each banner's background matches its competency area (Social-emotional peach, Relationship pink, Mastering content teal, Advocacy mint, Technology tools tan); the Illustrations page shows the set grouped by area, then skill group. Rasters are final: never vectorize them
- `onboarding/banners/` - One 16:9 cover per onboarding module, named by the module id (`welcome-to-plus`, `your-role-at-plus`, `tutoring-session-overview`, `tutoring-session-responsibilities`), as webp 1600 × 900. Shown as the steps table row thumbnail and at the top of the module page

**Note**: Logo images are handled by the Logo component (`design-system/src/assets/Logo/`), which uses inline SVG. For logo usage, use `<Logo />` from `@/assets/Logo` instead of static image files.

## Image Format Guidelines

- **SVG**: Use for logos, icons, and simple graphics (scalable, small file size)
- **PNG**: Use for complex images, photos, or images requiring transparency
- **JPG**: Use for photos without transparency needs

## Usage

All images should be referenced using relative paths from the component or container location:

```javascript
// From prototypes/<slug>/src/
const sceneImage = "../../../design-system/src/assets/images/illustrations/scenes/no-matches.webp";
```

## Adding New Images

1. Place images in the appropriate category directory
2. Use descriptive, kebab-case filenames (e.g., `no-matches.webp`)
3. Update this README if adding a new category
4. Document any special usage requirements

