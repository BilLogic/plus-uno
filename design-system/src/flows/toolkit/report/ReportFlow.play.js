import { userEvent } from 'storybook/test';

import { pickOption } from '../choices.play.js';

/** The recording's file field, which shows once the tutor answers Yes. */
export const recordingField = (canvas) => canvas.getByRole('button', { name: 'Zoom recording Choose files' });

/**
 * Picks a Zoom file in the recording field, which starts the in-memory
 * upload. The field's input is visually hidden behind its picker line, so the
 * pointer check is off.
 */
export const pickRecording = async (canvas) => {
    const file = new File(['zoom'], 'Lincoln_tutoring_zoom_recording_11-18.mp4', { type: 'video/mp4' });
    await userEvent.setup({ pointerEventsCheck: 0 }).upload(recordingField(canvas).closest('.plus-file-upload-wrapper').querySelector('input[type="file"]:not([webkitdirectory])'), file);
};

/**
 * Answers the report's required questions through its visible controls: one
 * reason, what happened, and Yes or No to "Is there a recording?". `canvas`
 * is the story's `within(canvasElement)`.
 */
export const answerReport = async (canvas, { reason, whatHappened, recording }) => {
    await userEvent.click(await canvas.findByRole('checkbox', { name: reason }));
    await userEvent.type(canvas.getByLabelText('What happened?'), whatHappened);
    await pickOption(canvas.getByRole('radiogroup', { name: 'Is there a recording?' }), recording);
};
