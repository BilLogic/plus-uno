import { userEvent } from 'storybook/test';

/** The Recording section's file field, named by the section's title. */
export const recordingField = (canvas) => canvas.getByRole('button', { name: 'Recording Choose files' });

/**
 * Picks a Zoom file in the Recording field, which starts the in-memory
 * upload. The field's input is visually hidden behind its picker line, so the
 * pointer check is off; a disabled field still takes nothing, and the upload
 * never starts.
 */
export const pickRecording = async (canvas) => {
    const file = new File(['zoom'], 'Lincoln_tutoring_zoom_recording_11-18.mp4', { type: 'video/mp4' });
    await userEvent.setup({ pointerEventsCheck: 0 }).upload(recordingField(canvas).closest('.plus-file-upload-wrapper').querySelector('input[type="file"]:not([webkitdirectory])'), file);
};

/**
 * The whole-flow test's answers for Session information: everything a tutor
 * must do on this step before Next: Students lets them on, done through the
 * step's visible controls. `canvas` is the story's `within(canvasElement)`.
 *
 * Attendance and engagement carry over complete, so the tutor only adds the
 * Zoom recording; Next goes on while it uploads.
 */
export const answerSessionInformation = async (canvas) => {
    await pickRecording(canvas);
    await canvas.findByText('Uploading · 18%');
};
