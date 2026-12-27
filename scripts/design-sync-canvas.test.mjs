// The two things the synced library does so it behaves on a design canvas, which runs React 18 and wraps
// each mounted component in a `.sc-host-x` element: .design-sync/react18-host.js and extras/canvas-css.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { throughCanvasWrappers } from '../.design-sync/extras/canvas-css.mjs';

/** Just enough of React 18 for the shim: elements keep `ref` outside their props. */
function react18() {
  const element = (type, config, key = null, ref = null) => {
    const props = { ...config };
    if ('key' in props) { key = props.key; delete props.key; }
    if ('ref' in props) { ref = props.ref; delete props.ref; }
    return { $$typeof: Symbol.for('react.element'), type, key, ref, props };
  };
  const R = {
    version: '18.3.1',
    createElement: (type, config) => element(type, config),
    cloneElement: (el, config) => element(el.type, { ...el.props, ...config }, el.key, el.ref),
    forwardRef: (render) => ({ $$typeof: Symbol.for('react.forward_ref'), render }),
    memo: (type) => ({ $$typeof: Symbol.for('react.memo'), type }),
  };
  const shim = readFileSync(fileURLToPath(new URL('../.design-sync/react18-host.js', import.meta.url)), 'utf8');
  new Function('window', shim)({ React: R });
  return R;
}

const Part = (props) => props;

test('a component keeps its own type unless its element carries a ref, so a parent can still pick its parts by type', () => {
  const R = react18();
  assert.equal(R.createElement(Part, { eventKey: 'a' }).type, Part);
  assert.equal(R.cloneElement(R.createElement(Part), { eventKey: 'b' }).type, Part);
});

test('a ref reaches a function component, whether it was given when the element was made or on a clone', () => {
  const R = react18();
  const ref = () => {};
  for (const el of [R.createElement(Part, { ref }), R.cloneElement(R.createElement(Part), { ref })]) {
    assert.equal(el.type.render({}, ref).ref, ref);
    assert.equal(el.props.ref, ref, 'read off the props, as React 19 code does');
  }
  assert.equal('ref' in R.createElement('div', { ref }).props, false);
});

test('a context used as an element stands for its provider', () => {
  const R = react18();
  const Provider = {};
  assert.equal(R.createElement({ $$typeof: Symbol.for('react.context'), Provider }).type, Provider);
});

test('a child selector also matches through the canvas wrapper, at the same specificity', () => {
  const { css, added } = throughCanvasWrappers('.plus-frame__content > * { grid-column: 1 / -1; }');
  assert.ok(added > 0);
  assert.match(css, /\.plus-frame__content > :where\(\.sc-host-x\)\s*>\s*\*/);
});
