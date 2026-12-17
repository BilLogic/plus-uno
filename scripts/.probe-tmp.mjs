import { chromium } from 'playwright';
import { startStaticServer } from '/Users/billguo/Desktop/PLUS/plus-uno/.claude/worktrees/redline-fixes/scripts/redline-stories.mjs';
import { measure } from '/Users/billguo/Desktop/PLUS/plus-uno/.claude/worktrees/redline-fixes/scripts/lib/redline/measure.mjs';
import { MEASURE_PARTS } from '/Users/billguo/Desktop/PLUS/plus-uno/.claude/worktrees/redline-fixes/scripts/lib/redline/parts.mjs';
import { REAL_SCALE_CSS, settle } from '/Users/billguo/Desktop/PLUS/plus-uno/.claude/worktrees/redline-fixes/scripts/lib/redline/settle.mjs';
const [id, widths, filter] = [process.argv[2], (process.argv[3] ?? '1440,768').split(',').map(Number), process.argv[4] ?? 'data-redline'];
const { base, close } = await startStaticServer('dist/storybook');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: widths[0], height: 900 } });
await page.emulateMedia({ reducedMotion: 'reduce' });
await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
await page.waitForTimeout(1500);
await page.addStyleTag({ content: REAL_SCALE_CSS });
for (const w of widths) {
  await page.setViewportSize({ width: w, height: 900 });
  await page.evaluate(settle);
  const els = await page.evaluate(measure, MEASURE_PARTS);
  console.log('== width', w);
  for (const e of els) if (!e.textOnly && (e.hook?.includes(filter) || e.selector.includes(filter))) console.log(e.hook, JSON.stringify(e.box), e.selector.slice(-60));
}
await browser.close(); await close();
