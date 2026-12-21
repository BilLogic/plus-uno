// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { BARE_BOOLEANS, isName } from './legacyProps';

describe('legacyProps', () => {
    it('shares the canonical bare boolean list', () => {
        expect(BARE_BOOLEANS).toEqual(['disabled', 'readOnly', 'required', 'open', 'checked', 'invalid']);
        expect(isName('readOnly')).toBe('isReadOnly');
    });
});
