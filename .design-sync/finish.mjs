// Run on the converter's output folder before it is uploaded (or on the downloaded files, to republish):
//   node .design-sync/finish.mjs <folder that holds components/bundle.js>
// The converter writes the bundle out unminified, which takes it past the page's 6 MB limit.
import { cpSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const esbuild = createRequire(resolve(root, '.ds-sync/package.json'))('esbuild');
if (!process.argv[2]) throw new Error('usage: node .design-sync/finish.mjs <output folder>');
const file = resolve(process.argv[2], 'components/bundle.js');
const src = readFileSync(file, 'utf8');
const header = src.match(/^\/\* @ds-bundle:[\s\S]*?\*\/\n/)?.[0] ?? '';
const { code } = await esbuild.transform(src.slice(header.length), { minify: true, legalComments: 'none' });
const notices = readFileSync(resolve(root, 'design-system/dist/design-sync/THIRD-PARTY-NOTICES.js'), 'utf8');
writeFileSync(file, header + notices + code.replace(/^\/\*!\nThird-party code in this file[\s\S]*?\*\/\n/, ''));
const size = statSync(file).size;
console.log(`components/bundle.js ${(statSync(file).size / 1e6).toFixed(2)} MB`);
openPopupCards(process.argv[2]);
addCards(process.argv[2]);
if (size > 6e6) console.warn('Still over 6 MB. Publish it anyway and report the size: the art (.design-sync/build-lib.mjs, shrinkImages) is the first thing to cut.');

// A popup's card shows one story, and the converter's previews never run `play`, so its menu stays shut.
// Give those cards the real `storybook/test` and run the story's `play`, or press the trigger where no
// story leaves its popup open. Running this twice changes nothing.
function openPopupCards(folder) {
  const play = ['Popup', 'DropdownMenu', 'CommandMenu', 'Tooltip', 'ColorPicker'];
  const press = { Select: '[role=combobox]', PopupSelect: 'button', FilterMenu: 'button' };
  for (const name of [...play, ...Object.keys(press)]) {
    const path = resolve(folder, `components/${name}/preview.html`);
    let html;
    try { html = readFileSync(path, 'utf8'); } catch { console.warn(`${name}: no preview here, card left as it is`); continue; }
    if (html.includes('plusOpen')) continue;
    let missed = false;
    const swap = (find, put) => {
      const next = html.replace(find, put);
      missed ||= next === html;
      html = next;
    };
    const mount = 'render(h(window.__dsPreview[key]))';
    if (press[name]) {
      swap(mount, `${mount};setTimeout(function plusOpen(){var t=document.getElementById(id).querySelector('${press[name]}');if(t)window.PlusDS.storyTest.userEvent.click(t)},300)`);
    } else {
      swap(/\.split\(" "\)\.forEach\(function\s*\((\w+)\)\s*\{\s*(\w+)\[\1\] = inert;/g,
        (all, k, m) => all.replace(`${m}[${k}] = inert;`, `${m}[${k}] = (window.PlusDS.storyTest || {})[${k}] || inert;`));
      swap('if (!render) return () => null;', (line) => `${line}\n    const plusOpen = (story) => { if (st && st.play) { story.play = st.play; story.args = args; } return story; };`);
      swap('return decorators.reduce((inner, dec) => () => {', 'return plusOpen(decorators.reduce((inner, dec) => () => {');
      swap(/(return out === void 0 \? inner\(\) : out;\s*\}, render)\);/, '$1.bind(null)));');
      swap(mount, `${mount};setTimeout(function(){var s=window.__dsPreview[key],el=document.getElementById(id),t=window.PlusDS.storyTest;if(s&&s.play&&t)s.play({canvasElement:el,canvas:t.within(el),args:s.args,userEvent:t.userEvent,step:function(_,f){return f({canvasElement:el})},globals:{},parameters:{},viewMode:'story'})},300)`);
    }
    if (missed) console.warn(`${name}: the preview's shape changed, card left closed`);
    else writeFileSync(path, html);
  }
}

// Cards for screen parts the converter cannot make one for, since they have no story under components/.
// The badge guidance is read from the code, so the page says what BADGES.md says.
function addCards(folder) {
  cpSync(resolve(root, '.design-sync/extras/cards'), resolve(folder, 'components'), { recursive: true });
  const rules = readFileSync(resolve(root, 'design-system/src/flows/training/certificates/BADGES.md'), 'utf8');
  writeFileSync(resolve(folder, 'components/Badges/README.md'), rules
    .replace(/^# Badges\n+/, 'The eleven milestone badges: six moments, each with a nickname over its plain meaning, and five skill areas on their competency tint.\n\n')
    .concat('\nIn code: `window.PlusDS.BadgeArt` (`id`, `size`, `isLocked`) draws one, `MilestoneShelf` a named row, and `tutoringMilestones(history)` gives the names.\n'));
}
