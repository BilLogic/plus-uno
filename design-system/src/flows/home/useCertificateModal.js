import { useEffect, useRef, useState } from 'react';

/**
 * useCertificateModal: the Certificate earned modal's open state for the host
 * that owns the Frame. `claim` opens it and remembers the element that had
 * focus (Claim certificate); `close` shuts it, and focus goes back to that
 * element once the Frame behind the modal is live again.
 */
export function useCertificateModal({ onClaimCertificate } = {}) {
    const [isOpen, setOpen] = useState(false);
    const openerRef = useRef(null);
    const wasOpen = useRef(false);

    const claim = (item) => {
        openerRef.current = document.activeElement;
        setOpen(true);
        onClaimCertificate?.(item);
    };

    const close = () => {
        setOpen(false);
    };

    useEffect(() => {
        if (wasOpen.current && !isOpen) {
            const opener = openerRef.current;
            if (opener?.isConnected) opener.focus();
            openerRef.current = null;
        }
        wasOpen.current = isOpen;
    }, [isOpen]);

    return { isOpen, claim, close };
}

export default useCertificateModal;
