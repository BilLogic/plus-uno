// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BARE_BOOLEANS, isName, resolveLegacyProps } from './legacyProps';

describe('resolveLegacyProps', () => {
    const originalEnv = process.env.NODE_ENV;

    afterEach(() => {
        process.env.NODE_ENV = originalEnv;
        vi.restoreAllMocks();
    });

    it('reads bare boolean props directly without warning', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const result = resolveLegacyProps('TestBare', {
            disabled: true,
            readOnly: false,
            label: 'Save',
        });

        expect(result).toEqual({ disabled: true, readOnly: false, label: 'Save' });
        expect(warn).not.toHaveBeenCalled();
    });

    it('falls back to the old is… name and strips it from the returned props', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const result = resolveLegacyProps('TestFallback', {
            isDisabled: true,
            isOpen: false,
            label: 'Menu',
        });

        expect(result).toEqual({ disabled: true, open: false, label: 'Menu' });
        expect('isDisabled' in result).toBe(false);
        expect('isOpen' in result).toBe(false);
    });

    it('lets the new bare name win when both are passed, including false', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const result = resolveLegacyProps('TestPrecedence', {
            disabled: false,
            isDisabled: true,
            checked: true,
            isChecked: false,
        });

        expect(result.disabled).toBe(false);
        expect(result.checked).toBe(true);
        expect('isDisabled' in result).toBe(false);
        expect('isChecked' in result).toBe(false);
    });

    it('leaves isLoading and isSelected untouched', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const result = resolveLegacyProps('TestUntouched', {
            isLoading: true,
            isSelected: false,
        });

        expect(result).toEqual({ isLoading: true, isSelected: false });
        expect(warn).not.toHaveBeenCalled();
    });

    it('warns once per component and prop in development, and stays silent in production', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        resolveLegacyProps('TestWarnOnce', { isDisabled: true });
        resolveLegacyProps('TestWarnOnce', { isDisabled: true });
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain('[TestWarnOnce]');
        expect(warn.mock.calls[0][0]).toContain('isDisabled');
        expect(warn.mock.calls[0][0]).toContain('disabled');

        resolveLegacyProps('TestWarnOnce', { isReadOnly: true });
        expect(warn).toHaveBeenCalledTimes(2);

        resolveLegacyProps('TestWarnOther', { isDisabled: true });
        expect(warn).toHaveBeenCalledTimes(3);

        process.env.NODE_ENV = 'production';
        resolveLegacyProps('TestWarnProd', { isDisabled: true });
        expect(warn).toHaveBeenCalledTimes(3);
    });

    it('shares the canonical bare boolean list', () => {
        expect(BARE_BOOLEANS).toEqual(['disabled', 'readOnly', 'required', 'open', 'checked', 'invalid']);
        expect(isName('readOnly')).toBe('isReadOnly');
    });
});
