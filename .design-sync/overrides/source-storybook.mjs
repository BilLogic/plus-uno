// forked from design-sync lib/source-storybook.mjs - renames story titles for component naming only.
// The reference Storybook keeps its own titles (its iframe finds stories by them), so the converter is
// handed a renamed copy of index.json and everything else is the bundled module.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as base from '../../.ds-sync/lib/source-storybook.mjs';

export * from '../../.ds-sync/lib/source-storybook.mjs';

// `AI UI/Components/Icon` would otherwise be read as Icon.
const RETITLE = {
  'AI UI/Components/Icon': 'AI UI/Components/AiIcon',
  'AI UI/AI suggests, you decide/Suggestion card': 'AI UI/AI suggests, you decide/Suggestion card/Suggestion',
};

// The converter groups a component by the segment before its name.
function retitle(title, isExport) {
  let parts = (RETITLE[title] ?? title).split('/');
  if (parts[0] === 'AI UI') parts = ['AI UI', parts.at(-1)];
  else if (parts[0] === 'Components' && parts.length > 3 && isExport(parts.at(-1))) parts = [...parts.slice(0, 2), parts.at(-1)];
  return parts.join('/');
}

export async function resolveStorybook(ctx) {
  const real = resolve(ctx.SB_STATIC);
  const renamed = resolve('.design-sync/.cache/sb-titles');
  const index = JSON.parse(readFileSync(join(real, 'index.json'), 'utf8'));
  const lower = new Set([...ctx.exportedSet].map((n) => n.toLowerCase()));
  for (const e of Object.values(index.entries)) {
    e.title = retitle(e.title, (seg) => lower.has(seg.replace(/[\s-]/g, '').toLowerCase()));
  }
  mkdirSync(renamed, { recursive: true });
  writeFileSync(join(renamed, 'index.json'), JSON.stringify(index));
  const result = await base.resolveStorybook({ ...ctx, SB_STATIC: renamed });
  return { ...result, sbStatic: real };
}
