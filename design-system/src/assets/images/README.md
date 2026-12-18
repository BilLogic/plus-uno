# Image Assets Directory

This directory contains all static image assets for the PLUS Design System, organized by category.

## Directory Structure

- `icons/` - Custom icon images (if not using Font Awesome)
- `kit/` - Static light/dark SVGs exported from `design-system/src/storybook-docs/illustrations/` via `scripts/export-kit-art.mjs`
- `illustrations/` - Body masks of the 12 legacy illustration characters, used by the `Illustration` component
- `illustrations/scenes/` - The PLUS scene illustrations (Direction 2), flat-color SVGs traced from the approved drawings by `scripts/illustrations/trace-scene.py`. The paper outside each drawing is transparent and its soft blob takes `--ds-surface-sunken`; every other color belongs to the drawing. Trace a changed drawing again; never edit the paths by hand. New drawings ship as raster webp, like the banners below; tracing is optional. Raster scenes (`first-sign-in`, `module-complete`, `certified`) are transparent webp, 800 × 800, with no blob; `Illustration` shows them as an image
- `lessons/` - Training lesson illustrations for lesson card thumbnails (decorative, used with `alt=""`)
- `lessons/banners/` - One 16:9 banner per Training lesson, named by the lesson `id` in `flows/training/lessons/fixtures.js`, as webp about 1200px wide. `lessonBanners.js` beside the fixtures picks them up by file name; a "-2" lesson reuses its original's banner, and a lesson with no file keeps its skill band
- `onboarding/banners/` - One 16:9 cover per onboarding module, named by the module id (`welcome-to-plus`, `your-role-at-plus`, `tutoring-session-overview`, `tutoring-session-responsibilities`), as webp 1600 × 900. Shown as the steps table row thumbnail and at the top of the module page

**Note**: Logo images are handled by the Logo component (`design-system/src/assets/Logo/`), which uses inline SVG. For logo usage, use `<Logo />` from `@/assets/Logo` instead of static image files.

## Image Format Guidelines

- **SVG**: Use for logos, icons, and simple graphics (scalable, small file size)
- **PNG**: Use for complex images, photos, or images requiring transparency
- **JPG**: Use for photos without transparency needs

## Usage

All images should be referenced using relative paths from the component or template location:

```javascript
// From prototypes/<slug>/src/
const lessonImage = "../../../design-system/src/assets/images/lessons/training-praise.svg";
```

## Adding New Images

1. Place images in the appropriate category directory
2. Use descriptive, kebab-case filenames (e.g., `training-praise.svg`)
3. Update this README if adding a new category
4. Document any special usage requirements

