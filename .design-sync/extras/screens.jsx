// Full pages and screen parts, taken from the Screens stories so that a merged screen appears on the
// next build with no list to keep. `screens['Admin/Tutors/Detail'].Record` is that story, ready to mount.
import * as React from 'react';
import { userEvent, within } from 'storybook/test';

const files = import.meta.glob('../../design-system/src/screens/**/*.stories.jsx', { eager: true });
// A story, not a test, a docs table (ALL_CAPS) or the story that draws the docs page.
const drawsDocsPage = (render) => {
  const has = (el) => !!el && (el.type?.isDocsPage || React.Children.toArray(el.props?.children).some(has));
  try { return typeof render === 'function' && !render.length && has(render()); } catch { return false; }
};
const isStory = (name, s) =>
  name !== 'default' && !/^Test|^[A-Z0-9_]+$/.test(name) && s && (typeof s === 'function' || typeof s === 'object') &&
  !/^Test\b/.test(s.name || '') &&
  !drawsDocsPage(typeof s === 'function' ? s : s.render);

// A state that opens a menu, types or switches tabs does it in its story's `play`, so that runs once the
// story is on screen, after any `beforeEach` it needs. One at a time: the scripts move focus, and two at
// once take it from each other. The wrapper's `data-plus-steps` ends as `done` or `stopped`.
let queue = Promise.resolve();
function Played({ play, before, args, children }) {
  const box = React.useRef(null);
  const started = React.useRef(false);
  const [cleanups] = React.useState(() => before.map((run) => run({ args, globals: {}, parameters: {} })));
  React.useEffect(() => () => cleanups.forEach((done) => typeof done === 'function' && done()), []);
  React.useEffect(() => {
    if (!play || started.current) return;
    started.current = true;
    const canvasElement = box.current;
    const context = { canvasElement, canvas: within(canvasElement), args, userEvent, globals: {}, parameters: {}, viewMode: 'story', step: (_, run) => run(context) };
    const late = () => new Promise((_, reject) => { setTimeout(() => reject(new Error('timed out')), 20000); });
    queue = queue
      .then(() => canvasElement.isConnected && Promise.race([Promise.resolve().then(() => play(context)), late()]))
      .then(() => { canvasElement.dataset.plusSteps = 'done'; }, (error) => {
        canvasElement.dataset.plusSteps = 'stopped';
        console.warn('screen steps stopped', args, error?.message);
      });
  }, []);
  return <div ref={box} style={{ display: 'contents' }}>{children}</div>;
}

function toComponent(meta, story, label) {
  const own = typeof story === 'function' ? story : story.render;
  const render = own || meta.render;
  const play = story.play || meta.play;
  const before = [meta.beforeEach, story.beforeEach].flat().filter(Boolean);
  function ScreenStory(overrides) {
    const args = { ...meta.args, ...story.args, ...overrides };
    const node = render
      ? React.createElement(Rendered, { render, args })
      : React.createElement(story.component || meta.component, args);
    if (!play && !before.length) return node;
    return <Played play={play} before={before} args={args}>{node}</Played>;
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
