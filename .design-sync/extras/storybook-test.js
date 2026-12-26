// The real `storybook/test`, because screen states run their story's `play` on the design system page.
// `screen` is rebuilt on each use: the package's own is fixed when the bundle loads, which the page does
// before there is a body. The path is spelled out so the build's `storybook/test` alias does not loop.
import * as real from '../../node_modules/storybook/dist/test/index.js';

export * from '../../node_modules/storybook/dist/test/index.js';
export const screen = new Proxy({}, { get: (_, query) => real.within(document.body)[query] });
