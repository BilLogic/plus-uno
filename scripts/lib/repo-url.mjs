/** Where this repo is on GitHub, for a copy of its guidance that leaves a file out. */
export const REPO_URL = 'https://github.com/BilLogic/plus-uno';

/** A repo path's page on GitHub, at `ref`. A path that ends in `/` is a folder. */
export function repoUrl(rel, { ref = 'main', folder = rel.endsWith('/') } = {}) {
  const [file, anchor] = rel.replace(/\/$/, '').split('#');
  return `${REPO_URL}/${folder ? 'tree' : 'blob'}/${ref}/${encodeURI(file)}${anchor ? `#${anchor}` : ''}`;
}
