import { useCallback, useRef } from 'react';

/**
 * Tells a field when to say nothing about a drop. A field looks disabled while
 * files of the wrong type are held over it, so dropping them there does
 * nothing: no message, and nothing for a screen reader.
 *
 * It still speaks when the drag looked fine and the drop was refused (a size,
 * or a type the browser couldn't tell), when some of the files were taken, and
 * when there were too many.
 *
 * @returns {{ note: (event: DragEvent) => void, ignores: (reason: string, rejected: { reasons: string[] }[]) => boolean }}
 *   `note` goes on ui-sdk's drop zone as `onDragOver`; every drop follows one.
 */
export default function useWrongFileDrop() {
    const over = useRef({ held: 0, reject: false });

    const note = useCallback((event) => {
        over.current = {
            held: [...event.dataTransfer.items].filter((item) => item.kind === 'file').length,
            reject: event.currentTarget.hasAttribute('data-drag-reject'),
        };
    }, []);

    const ignores = useCallback((reason, rejected) => reason === 'drop'
        && over.current.reject
        && rejected.length === over.current.held
        && rejected.every(({ reasons }) => reasons[0] === 'file-type'), []);

    return { note, ignores };
}
