import { describe, expect, it } from 'vitest';
import { acceptedTypes, announceFiles, describeRejection } from './files';

const file = (name) => new File(['x'], name);
const out = (name, reason) => ({ file: file(name), reasons: [reason] });

describe('files', () => {
    it('reads accept the way a person would', () => {
        expect(acceptedTypes('.csv')).toEqual(['.csv']);
        expect(acceptedTypes(['image/*', 'application/pdf', '.zip'])).toEqual(['image', 'PDF', '.zip']);
        expect(acceptedTypes('*/*')).toEqual([]);
        expect(acceptedTypes()).toEqual([]);
    });

    it('names the file and what to do for each reason', () => {
        expect(describeRejection([out('a.exe', 'file-type')], { accept: ['.pdf', '.png', '.zip'] }))
            .toBe("a.exe wasn't added. Choose a .pdf, .png or .zip file.");
        expect(describeRejection([out('a.pdf', 'file-too-large')], { maxSize: 10_000_000 }))
            .toBe("a.pdf wasn't added. Choose a file up to 10 MB.");
        expect(describeRejection([out('b.pdf', 'too-many-files')], { multiple: false }))
            .toBe("b.pdf wasn't added. Choose one file.");
        expect(describeRejection([out('d.pdf', 'too-many-files'), out('e.pdf', 'too-many-files')], { multiple: true, maxFiles: 3 }))
            .toBe("d.pdf and 1 more weren't added. You can add up to 3 files.");
        expect(describeRejection([out('a.pdf', 'It is already in the list.')])).toBe("a.pdf wasn't added. It is already in the list.");
        expect(describeRejection([])).toBeNull();
    });

    it('announces what was added, removed and left out', () => {
        const change = { reason: 'drop', added: [], removed: [], rejected: [] };
        expect(announceFiles({ ...change, added: [file('a.csv')] })).toBe('a.csv added.');
        expect(announceFiles({ ...change, added: [file('b.csv')], removed: [file('a.csv')] })).toBe('b.csv added.');
        expect(announceFiles({ ...change, removed: [file('a.csv')] })).toBe('a.csv removed.');
        expect(announceFiles({ ...change, added: [file('a.csv'), file('b.csv')], rejected: [out('c.exe', 'file-type')] }, { accept: '.csv' }))
            .toBe("2 files added. c.exe wasn't added. Choose a .csv file.");
        expect(announceFiles({ ...change, reason: 'reset', removed: [file('a.csv')] })).toBeNull();
    });
});
