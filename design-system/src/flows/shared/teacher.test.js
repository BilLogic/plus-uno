import { describe, expect, it } from 'vitest';

import { stripHonorific, teacherOfPeriod } from './teacher.js';

describe('teacher helpers', () => {
    it('reads the teacher before the comma in a period string', () => {
        expect(teacherOfPeriod('Ms. Whitaker, period 8')).toBe('Ms. Whitaker');
        expect(teacherOfPeriod('Mr. Okafor')).toBe('Mr. Okafor');
        expect(teacherOfPeriod('Alvarez')).toBe('Alvarez');
        expect(teacherOfPeriod('')).toBe('');
        expect(teacherOfPeriod(undefined)).toBe('');
    });

    it('strips Mr., Ms., Mrs., and Dr. prefixes from a name', () => {
        expect(stripHonorific('Ms. Whitaker')).toBe('Whitaker');
        expect(stripHonorific('Mr. Okafor')).toBe('Okafor');
        expect(stripHonorific('Mrs. Rivera')).toBe('Rivera');
        expect(stripHonorific('Dr. Park')).toBe('Park');
        expect(stripHonorific('Alvarez')).toBe('Alvarez');
        expect(stripHonorific('')).toBe('');
        expect(stripHonorific(undefined)).toBeUndefined();
    });
});
