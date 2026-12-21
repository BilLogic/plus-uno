import { describe, expect, it } from 'vitest';
import { importedFromComponents } from './printed-imports.js';

describe('importedFromComponents', () => {
    it('reads one-line and wrapped imports from the barrel, across statements', () => {
        const code = "import { A, B } from '@/components';\nimport {\n  C,\n  D,\n} from '@/components';";
        expect(importedFromComponents(code)).toEqual(['A', 'B', 'C', 'D']);
    });

    it('ignores other sources, including the retired templates barrel', () => {
        expect(importedFromComponents("import { X } from '@/templates';\nimport { Y } from './y.js';")).toEqual([]);
    });
});
