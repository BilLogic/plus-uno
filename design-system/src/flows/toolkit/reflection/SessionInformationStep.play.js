import { expect, fireEvent } from 'storybook/test';

/**
 * The whole-flow test's answers for Session information: everything a tutor
 * must do on this step before Next: Students lets them on, done through the
 * step's visible controls. `canvas` is the story's `within(canvasElement)`.
 *
 * Attendance and engagement carry over complete, so the tutor only adds the
 * Zoom recording: a file picked in the recording's file field starts the
 * in-memory upload, and Next goes on while it runs.
 */
export const answerSessionInformation = async (canvas) => {
    const picker = canvas.getByLabelText('File upload');
    fireEvent.change(picker, { target: { files: [new File(['zoom'], 'Lincoln_tutoring_zoom_recording_11-18.mp4', { type: 'video/mp4' })] } });
    await expect(await canvas.findByText('Uploading · 18%')).toBeInTheDocument();
};
