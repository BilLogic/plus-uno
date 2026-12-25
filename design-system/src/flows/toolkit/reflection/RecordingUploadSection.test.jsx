import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import RecordingUploadSection from './RecordingUploadSection.jsx';
import { RECORDING_FILES } from '../fixtures.js';
import { SESSION_INFORMATION_FIXTURES } from './SessionInformationStep.fixtures.js';

const { upload: UPLOAD } = SESSION_INFORMATION_FIXTURES;

afterEach(cleanup);

describe('removing one recording file', () => {
    it('leaves nothing to retry once the file that stopped is out', () => {
        const onChange = vi.fn();
        render(<RecordingUploadSection id="recording" label="Recording" files={RECORDING_FILES} recording={{ state: 'failed', percent: 60 }} onChange={onChange} />);
        const stopped = RECORDING_FILES[UPLOAD.failedFile].name;

        fireEvent.click(screen.getByRole('button', { name: `Remove ${stopped}` }));

        expect(onChange).toHaveBeenCalledWith({ state: 'uploaded', percent: 100, removed: [stopped] });
    });
});
