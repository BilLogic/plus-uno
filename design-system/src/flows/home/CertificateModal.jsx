import React, { useEffect, useLayoutEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';

import {
    Button,
    FooterActions,
    IconButton,
    Tooltip,
    Modal,
} from '@/components';

import AreaBadgeRow from '../training/certificates/AreaBadgeRow.jsx';
import CertificateFace from '../training/certificates/CertificateFace.jsx';
import { CERTIFIED_TUTOR_CERTIFICATE } from './fixtures.js';

/**
 * Certificate earned: a Modal over Home once every Certified Tutor
 * lesson is done. It shows the certificate (program, the tutor's name, title
 * and where it was issued), the five skill area badges behind it, and three ways to share it: the certificate's
 * link with a Copy icon button beside it, and Download and Add to LinkedIn,
 * the one primary, in the footer.
 *
 * It draws in place (`inline`), so Home stays inside its story canvas, and
 * covers the whole Frame, Sidebar included. Open, it focuses Close,
 * so pressing Enter again never shares; Escape closes it, and focus goes back
 * to Claim certificate.
 *
 * Copy puts the link on the clipboard and says "Copied" once it is there;
 * until then its tooltip names the button.
 * Download and Add to LinkedIn leave the app, so each is a callback the host
 * wires; the Modal itself downloads and posts nothing.
 */
/** How long the "Copied" tooltip stays, in ms. */
const COPIED_MS = 2000;

/**
 * Sizes that let the whole certificate screen fit a short window without
 * scrolling, worked out from the screen's height. The badges give way first
 * (88px down to 56px), then the certificate (440px wide down to 320px, below
 * which its words no longer fit the frame and the Modal scrolls instead).
 * The 296px is the Modal's header and footer plus the Blanket's top and bottom
 * pad; the 81px is the lines under the certificate and the gaps between them.
 */
const sizesFor = (screenHeight) => {
    const screen = screenHeight ? `${screenHeight}px` : '100dvh';
    // On a phone the width binds first: all five stay on one row.
    const badge = `min(clamp(56px, calc(${screen} - 672px), 88px), calc((100vw - 120px) / 5))`;
    const face = `clamp(var(--width-2000), calc((${screen} - 377px - ${badge}) * 1.5), calc(var(--width-2000) * 1.375))`;
    return { badge, face };
};

/**
 * The height of the screen the Modal covers. CSS cannot ask for it here: in
 * place, it is the box the Modal sits in, not the window. An empty, hidden
 * probe laid over that same box reads it (put `probeRef` on it). Without
 * layout (a unit run) it reports 0.
 */
const useScreenHeight = () => {
    const [probe, probeRef] = useState(null);
    const [height, setHeight] = useState(0);
    useLayoutEffect(() => {
        if (!probe) return undefined;
        const read = () => setHeight(probe.clientHeight);
        read();
        if (typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(read);
        observer.observe(probe);
        return () => observer.disconnect();
    }, [probe]);
    return [probeRef, height];
};

const CertificateModal = ({
    show = false,
    name,
    certificate = CERTIFIED_TUTOR_CERTIFICATE,
    onClose,
    onCopyLink,
    onDownload,
    onAddToLinkedIn,
}) => {
    const [copyStatus, setCopyStatus] = useState(null);
    const [probeRef, screenHeight] = useScreenHeight();
    const sizes = sizesFor(screenHeight);

    // "Copied" and "Copy failed" leave on their own, and never outlive the Modal.
    useEffect(() => {
        if (!copyStatus) return undefined;
        const id = setTimeout(() => setCopyStatus(null), COPIED_MS);
        return () => clearTimeout(id);
    }, [copyStatus]);
    useEffect(() => {
        if (!show) setCopyStatus(null);
    }, [show]);

    const handleCopy = async () => {
        setCopyStatus(null);
        onCopyLink?.(certificate);
        try {
            await navigator.clipboard.writeText(certificate.link);
            setCopyStatus('copied');
            announce('Copied');
        } catch {
            setCopyStatus('failed');
            announce('Copy failed');
        }
    };

    if (!show) return null;
    return (
        <>
            <div ref={probeRef} aria-hidden="true" style={{ position: 'absolute', inset: 0, visibility: 'hidden', pointerEvents: 'none' }} />
            <Modal
                open
                inline
                width="6-col"
                onOpenChange={(open, details) => !open && onClose?.(details.event)}
                title="You earned your certificate"
                description="Share it on LinkedIn or download a copy."
                footer={(
                    <FooterActions>
                        <Button text="Download" onClick={() => onDownload?.(certificate)} />
                        <Button appearance="primary" text="Add to LinkedIn" onClick={() => onAddToLinkedIn?.(certificate)} />
                    </FooterActions>
                )}
            >
                <div
                    data-testid="home-certificate"
                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--stack-md)' }}
                >
                    <CertificateFace frame="certified" maxWidth={sizes.face}>
                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>{certificate.program}</span>
                        <span style={{ font: 'var(--heading-lg)' }}>{name}</span>
                        <span style={{ font: 'var(--body-lg)', fontWeight: 'var(--type-weight-medium)' }}>{certificate.title}</span>
                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)', textWrap: 'balance' }}>{certificate.issuedLine}</span>
                    </CertificateFace>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--stack-sm)' }}>
                        <AreaBadgeRow size={sizes.badge} />
                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)', textAlign: 'center' }}>{certificate.earnedBy}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--card-inline-sm)', maxInlineSize: '100%' }}>
                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text)', overflowWrap: 'anywhere' }}>{certificate.link}</span>
                        <Tooltip
                            text={copyStatus === 'copied' ? 'Copied' : copyStatus === 'failed' ? 'Copy failed' : 'Copy link'}
                            placement="top"
                            open={copyStatus ? true : undefined}
                        >
                            <IconButton icon="copy" label="Copy link" appearance="subtle" isTooltipDisabled onClick={handleCopy} />
                        </Tooltip>
                    </div>
                </div>
            </Modal>
        </>
    );
};

CertificateModal.propTypes = {
    /** Whether the modal is open. */
    show: PropTypes.bool,
    /** The tutor's name as printed on the certificate. */
    name: PropTypes.string.isRequired,
    /** The certificate shown: program, title, the line saying where and when it was issued, and its link. */
    certificate: PropTypes.shape({
        id: PropTypes.string,
        program: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        earnedBy: PropTypes.string.isRequired,
        issuedLine: PropTypes.string.isRequired,
        link: PropTypes.string.isRequired,
    }),
    /** Called when the modal asks to close: Close button, Escape or a press on the Blanket. */
    onClose: PropTypes.func,
    /** Copy link: called with the certificate when the Copy button is pressed; the Modal copies the link itself. */
    onCopyLink: PropTypes.func,
    /** Download: hands the certificate to the host, which downloads a copy. */
    onDownload: PropTypes.func,
    /** Add to LinkedIn, the one primary: hands the certificate to the host, which opens the share. */
    onAddToLinkedIn: PropTypes.func,
};

export default CertificateModal;
