import { useState } from 'react';

/**
 * useCertificateModal: the Certificate earned modal's open state for the host
 * that owns the Frame. `claim` opens it and `close` shuts it; the modal's layer
 * gives focus back to what opened it.
 */
export function useCertificateModal({ onClaimCertificate } = {}) {
    const [isOpen, setOpen] = useState(false);

    const claim = (item) => {
        setOpen(true);
        onClaimCertificate?.(item);
    };

    const close = () => setOpen(false);

    return { isOpen, claim, close };
}

export default useCertificateModal;
