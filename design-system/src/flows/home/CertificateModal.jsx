import React, { useEffect, useState } from 'react';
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
                <CertificateFace frame="certified">
                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>{certificate.program}</span>
                    <span style={{ font: 'var(--heading-lg)' }}>{name}</span>
                    <span style={{ font: 'var(--body-lg)', fontWeight: 'var(--type-weight-medium)' }}>{certificate.title}</span>
                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>{certificate.issuedLine}</span>
                </CertificateFace>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--stack-sm)' }}>
                    <AreaBadgeRow />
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
