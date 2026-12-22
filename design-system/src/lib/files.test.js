import { describe, expect, it } from 'vitest';
import { acceptedTypes, announceFiles, describeHeld, describeRejection } from './files';

const file = (name) => new File(['x'], name);
const out = (name, reason) => ({ file: file(name), reasons: [reason] });

describe('files', () => {
    it('reads accept the way a person would', () => {
        expect(acceptedTypes('.csv')).toEqual(['.csv']);
        expect(acceptedTypes(['image/*', 'application/pdf', '.zip'])).toEqual(['image', 'PDF', '.zip']);
        expect(acceptedTypes('text/plain, application/msword, .docx, application/vnd.openxmlformats-officedocument.wordprocessingml.document'))
            .toEqual(['text', 'Word', '.docx']);
        expect(acceptedTypes('application/x-custom-thing')).toEqual(['application/x-custom-thing']);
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
            .toBe("d.pdf and e.pdf weren't added. You can add up to 3 files.");
        expect(describeRejection([out('a.pdf', 'It is already in the list.')])).toBe("a.pdf wasn't added. It is already in the list.");
        expect(describeRejection([out('a.exe', 'file-type'), out('b.csv', 'file-too-large')], { accept: '.csv', maxSize: 5000 }))
            .toBe("a.exe wasn't added. Choose a .csv file. b.csv wasn't added. Choose a file up to 5 kB.");
        expect(describeRejection(['a', 'b', 'c', 'd'].map((n) => out(n, 'file-type')), { accept: 'audio/*,video/*' }))
            .toBe("a, b and 2 more weren't added. Choose an audio or video file.");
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

describe('describeHeld', () => {
    it('says what the field takes, by type or by number', () => {
        expect(describeHeld(1, { accept: '.csv' })).toBe('You can only add a .csv file here.');
        expect(describeHeld(1, { accept: ['image/*', '.pdf'], multiple: true })).toBe('You can only add an image or .pdf file here.');
        expect(describeHeld(2, { accept: '.csv' })).toBe('You can only add one file here.');
        expect(describeHeld(4, { maxFiles: 3, multiple: true })).toBe('You can only add up to 3 files here.');
    });
});
