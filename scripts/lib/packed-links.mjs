/**
 * Links in the guidance `@plus-uno/cli` carries, made to work without this repo.
 * The pages are written for a reader in the checkout, so each is rewritten as it is
 * packed (`scripts/build-cli-package.mjs`), and the lookup does the same for text it
 * composes as it answers. For each link or path the package lacks:
 *
 *   - a docs page that ships as an agent copy opens that copy;
 *   - a Storybook page opens in the published Storybook;
 *   - anything else in the repo opens on GitHub, at the release the package was built from.
 *
 * `scripts/cli-package-links.test.mjs` packs the package and follows every one.
 */
import fs from 'node:fs';
import path from 'node:path';

import { PACKAGE_NAME } from '../../packages/cli/src/constants.mjs';
import { SITE_URL } from './llms-txt.mjs';
import { BAKED, SDK_SKILL } from './ui-sdk-skill.mjs';

const REPO_URL = 'https://github.com/BilLogic/plus-uno';
const { posix } = path;

/** Names a reader's own project has too: a page that says them is not sending anyone to this repo. */
const READERS_OWN = new Set(['package.json', 'tsconfig.json', 'README.md']);
/** Where a generated agent copy of an `.mdx` docs page sits, beyond the page's own folder. */
const COPIES = ['foundations', 'patterns', 'containers', 'ai'].map((shelf) => `design-system/agent-views/${shelf}`);

/** The repo's commands the package has an answer for. A flag after `--` belongs to the repo's own check. */
const OURS = [
  [/\bnpm run ds(?: --)?(?= |$)/g, `npx ${PACKAGE_NAME}`],
  [/\bnpm run check:ds-usage -- (?!--)/g, `npx ${PACKAGE_NAME} check `],
  [/\bnpm run check:ds-usage(?! --)/g, `npx ${PACKAGE_NAME} check`],
];
/** ui-sdk's skill, at the link this repo keeps to it, and where the package carries it. */
const SKILL_LINK = '.claude/skills/ui-sdk/package';
const PACKED_SKILL = `${BAKED}/${SDK_SKILL}`;

const REPO_ONLY = /^\s*(?:npm (?:run|ci|diff)\b|node (?:--test )?scripts\/|bash (?:skills|scripts)\/|cd design-system\b|\.cursor\/)/m;
export const CLONE_NOTE = `> Written for a clone of ${REPO_URL}, where its \`npm\`, \`node\`, \`cd\` and \`bash\` commands run and its .cursor files are. In your own project, use \`npx ${PACKAGE_NAME}\`.`;

const isFolder = (root, rel) => fs.statSync(path.join(root, rel), { throwIfNoEntry: false })?.isDirectory() ?? null;

/** The git ref the package's links open: the tag being released, else `main`. */
export const releaseRef = () => process.env.RELEASE_TAG || 'main';

/** A repo path's page on GitHub. */
export function repoUrl(rel, { ref = 'main', folder = rel.endsWith('/') } = {}) {
  const [file, anchor] = rel.replace(/\/$/, '').split('#');
  return `${REPO_URL}/${folder ? 'tree' : 'blob'}/${ref}/${encodeURI(file)}${anchor ? `#${anchor}` : ''}`;
}

/**
 * `text` with every link, path and command a package reader can follow.
 * @param {string} text
 * @param {{from: string, root?: string, ships: (rel: string) => boolean, ref?: string}} options
 *   `from`: the page's repo-relative path. `root`: the repo it is packed from.
 *   `ships`: whether the package carries a file or folder.
 */
export function packedText(text, { from, root, ships, ref = 'main' }) {
  const here = posix.dirname(from);
  const github = (rel, anchor = '') => {
    const folder = isFolder(root, rel);
    return folder === null || rel.startsWith('node_modules/') ? null : `${repoUrl(rel, { ref, folder })}${anchor}`;
  };
  const copyOf = (rel) => {
    if (!rel.endsWith('.mdx')) return null;
    const name = posix.basename(rel, '.mdx');
    return [`${posix.dirname(rel)}/index.md`, `${posix.dirname(rel)}/${name}.md`, ...COPIES.map((dir) => `${dir}/${name}.md`)].find((copy) => copy !== from && ships(copy)) ?? null;
  };

  const link = (target) => {
    if (target.startsWith('?path=')) return `${SITE_URL}${target}`;
    // Storybook gives a foundation's section its own id; the copy has the heading.
    if (target.startsWith('#foundation-')) return target.replace('foundation-', '');
    if (/^(?:[a-z][a-z+.-]*:|#)/i.test(target)) return target;
    const [file, anchor] = target.split('#');
    const rel = posix.join(here, decodeURI(file)).replace(/\/$/, '');
    if (rel.startsWith('..') || ships(rel)) return target;
    const copy = copyOf(rel);
    if (copy) return posix.relative(here, copy);
    return github(rel, anchor ? `#${anchor}` : '') ?? target;
  };
  const span = (code) => {
    if (code.startsWith(`${SKILL_LINK}/`)) return `\`${code.replace(SKILL_LINK, PACKED_SKILL)}\``;
    const [file, anchor] = code.split('#');
    const rel = file.replace(/\/$/, '');
    if (!/[/.]/.test(rel) || /[\s<*]/.test(rel) || READERS_OWN.has(rel) || rel.startsWith('.') && !/^\.\w/.test(rel)) return `\`${code}\``;
    if (ships(rel) || ships(posix.join(here, rel))) return `\`${code}\``;
    // A story is named `file.stories.jsx#Export`, which is no heading to land on.
    const url = github(rel, anchor && rel.endsWith('.md') ? `#${anchor}` : '');
    return url ? `[\`${code}\`](${url})` : `\`${code}\``;
  };
  const ours = (s) => OURS.reduce((out, [from_, to]) => out.replace(from_, to), s);

  let forAClone = false;
  const code = (s) => {
    const out = ours(s);
    forAClone ||= REPO_ONLY.test(out);
    return out;
  };
  // In order: a comment, a fenced block, a link with its label, a code span.
  const PIECES = /<!--[\s\S]*?-->|^(```|~~~)[^\n]*\n[\s\S]*?^\1|(\[(?:`[^`\n]*`|[^[\]`\n]|\[[^\]\n]*\])*\]\()([^)\s]+)(?=[)\s])|`([^`\n]+)`/gm;
  const out = text.replace(PIECES, (whole, fence, label, target, inline) => {
    if (fence) return whole.replace(/\n([\s\S]*)$/, (_, body) => `\n${code(body)}`);
    if (label) return `${label}${link(target)}`;
    if (inline) return span(code(inline));
    return whole;
  });
  if (!forAClone) return out;
  // Under the frontmatter and the page's title, where a brief answer keeps it too.
  return out.replace(/^(?:---\n[\s\S]*?\n---\n+)?(?:<!--[\s\S]*?-->\n+)*(?:#+ [^\n]*\n+)?/, (head) => `${head}${CLONE_NOTE}\n\n`);
}
