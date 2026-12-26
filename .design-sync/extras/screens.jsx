// Full pages and screen parts, taken from the Screens stories so that a merged screen appears on the
// next build with no list to keep. `screens['Admin/Tutors/Detail'].Record` is that story, ready to mount.
import * as React from 'react';

const files = import.meta.glob('../../design-system/src/screens/**/*.stories.jsx', { eager: true });
// A story, not a test, a docs table (ALL_CAPS) or the story that draws the docs page.
const drawsDocsPage = (render) => {
  const has = (el) => !!el && (el.type?.isDocsPage || React.Children.toArray(el.props?.children).some(has));
  try { return typeof render === 'function' && !render.length && has(render()); } catch { return false; }
};
const isStory = (name, s) =>
  name !== 'default' && !/^Test|^[A-Z0-9_]+$/.test(name) && s && (typeof s === 'function' || typeof s === 'object') &&
  !drawsDocsPage(typeof s === 'function' ? s : s.render);

function toComponent(meta, story, label) {
  const own = typeof story === 'function' ? story : story.render;
  const render = own || meta.render;
  function ScreenStory(overrides) {
    const args = { ...meta.args, ...story.args, ...overrides };
    if (render) return React.createElement(Rendered, { render, args });
    return React.createElement(story.component || meta.component, args);
  }
  ScreenStory.displayName = label;
  return ScreenStory;
}
function Rendered({ render, args }) { return render(args, { args, globals: {}, parameters: {}, viewMode: 'story' }); }

export const screens = {};
for (const mod of Object.values(files)) {
  const meta = mod.default;
  const title = meta?.title?.replace(/^Screens\//, '');
  if (!title) continue;
  for (const [name, story] of Object.entries(mod)) {
    if (!isStory(name, story) || /PageStory$/.test(name) || [meta.excludeStories].flat().includes(name) ||
      (story.tags || []).includes('test-only')) continue;
    (screens[title] ||= {})[name] = toComponent(meta, story, `${title} ${name}`);
  }
}

/** `renderScreen('Home/Overview', 'Tutor')` with optional prop overrides. */
export function renderScreen(title, state, overrides) {
  const found = screens[title];
  if (!found) throw new Error(`No screen "${title}". Titles: ${Object.keys(screens).join(', ')}`);
  const Story = found[state || Object.keys(found)[0]];
  if (!Story) throw new Error(`No state "${state}" on "${title}". States: ${Object.keys(found).join(', ')}`);
  return React.createElement(Story, overrides);
}

// Brand art and pictures, as data URIs keyed by path under assets/images, without the extension.
const images = import.meta.glob('../../design-system/src/assets/images/**/*.{svg,webp,png,jpg}', { eager: true, import: 'default' });
export const art = Object.fromEntries(
  Object.entries(images).map(([path, uri]) => [path.split('/assets/images/')[1].replace(/\.\w+$/, ''), uri]),
);
