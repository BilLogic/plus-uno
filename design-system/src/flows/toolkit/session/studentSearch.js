/**
 * Finding a student who may already be in PLUS from the name a tutor sees in
 * Zoom, which is often not the name on the record.
 */

/** The least letters worth looking for. */
export const LEAST = 2;

/** Names that stand for each other. A short list for the design; the product needs a full one. */
const NICKNAMES = [
    ['robert', 'roberto', 'bob', 'bobby', 'rob', 'robbie', 'beto'],
    ['alberto', 'albert', 'al', 'beto'],
    ['jose', 'pepe', 'chepe', 'joe'],
    ['joseph', 'joe', 'joey'],
    ['francisco', 'paco', 'pancho', 'frank'],
    ['alexander', 'alexandra', 'alejandro', 'alejandra', 'alex', 'xander', 'sasha'],
    ['william', 'will', 'bill', 'billy', 'liam', 'guillermo', 'memo'],
    ['guadalupe', 'lupe', 'lupita'],
    ['ignacio', 'nacho'],
    ['eduardo', 'edward', 'eddie', 'lalo', 'ted'],
    ['jesus', 'chuy'],
    ['michael', 'miguel', 'mike', 'mikey'],
    ['jonathan', 'john', 'jon', 'johnny', 'jay'],
    ['elizabeth', 'liz', 'lizzie', 'beth', 'eliza', 'betty'],
    ['katherine', 'catherine', 'kate', 'katie', 'kathy', 'cathy'],
    ['margaret', 'maggie', 'meg', 'peggy'],
    ['richard', 'ricardo', 'rick', 'ricky', 'dick', 'rich'],
    ['james', 'jim', 'jimmy', 'jamie'],
    ['anthony', 'antonio', 'tony'],
    ['christopher', 'cristobal', 'chris'],
];

/** The words of a name: no capitals, accents, marks inside a word, or anything in brackets ("he/him"). */
const wordsOf = (text) => text
    .replace(/\([^)]*\)/g, ' ')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’‘`-]/g, '')
    .split(/[^\p{L}]+/u)
    .filter(Boolean);

/** How many letters a search has, the ones it looks for. */
export const lettersIn = (text) => wordsOf(text).join('').length;

const startsName = (typed, word) => word.startsWith(typed);

const isNickname = (typed, word) => NICKNAMES.some((names) => names.includes(typed) && names.includes(word));

/** "Juanito" for Juan, "Anita" for Ana: the ending taken off, and a last vowel with it. */
const isLittleName = (typed, word) => {
    const [, stem] = typed.match(/^(.{2,}?)c?it[oa]$/) ?? [];
    return Boolean(stem) && (word === stem || (word.length === stem.length + 1 && word.startsWith(stem) && /[aeiou]$/.test(word)));
};

/** One letter wrong, missing, extra or swapped with the next, in words of four letters or more. */
const isOneLetterOff = (typed, word) => {
    if (typed.length < 4 || word.length < 4 || Math.abs(typed.length - word.length) > 1) return false;
    let at = 0;
    while (at < typed.length && typed[at] === word[at]) at += 1;
    if (typed.length > word.length) return typed.slice(at + 1) === word.slice(at);
    if (typed.length < word.length) return typed.slice(at) === word.slice(at + 1);
    return typed.slice(at + 1) === word.slice(at + 1)
        || (typed[at] === word[at + 1] && typed[at + 1] === word[at] && typed.slice(at + 2) === word.slice(at + 2));
};

const isLike = (typed, word) => startsName(typed, word) || isNickname(typed, word) || isLittleName(typed, word) || isOneLetterOff(typed, word);

/** Whether every typed word fits a name word of its own, in any order. */
const everyWordFits = (typed, words, fits) => {
    if (!typed.length) return true;
    const [first, ...rest] = typed;
    return words.some((word, i) => fits(first, word) && everyWordFits(rest, words.filter((_, j) => j !== i), fits));
};

/** Whether it is the same name with the spaces elsewhere: "CalderonSolorio" for Calderon Solorio. */
const isSameRunTogether = (typed, words) => {
    const run = typed.join('');
    return run.length >= 4 && words.some((_, i) => words.slice(i).join('').startsWith(run));
};

/** `sure`, `maybe` or null: how well a record fits what was typed. */
const fitOf = (typed, student) => {
    const names = wordsOf(student.name);
    const words = student.goesBy ? [...wordsOf(student.goesBy), ...names] : names;
    if (everyWordFits(typed, words, startsName) || isSameRunTogether(typed, words)) return 'sure';
    if (everyWordFits(typed, words, isLike)) return 'maybe';
    // The first name can be anything in Zoom ("JJ Alvarez"), so a whole last name is worth a look.
    return typed.length > 1 && typed.some((word) => word.length > 1 && names.slice(1).includes(word)) ? 'maybe' : null;
};

/** The name with the one they go by in brackets, as a record is told from another: "Alexander (Ivancito) Calderon Solorio". */
export const recordName = ({ name, goesBy }) => {
    if (!goesBy) return name;
    const [first, ...last] = name.split(' ');
    return `${first} (${goesBy}) ${last.join(' ')}`;
};

/**
 * Who a typed name may be, in the order a tutor should rule them out:
 * `here`, already in this session; `atSchool`, at this school and not here;
 * `maybe`, a nickname, a typo or the same last name, those here first.
 */
export const findStudents = (text, { inSession, atSchool }) => {
    const typed = wordsOf(text);
    const none = { here: [], atSchool: [], maybe: [] };
    if (typed.join('').length < LEAST) return none;
    const hereIds = new Set(inSession.map((s) => s.id));
    const everyone = [
        ...inSession.map((s) => ({ ...s, isHere: true })),
        ...atSchool.filter((s) => !hereIds.has(s.id)).map((s) => ({ ...s, isHere: false })),
    ];
    return everyone.reduce((found, student) => {
        const fit = fitOf(typed, student);
        if (!fit) return found;
        let group = 'maybe';
        if (fit === 'sure') group = student.isHere ? 'here' : 'atSchool';
        return { ...found, [group]: [...found[group], student] };
    }, none);
};

/** "Bob Smith" as first and last name. */
export const splitName = (text) => {
    const [first = '', ...last] = text.replace(/\([^)]*\)/g, ' ').trim().split(/\s+/);
    return { first, last: last.join(' ') };
};
