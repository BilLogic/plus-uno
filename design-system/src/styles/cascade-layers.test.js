import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';
import * as sass from 'sass';
import { describe, expect, it } from 'vitest';

/**
 * ui-sdk adds the CSS its parts need in a layer named `ui-sdk`. A layer's rank
 * is set where it is first named, so ours has to name it first: ui-sdk may add
 * its rules after our stylesheet.
 */
const SHEETS = {
    'main.scss': () => sass.compile(join(__dirname, 'main.scss'), { logger: sass.Logger.silent }).css,
    'plus-ds.css': () => readFileSync(join(__dirname, '../../stylesheet/plus-ds.css'), 'utf8'),
};

/** Layer names in the order a stylesheet first mentions them. */
const layerOrder = (css) => {
    const names = [];
    postcss.parse(css).walkAtRules('layer', (rule) => names.push(...rule.params.split(',').map((n) => n.trim())));
    return [...new Set(names)];
};

describe('cascade layers', () => {
    it.each(Object.keys(SHEETS))('%s ranks ui-sdk below every PLUS layer', (name) => {
        expect(layerOrder(SHEETS[name]())).toEqual(['ui-sdk', 'base', 'tokens', 'components']);
    });
});
