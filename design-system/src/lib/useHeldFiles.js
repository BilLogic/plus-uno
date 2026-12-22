import { useCallback, useEffect, useState } from 'react';

/**
 * The files a drag holds over a field, for the line under the field that says
 * what the field takes. A browser gives their number and types before the drop,
 * never their names.
 *
 * The line keeps its room until the drag is over, which is when the pointer
 * moves again: it moves none while files are held. Where a field is centered,
 * as in a Modal, giving the room back sooner would slide the field under the
 * drag and back, over and over. The field hides the line meanwhile.
 *
 * @returns {{ held: number, note: (event: DragEvent) => void, clear: () => void }}
 *   `note` goes on ui-sdk's drop zone as `onDragOver`; `clear` runs once a drop is taken or refused.
 */
export default function useHeldFiles() {
    const [held, setHeld] = useState(0);
    const clear = useCallback(() => setHeld(0), []);
    const note = useCallback((event) => {
        setHeld([...event.dataTransfer.items].filter((item) => item.kind === 'file').length);
    }, []);

    useEffect(() => {
        if (!held) return undefined;
        document.addEventListener('pointermove', clear, { once: true });
        return () => document.removeEventListener('pointermove', clear);
    }, [held, clear]);

    return { held, note, clear };
}
