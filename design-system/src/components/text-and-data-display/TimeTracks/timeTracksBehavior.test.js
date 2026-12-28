import { describe, it } from 'vitest';
import { checkDirection } from '@ui-sdk/core/testing';
import { timeTracks } from './timeTracksBehavior';

const OPTIONS = {
    min: 0,
    max: 10,
    defaultValue: [{ id: 'm', track: 'a', start: 3, end: 5, label: 'Math' }],
    trackLabel: () => 'Room A',
    format: String,
};
const MARKUP = '<root><track value="a"><block value="m" tabindex="0">Math</block></track></root>';

describe('timeTracks, reading direction', () => {
    it('moves a block later with ArrowRight left to right, and with ArrowLeft right to left', async () => {
        await checkDirection(timeTracks, OPTIONS, MARKUP);
    });
});
