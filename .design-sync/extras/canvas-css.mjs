// A Design canvas wraps every mounted component in <div class="sc-host-x" style="display:contents">.
// The wrapper draws no box, but it is still a DOM element, so a `parent > child` rule misses a
// component a designer nested: a Page inside a Frame got one column of twelve. Each rule with a
// child combinator gets a twin that reaches through the wrapper, at the same specificity.
//   node .design-sync/extras/canvas-css.mjs <bundle.css>    rewrites the file in place
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';

const HOST = '.sc-host-x';

export function throughCanvasWrappers(css) {
  const root = postcss.parse(css);
  let added = 0;
  root.walkRules((rule) => {
    if (!rule.selector.includes('>') || rule.selector.includes(HOST) || rule.parent?.name?.endsWith('keyframes')) return;
    const twins = selectorParser().astSync(rule.selector).nodes.flatMap((selector) => {
      const count = childCombinators(selector).length;
      if (!count) return [];
      // One boundary at a time, then all of them: the wrapper sits wherever a component was mounted.
      const picks = [...Array(count).keys()].map((i) => [i]);
      if (count > 1) picks.push([...Array(count).keys()]);
      return picks.map((pick) => wrap(selector, pick));
    });
    if (!twins.length) return;
    rule.selectors = [...rule.selectors, ...twins];
    added += twins.length;
  });
  return { css: root.toString(), added };
}

function childCombinators(selector) {
  const found = [];
  selector.walkCombinators((node) => { if (node.value.trim() === '>') found.push(node); });
  return found;
}

function wrap(selector, pick) {
  const copy = selector.clone();
  const combinators = childCombinators(copy);
  for (const i of pick) {
    const at = combinators[i];
    const host = selectorParser.pseudo({ value: ':where' });
    host.append(selectorParser().astSync(HOST).first);
    at.parent.insertAfter(at, host);
    at.parent.insertAfter(host, selectorParser.combinator({ value: '>' }));
  }
  return copy.toString().trim();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  const { css, added } = throughCanvasWrappers(readFileSync(file, 'utf8'));
  writeFileSync(file, css);
  console.log(`${added} selectors added to ${file}`);
}
