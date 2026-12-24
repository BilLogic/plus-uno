/**
 * The mistakes `check:interaction-code` reads off one PLUS part as it is
 * written: a menu, a message, a table or the way out of a task whose own
 * props already say a person will be stuck, misled or left guessing.
 *
 * Each rule answers only for what the file itself shows. A value it can't
 * follow, or a spread that may carry the prop, passes. What each passes and
 * misses is in the header of `scripts/check-interaction-code.mjs`.
 */
import { attributeOf, functionsIn, isNothing, nodesOf, objectsIn, propertyOf, returnsOf } from './js-ast.mjs';

const at = (rule, node, message) => ({ rule, line: node.loc.start.line, message });
const nameOf = (element) => element.openingElement.name.name;
const isSpread = (opening) => opening.attributes.some((attribute) => attribute.type === 'JSXSpreadAttribute');
/** What an attribute is given: a string in quotes, or the expression in braces. */
const givenTo = (attribute) => (attribute?.value?.type === 'JSXExpressionContainer' ? attribute.value.expression : attribute?.value);

/** The plain string an expression is, written in place or named in this file. */
function stringOf(node, bindings) {
  if (node?.type === 'StringLiteral') return node.value;
  if (node?.type !== 'Identifier') return null;
  const values = bindings.get(node);
  return values.length === 1 && values[0].type === 'StringLiteral' ? values[0].value : null;
}

/* ------------------------------------------------------------- one-item-menu */

const ACTION = /^(?:ButtonItem|LinkItem)$/;
const GROUP = /^(?:DropdownItemGroup|Fragment)$/;

/** The actions a menu always holds, or null when one may come or go. */
function actionsOf(element) {
  const actions = [];
  for (const child of element.children) {
    if (child.type === 'JSXText' && !child.value.trim()) continue;
    if (child.type === 'JSXExpressionContainer' && child.expression.type === 'JSXEmptyExpression') continue;
    if (child.type === 'JSXFragment' || (child.type === 'JSXElement' && GROUP.test(nameOf(child)))) {
      const inside = actionsOf(child);
      if (!inside) return null;
      actions.push(...inside);
    } else if (child.type === 'JSXElement' && ACTION.test(nameOf(child))) actions.push(child);
    else return null;
  }
  return actions;
}

/** A row's menu says whose it is ("Actions for Ana"), so its label is built; a page's is the same few words every time. */
function hasFixedLabel(opening, bindings) {
  const trigger = givenTo(attributeOf(opening, 'trigger'));
  if (trigger?.type !== 'JSXElement') return false;
  const label = attributeOf(trigger.openingElement, 'label') ?? attributeOf(trigger.openingElement, 'text');
  return stringOf(givenTo(label), bindings) !== null;
}

function oneItemMenu(element, bindings) {
  if (nameOf(element) !== 'DropdownMenu' || actionsOf(element)?.length !== 1 || !hasFixedLabel(element.openingElement, bindings)) return [];
  return [at('one-item-menu', element, 'this menu hides one action behind an extra press: make it a button in words')];
}

/* ------------------------------------------------- worded-dismiss, lost-warning */

function wordedDismiss(element, bindings) {
  if (nameOf(element) !== 'SectionMessage') return [];
  const given = givenTo(attributeOf(element.openingElement, 'actions'));
  const lists = given?.type === 'Identifier' ? bindings.get(given) : [given];
  return lists
    .flatMap((list) => (list?.type === 'ArrayExpression' ? list.elements : []))
    .filter((action) => action?.type === 'ObjectExpression' && stringOf(propertyOf(action, 'text')?.value, bindings) === 'Dismiss')
    .map((action) => at('worded-dismiss', action, 'this message spends an action on Dismiss: leave `dismissible` on and use its corner ×, with `onDismiss`'));
}

const LOUD = new Set(['warning', 'danger']);

function lostWarning(element, bindings) {
  const { openingElement } = element;
  if (nameOf(element) !== 'SectionMessage' || isSpread(openingElement)) return [];
  const dismissible = attributeOf(openingElement, 'dismissible');
  // `dismissible` is on by default, so leaving it out is the same as writing it.
  const canGo = !dismissible || !dismissible.value || givenTo(dismissible).value === true;
  return canGo && LOUD.has(stringOf(givenTo(attributeOf(openingElement, 'appearance')), bindings))
    ? [at('lost-warning', element, 'one press loses this warning, and the Modal goes on without it: pass `dismissible={false}`')]
    : [];
}

/* ------------------------------------------------------------ unsorted-table */

/** Whether an expression can turn out to be no value at all: `all ? 'name' : undefined`, or `SORTS[view]?.key`. */
const canBeNothing = (node) =>
  isNothing(node) || node.type === 'NullLiteral' || node.type === 'OptionalMemberExpression' ||
  (node.type === 'ConditionalExpression' && [node.consequent, node.alternate].some(canBeNothing));

/** The objects a table's `head` can be, a function of this file that builds one included. */
function headsOf(node, bindings) {
  if (node?.type === 'Identifier') return bindings.get(node).flatMap((value) => headsOf(value, bindings));
  const builders = node?.type === 'CallExpression' && node.callee.type === 'Identifier' ? functionsIn(node.callee, bindings) : [];
  return [...objectsIn(node, bindings), ...builders.flatMap(returnsOf).flatMap((value) => objectsIn(value, bindings))];
}

function canSort(head) {
  const cells = propertyOf(head, 'cells')?.value;
  if (cells?.type !== 'ArrayExpression') return false;
  return cells.elements.some((cell) => {
    const sortable = cell?.type === 'ObjectExpression' && propertyOf(cell, 'isSortable')?.value;
    return Boolean(sortable) && sortable.value !== false;
  });
}

function unsortedTable(element, bindings) {
  const { openingElement } = element;
  if (nameOf(element) !== 'DynamicTable' || isSpread(openingElement)) return [];
  const starts = attributeOf(openingElement, 'defaultSortKey');
  const isOpen = starts ? canBeNothing(givenTo(starts)) : !attributeOf(openingElement, 'sortKey');
  if (!isOpen || !headsOf(givenTo(attributeOf(openingElement, 'head')), bindings).some(canSort)) return [];
  return [at('unsorted-table', element, 'this table can be sorted and opens in no order, with no arrow to say so: pass `defaultSortKey`, by what people come to find')];
}

/* --------------------------------------------------------------- unsaid-save */

function unsaidSave(element) {
  const { openingElement } = element;
  if (nameOf(element) !== 'SaveAndExit' || isSpread(openingElement) || attributeOf(openingElement, 'saved')) return [];
  return [at('unsaid-save', element, 'Save and exit never says what it saved: pass `saved`, so Saved shows beside it')];
}

/**
 * @param {object[]} nodes every node of the file
 * @param {{bindings: object, isScreen: boolean}} file `isScreen`: a Flow, a Screen or a prototype, where a part is used and not shown
 * @returns {{rule: string, line: number, message: string}[]}
 */
export function partFaults(nodes, { bindings, isScreen }) {
  const elements = nodes.filter((node) => node.type === 'JSXElement');
  const inModals = new Set(elements.filter((element) => nameOf(element) === 'Modal').flatMap((modal) => modal.children.flatMap((child) => nodesOf(child))));
  return elements.flatMap((element) => [
    ...wordedDismiss(element, bindings),
    ...(inModals.has(element) ? lostWarning(element, bindings) : []),
    ...(isScreen ? [...oneItemMenu(element, bindings), ...unsortedTable(element, bindings), ...unsaidSave(element)] : []),
  ]);
}
