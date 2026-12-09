import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions, IconButton, Tile, Tooltip } from '@/components';
import { Card, Modal } from '@/templates';
import { useTooltipEscapeClaim } from '@/lib/overlay';

import { CERTIFIED_TUTOR_CERTIFICATE } from './fixtures.js';

/**
 * Certificate earned: a Modal over Home once every Certified Tutor
 * lesson is done. It shows the certificate (program, title, the tutor's name
 * and where it was issued) and three ways to share it: the certificate's
 * link with a Copy icon button beside it, and Download and Add to LinkedIn,
 * the one primary, in the footer.
 *
 * It draws in place (`inline`), so Home stays inside its story canvas, and
 * covers the whole Frame, Sidebar included; the host makes the Frame behind it
 * inert and hidden from assistive tech and hands focus back to Claim
 * certificate on close. Open, it
 * focuses Add to LinkedIn, and Escape closes it.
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
    const primaryButton = useRef(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (show) primaryButton.current?.focus();
    }, [show]);

    // "Copied" leaves on its own, and never outlives the Modal.
    useEffect(() => {
        if (!copied) return undefined;
        const id = setTimeout(() => setCopied(false), COPIED_MS);
        return () => clearTimeout(id);
    }, [copied]);
    useEffect(() => {
        if (!show) setCopied(false);
    }, [show]);

    const handleCopy = async () => {
        onCopyLink?.(certificate);
        try {
            await navigator.clipboard.writeText(certificate.link);
            setCopied(true);
        } catch {
            // Nothing was copied, so nothing is claimed.
        }
    };

    // The Copy link Tooltip stops Escape at its button, so the handler below
    // never hears it; the Modal claims that press instead.
    const root = useRef(null);
    useTooltipEscapeClaim(root, show, (event) => onClose?.(event));

    if (!show) return null;

    const handleKeyDown = (event) => {
        if (event.key === 'Escape') {
            event.stopPropagation();
            onClose?.(event);
        }
    };

    return (
        // Escape is read here because an inline Modal carries no keyboard handling of its own.
        <div ref={root} onKeyDown={handleKeyDown} style={{ position: 'absolute', inset: 0, zIndex: 'var(--layer-blanket)' }}>
            <Modal
                show
                inline
                screenWidth="100%"
                screenHeight="100%"
                width="6-col"
                onClose={onClose}
                title="You earned your certificate"
                description="Share it on LinkedIn or download a copy."
                footer={(
                    <FooterActions>
                        <Button text="Download" onClick={() => onDownload?.(certificate)} />
                        <Button ref={primaryButton} appearance="primary" text="Add to LinkedIn" onClick={() => onAddToLinkedIn?.(certificate)} />
                    </FooterActions>
                )}
            >
                <Card surface="sunken">
                    <div
                        data-testid="home-certificate"
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 'var(--stack-sm)',
                            paddingBlock: 'var(--pad-y-md)',
                            textAlign: 'center',
                        }}
                    >
                        <Tile content="icon" size={48} appearance="subtle" color="teal" hasBorder icon="graduation-cap" />
                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>{certificate.program}</span>
                        <span style={{ font: 'var(--heading-lg)', color: 'var(--ds-text)' }}>{certificate.title}</span>
                        <span style={{ font: 'var(--body-lg)', fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>{name}</span>
                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtlest)' }}>{certificate.issuedLine}</span>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--card-inline-sm)', maxInlineSize: '100%' }}>
                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text)', overflowWrap: 'anywhere' }}>{certificate.link}</span>
                            <Tooltip text={copied ? 'Copied' : 'Copy link'} placement="top" show={copied ? true : undefined}>
                                <IconButton icon="copy" label="Copy link" appearance="subtle" isTooltipDisabled onClick={handleCopy} />
                            </Tooltip>
                        </div>
                    </div>
                </Card>
            </Modal>
        </div>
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
