import { describe, expect, it } from 'vitest';
import { importedFromComponents } from './printed-imports.js';

describe('importedFromComponents', () => {
    it('reads one-line and wrapped imports from the barrel, across statements', () => {
        const code = "import { A, B } from '@/components';\nimport {\n  C,\n  D,\n} from '@/components';";
        expect(importedFromComponents(code)).toEqual(['A', 'B', 'C', 'D']);
    });

    it('ignores other sources, including a retired barrel', () => {
        const retired = ['@', 'templates'].join('/');
        expect(importedFromComponents(`import { X } from '${retired}';\nimport { Y } from './y.js';`)).toEqual([]);
    });
});
