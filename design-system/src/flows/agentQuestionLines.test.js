import { parse } from '@babel/parser';
import { describe, expect, it } from 'vitest';
import { wordsFor } from '../components/containers/Modal/askPerson';

/**
 * The line under an agent's question has to say something its title doesn't.
 * This reads every sentence a component or Flow marks an action with, straight
 * from the source, so a new mark is checked without being added to a list.
 */
const MARK = 'data-agent-confirm';
const SOURCES = import.meta.glob(['../**/*.{js,jsx}', '!../**/*.test.*'], { query: '?raw', import: 'default', eager: true });

/** Names that hold a mark's sentence on its way to the attribute: `takeConfirm`, `d.noConfirm`, `confirmFor`. */
const HOLDS_SENTENCE = /(^c|C)onfirm(Prop|For)?$/;
const NOT_SENTENCE = /^(on|is)[A-Z]/;
const holds = (name) => name === MARK || (HOLDS_SENTENCE.test(name) && !NOT_SENTENCE.test(name));

/** "Sends the message", "Permanently deletes it": a verb that says what the action does, then the rest. */
const isSentence = (text) => /^([A-Z]\w+ly )?[A-Za-z]+s\b/.test(text);

const nameOf = (node) => {
    const key = node.name ?? node.key ?? node.id ?? node.property ?? node.callee;
    if (typeof key === 'string') return key;
    return key?.value ?? (key ? nameOf(key) : undefined);
};

const childrenOf = (node) => Object.values(node).flat().filter((each) => typeof each?.type === 'string');
const walk = (node, visit) => {
    visit(node);
    childrenOf(node).forEach((child) => walk(child, visit));
};

/** Every text an expression can be. What only the page knows, such as a name, stands in as "Data1". */
const textsOf = (node) => {
    switch (node?.type) {
        case 'StringLiteral': return [node.value];
        case 'JSXExpressionContainer': return textsOf(node.expression);
        case 'ConditionalExpression': return [...textsOf(node.consequent), ...textsOf(node.alternate)];
        case 'LogicalExpression': return [...textsOf(node.left), ...textsOf(node.right)];
        case 'ArrowFunctionExpression': return textsOf(node.body);
        case 'BlockStatement': return node.body.flatMap(textsOf);
        case 'IfStatement': return [...textsOf(node.consequent), ...textsOf(node.alternate)];
        case 'ReturnStatement': return textsOf(node.argument);
        case 'TemplateLiteral': return node.quasis.reduce((texts, quasi, at) => {
            const hole = node.expressions[at];
            const fills = hole ? [...new Set([...textsOf(hole), ...(textsOf(hole).length ? [] : [`Data${at + 1}`])])] : [''];
            return texts.flatMap((text) => fills.map((fill) => text + quasi.value.cooked + fill));
        }, ['']);
        default: return [];
    }
};

/** The control's own words, where the source gives them outright: they can be the title in place of the sentence. */
const labelBeside = (siblings) => {
    const own = siblings.find((each) => ['text', 'label'].includes(nameOf(each)));
    return own?.value?.type === 'StringLiteral' ? own.value.value : undefined;
};

/** The sentences in one file, and any mark whose sentence can't be found. */
const readMarks = (code) => {
    const sentences = [];
    const lost = [];
    const read = (node, value, siblings) => {
        const found = textsOf(value).filter(isSentence);
        found.forEach((confirm) => sentences.push({ confirm, label: labelBeside(siblings) }));
        const from = value?.type === 'JSXExpressionContainer' ? value.expression : value;
        const isPassedOn = from && (holds(nameOf(from) ?? '') || nameOf(from) === 'string' || from.type === 'ConditionalExpression' || from.type === 'LogicalExpression');
        if (nameOf(node) === MARK && !found.length && !isPassedOn) lost.push(code.slice(node.start, node.end));
    };
    walk(parse(code, { sourceType: 'module', plugins: ['jsx'] }).program, (node) => {
        const entries = node.type === 'JSXOpeningElement' ? node.attributes : node.type === 'ObjectExpression' && node.properties;
        if (entries) entries.filter((each) => holds(nameOf(each) ?? '')).forEach((each) => read(each, each.value, entries));
        if (node.type === 'VariableDeclarator' && holds(nameOf(node) ?? '')) read(node, node.init, []);
    });
    return { sentences, lost };
};

const SMALL_WORDS = new Set(['a', 'an', 'and', 'it', 'its', 'the', 'this', 'these', 'that', 'to', 'your']);
/** The words of a line, cut to their stems so "Messages" is "message". */
const wordsIn = (text) => text.toLowerCase().match(/[\w’'-]+/g).map((word) => word.replace(/(es|s|e)$/, '').replace(/y$/, 'i'));

/** What the line says that the title doesn't. */
const addedBy = (step) => {
    const { title, text } = wordsFor(step);
    const inTitle = new Set(wordsIn(title));
    return wordsIn(text).filter((word) => !inTitle.has(word) && !SMALL_WORDS.has(word));
};
const repeats = ({ confirm, label }) => addedBy({ confirm, label, action: 'press' }).length === 0;

/** A plan of several changes opens its own review, so this mark never becomes a question. */
const NEVER_ASKED = 'Opens changes for a person to review';

const MARKS = Object.entries(SOURCES).flatMap(([file, code]) => (/confirm/i.test(code) ? [{ file, ...readMarks(code) }] : []));

describe('the line under an agent\'s question', () => {
    it.each([
        ['Messages the tutors on Slack', 'Remind on Slack', true],
        ['Finishes the module', 'Finish module', true],
        ['Messages the tutors on Slack\nAsks all 3 for their reflections', 'Remind on Slack', false],
        ['Messages the tutors on Slack and asks all 3 for their reflections', 'Remind on Slack', true],
        ['Sends the reminder to Ana\nSends Ana the reminder', 'Remind', true],
        ['Deletes the student for everyone', 'Delete student', false],
        ['Deletes the student for everyone', undefined, true],
    ])('"%s" on "%s" repeats its title: %s', (confirm, label, isRepeat) => {
        expect(repeats({ confirm, label })).toBe(isRepeat);
    });

    it('finds the sentence behind every mark', () => {
        expect(MARKS.flatMap(({ file, lost }) => lost.map((mark) => `${file}: ${mark}`))).toEqual([]);
        expect(MARKS.flatMap(({ sentences }) => sentences).length).toBeGreaterThan(40);
    });

    it('says something the title doesn\'t, in every component and Flow', () => {
        const repeated = MARKS.flatMap(({ file, sentences }) => sentences.filter((each) => each.confirm !== NEVER_ASKED && repeats(each)).map(({ confirm }) => `${file}: ${confirm}`));
        expect(repeated).toEqual([]);
    });
});
