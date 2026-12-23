/* Every chart's Overview story by keyboard: Tab goes in and comes out, arrows move between named points. */
import fs from 'node:fs';
import path from 'node:path';
import { open, STORYBOOK } from '../lib.mjs';
const all = Object.values(JSON.parse(fs.readFileSync(path.join(STORYBOOK, 'index.json'))).entries).filter((e) => e.type === 'story' && /\/dataviz\/[a-z-]+\//.test(e.importPath) && e.id.endsWith('--overview'));
const kit = await open(); const out = [];
await Promise.all(Array.from({ length: 4 }, async () => { for (let e = all.shift(); e; e = all.shift()) { const p = await kit.story(e.id); try {
  await p.waitForTimeout(1200);
  const at = () => p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const inChart = Boolean(a.closest('.highcharts-container')); const o = getComputedStyle(a); const border = document.querySelector('.highcharts-focus-border'); return { inChart, name: a.getAttribute('aria-label') ?? a.textContent?.slice(0, 50), ring: Boolean(border) || o.outlineStyle !== 'none' }; });
  await p.keyboard.press('Tab'); const first = await at(); const seen = new Set(); let unnamed = 0, noRing = 0;
  if (first?.inChart) for (let i = 0; i < 12; i++) { const a = await at(); if (!a) { seen.add('LOST'); break; } seen.add(a.name); if (!a.name) unnamed++; if (!a.ring) noRing++; await p.keyboard.press('ArrowRight'); await p.waitForTimeout(30); }
  let tabs = 1; for (; tabs < 60; tabs++) { await p.keyboard.press('Tab'); if (!(await at())?.inChart) break; }
  const charts = await p.locator('.highcharts-container').count();
  out.push([e.id.replace(/^data-visualizations-|--overview$/g, ''), `charts ${charts}`, `first ${first?.inChart ? first.name?.slice(0, 40) : 'NOT IN CHART'}`, `points ${seen.size}`, `unnamed ${unnamed}`, `noRing ${noRing}`, `tabs out ${tabs}`, [...new Set(p.noise)].join().slice(0, 100)].join(' | '));
} catch (x) { out.push(`${e.id} THREW ${x.message.slice(0, 100)}`); } await p.context().close(); } }));
await kit.close(); console.log(out.sort().join('\n'));
