/*
 * Storybook styles every bare div, span, p, ul and table on a docs page, so a
 * component drawn outside a story canvas took Storybook's look: bordered and
 * striped tables, 16px badge text, lost margins. Storybook only skips what is
 * inside `.sb-unstyled`, so this widens its own rule to skip PLUS components
 * too. The docs tabs are page layout, not a component: the prose in them stays
 * styled.
 *
 * It rewrites one line of @storybook/addon-docs and fails the build if an
 * upgrade changes that line.
 */
export const COMPONENT = '[class*="plus-"]:not(.sb-ds-docs-tabs, .sb-ds-docs-tabs__panel)';

const FROM = '.sb-unstyled ${element}))`';
const TO = `.sb-unstyled \${element}, ${COMPONENT}, ${COMPONENT} \${element}))\``;

export function fenceDocsStyles() {
  return {
    name: 'plus-fence-docs-styles',
    transform(code, id) {
      if (!/addon-docs[\\/]dist[\\/]blocks\.js/.test(id)) return null;
      if (!code.includes(FROM)) {
        throw new Error('plus-fence-docs-styles: @storybook/addon-docs no longer has the selector to widen.');
      }
      return { code: code.replace(FROM, TO), map: null };
    },
  };
}
