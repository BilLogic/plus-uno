import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { renderPage, staleMessage } from './generate-plus-twins.mjs';
import { plusTwins } from './lib/plus-twins.mjs';

const C = 'design-system/src/components';

/** A repo whose Select draws its list through a shared file, with ui-sdk shipping three components. */
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'plus-twins-'));
  const write = (rel, text) => {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  };
  for (const name of ['select', 'listbox', 'menu', 'menubar', 'toast']) write(`node_modules/@ui-sdk/react/docs/components/${name}.md`, `# ${name}\n`);
  write('design-system/package.json', '{"name":"plus-ds"}');
  write(`${C}/index.js`, "export { Select } from './inputs/Select/Select';\nexport { Picker } from './inputs/Picker/Picker';\nexport { Menubar } from './buttons/Drop/Menubar';\nexport { Flag } from './messaging/Flag';\n");
  write(`${C}/inputs/Select/Select.jsx`, "import { Select as Sdk } from '@ui-sdk/react/select';\nimport { OptionList } from '../_internal/OptionList';\nexport const Select = () => null;\n");
  write(`${C}/inputs/Picker/Picker.jsx`, "import { rows } from './rows';\nexport const Picker = () => null;\n");
  write(`${C}/inputs/Picker/rows.js`, "import { Listbox } from '@ui-sdk/react/listbox';\nexport const rows = [];\n");
  write(`${C}/inputs/_internal/OptionList.jsx`, "import { ListboxItem } from '@ui-sdk/react/listbox';\nexport const OptionList = () => null;\n");
  write(`${C}/buttons/Drop/Menubar.jsx`, "import { Menubar as Sdk } from '@ui-sdk/react/menubar';\nexport const Menubar = () => null;\n");
  write(`${C}/messaging/Flag.jsx`, "import { createToaster } from '@ui-sdk/core/toast';\nimport { usePart } from '@ui-sdk/react/primitive';\nexport const Flag = () => null;\n");
  return { root, write };
}

test('a twin imports the ui-sdk component in its own files; one that reaches it through a shared file is inside', () => {
  assert.deepEqual(plusTwins(fixture().root), [
    { sdk: 'listbox', twins: ['Picker'], inside: ['Select'] },
    { sdk: 'menubar', twins: ['Menubar'], inside: [] },
    { sdk: 'select', twins: ['Select'], inside: [] },
    { sdk: 'toast', twins: ['Flag'], inside: [] },
  ]);
});

test('where only a shared file imports it, the components that reach it are its twins', () => {
  const { root, write } = fixture();
  write(`${C}/inputs/Picker/rows.js`, 'export const rows = [];\n');
  assert.deepEqual(plusTwins(root)[0], { sdk: 'listbox', twins: ['Select'], inside: [] });
});

test('a changed import changes the table, and nothing else on the page', () => {
  const { root, write } = fixture();
  const page = renderPage('Before.\n\n<!-- plus-twins:start -->\nold\n<!-- plus-twins:end -->\n\nAfter.\n', plusTwins(root));
  assert.match(page, /^Before\.\n\n<!-- plus-twins:start -->\n/);
  assert.match(page, /\| `listbox` \| `Picker` \| `Select` \|\n/);
  assert.match(page, /<!-- plus-twins:end -->\n\nAfter\.\n$/);

  write(`${C}/inputs/Picker/rows.js`, "import { Menu } from '@ui-sdk/react/menu';\nexport const rows = [];\n");
  assert.match(renderPage(page, plusTwins(root)), /\| `menu` \| `Picker` \| \|\n/);
});

test('a page without the markers is named', () => {
  assert.throws(() => renderPage('No table.\n', []), /plus-twins:start/);
});

test('a stale page is reported once, with the rows that differ and the command', () => {
  const { root, write } = fixture();
  const page = renderPage('<!-- plus-twins:start -->\n<!-- plus-twins:end -->\n', plusTwins(root));
  write(`${C}/inputs/Select/Select.jsx`, "import { Menu } from '@ui-sdk/react/menu';\nexport const Select = () => null;\n");
  const said = staleMessage(page, renderPage(page, plusTwins(root))).split('\n');
  assert.match(said[0], /ui-sdk\.md § Use ours instead is stale.*npm run regenerate/);
  assert.deepEqual(said.slice(1), [
    '  - | `listbox` | `Picker` | `Select` |',
    '  - | `select` | `Select` | |',
    '  + | `listbox` | `Picker` | |',
    '  + | `menu` | `Select` | |',
  ]);
});
