/**
 * What is left of an earlier session that is not reflected yet: its tag, and
 * the one Button that finishes it. `handler` names the callback it reports to.
 * An upload's tip says where it stopped, so it is the row's own `uploadTip`.
 */
export const REFLECTION_LEFT = {
    owed: {
        tag: 'Reflection owed',
        tip: 'Not started. Your session notes are kept until you write it.',
        action: { text: 'Write', label: 'Write reflection', appearance: 'primary', tip: 'Opens the session at its Reflection', handler: 'onStartReflection' },
    },
    upload: {
        tag: 'Upload stopped',
        action: { text: 'Upload', label: 'Upload', appearance: 'default', tip: 'Opens the session’s Reflection at the recording', handler: 'onUpload' },
    },
};
