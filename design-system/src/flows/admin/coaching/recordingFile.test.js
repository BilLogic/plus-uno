import { describe, expect, it } from 'vitest';

import { recordingFrom } from './recordingFile.js';

describe('recordingFrom', () => {
    const file = {
        segmentSeconds: 600,
        segments: [{ segment: 2, events: [{ time: '01:30', type: 'quiet', until: '02:00', text: 'No speech.' }] }],
        flags: [{ id: 'f', category: 'Camera on', severity: 'Low', confidence: 0.68, observation: 'Camera off.', evidence: [{ from: '11:30', to: '12:00' }] }],
    };

    it('times each line from the start of the recording, not of its part', () => {
        expect(recordingFrom(file).lines).toEqual([{ at: 690, to: 720, kind: 'quiet', text: 'No speech.' }]);
    });

    it('puts a confidence score into the review’s words', () => {
        expect(recordingFrom(file).flags[0]).toMatchObject({ confidence: 'medium', from: 690, to: 720, area: 'Camera on' });
    });
});
