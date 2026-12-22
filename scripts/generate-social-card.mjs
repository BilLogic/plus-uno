#!/usr/bin/env node
/**
 * The social preview card: the image a link to the Netlify site shows in Slack,
 * LinkedIn, iMessage and the like (og:image, in .storybook/manager-head.html).
 *
 * The card is drawn at 600 × 315 CSS pixels from the design system itself: the
 * real Logo component (rendered through Vite, so it stays the shipped drawing)
 * and the color and type tokens, compiled from their SCSS. It is captured at
 * device scale 2, so the PNG is 1200 × 630, the size the platforms expect.
 *
 * Needs Playwright's Chromium (`npx playwright install chromium`). Run after a
 * change to the logo, its tokens or the copy below:
 *   npm run generate:social-card
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'design-system/src/assets/social-card.png');

const COPY = {
    title: 'PLUS design system',
    lede: 'Components, containers, patterns and tokens for the PLUS tutoring platform, documented in Storybook.',
    url: 'plus-uno.netlify.app',
};

// Tokens: the palette, the semantic colors and the type ramp, compiled as the app compiles them.
const tokenCss = sass.compileString(
    ['color/palette', 'color/semantic', 'scales', 'type'].map((p) => `@use "${p}";`).join('\n'),
    { loadPaths: [path.join(root, 'design-system/src/tokens')] },
).css;
const logoCss = sass.compile(path.join(root, 'design-system/src/assets/Logo/Logo.scss')).css;

// The Logo component, server-rendered.
const vite = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });


const { default: Logo } = await vite.ssrLoadModule('/design-system/src/assets/Logo/Logo.jsx');
const { GLOWS } = await vite.ssrLoadModule('/design-system/src/assets/Logo/logoArt.js');
const logo = renderToStaticMarkup(React.createElement(Logo, { size: 32, wordmark: true }));
await vite.close();

// The field: the logo's own five glows, enlarged behind the right half of the card.
const field = `
<svg class="field" viewBox="-60 -60 216 216" aria-hidden="true">
  <defs><filter id="soft" x="-100" y="-100" width="400" height="400" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="16" /></filter></defs>
  <g filter="url(#soft)">${GLOWS.map((g, i) => `<path class="glow glow--${i}" d="${g.d}" />`).join('')}</g>
</svg>`;

const html = `<!doctype html><html data-color-mode="light"><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wght,ROND@6..144,400..700,100&display=swap" rel="stylesheet">
<style>${tokenCss}${logoCss}
  html, body { margin: 0; }
  .card {
    position: relative; overflow: hidden; box-sizing: border-box;
    width: 600px; height: 315px;
    padding: var(--space-200);
    background: var(--ds-surface);
    color: var(--ds-text);
    font-family: var(--type-family-brand-body);
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .field { position: absolute; right: -96px; top: -64px; width: 440px; height: 440px; }
  .glow--0 { fill: var(--ds-logo-glow-light-0); }
  .glow--1 { fill: var(--ds-logo-glow-light-1); }
  .glow--2 { fill: var(--ds-logo-glow-light-2); }
  .glow--3 { fill: var(--ds-logo-glow-light-3); }
  .glow--4 { fill: var(--ds-logo-glow-light-4); }
  .copy { position: relative; max-width: 360px; }
  h1 { margin: 0 0 var(--space-050); font: var(--heading-xxl); font-family: var(--type-family-brand-heading); letter-spacing: -0.02em; }
  p { margin: 0; font: var(--body-default); color: var(--ds-text-subtle); }
  .url { position: relative; font: var(--body-sm); color: var(--ds-text-subtle); }
  .head { position: relative; }
</style></head><body>
<div class="card">
  ${field}
  <div class="head">${logo}</div>
  <div class="copy"><h1>${COPY.title}</h1><p>${COPY.lede}</p></div>
  <div class="url">${COPY.url}</div>
</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 600, height: 315 }, deviceScaleFactor: 2 });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.locator('.card').screenshot({ path: out });
await browser.close();
console.log(`Wrote ${path.relative(root, out)}`);
