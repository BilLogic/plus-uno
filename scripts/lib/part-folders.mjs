/**
 * The part folders inside a component's folder: a PascalCase subfolder with its
 * own `index.js` and `<Part>.jsx` (Page header inside Page,
 * `components/containers/Page/PageHeader/`). A part is a component of its own:
 * the barrel exports it under its own name, the docs generator writes its agent
 * file in its folder, and its story sits on its parent's page. It is never a
 * second roster entry: a container is a folder directly under `containers/`.
 */
import fs from 'node:fs';
import path from 'node:path';

const isDir = (p) => fs.existsSync(p) && fs.statSync(p).isDirectory();
const hasFile = (p) => fs.existsSync(p) && fs.statSync(p).isFile();

/** The part folder names in `componentDir`, sorted. */
export function partFolders(componentDir) {
  if (!isDir(componentDir)) return [];
  return fs.readdirSync(componentDir)
    .filter((name) => /^[A-Z]/.test(name) && isDir(path.join(componentDir, name)))
    .filter((name) => hasFile(path.join(componentDir, name, 'index.js')) && hasFile(path.join(componentDir, name, `${name}.jsx`)))
    .sort((a, b) => a.localeCompare(b));
}
