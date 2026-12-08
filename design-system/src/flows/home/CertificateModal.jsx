import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions, Tile } from '@/components';
import { Card, Modal } from '@/templates';

import { CERTIFIED_TUTOR_CERTIFICATE } from './fixtures.js';

/**
 * Certificate earned: a Modal over Home once every Certified Tutor
 * lesson is done. It shows the certificate (program, title, the tutor's name
 * and where it was issued) and three ways to share it: Copy link in the
 * certificate's card, and Download and Add to LinkedIn, the one primary, in
 * the footer.
 *
 * It draws in place (`inline`), so Home stays inside its story canvas, and
 * covers the whole Frame, Sidebar included; the host makes the Frame behind it
 * inert and hidden from assistive tech and hands focus back to Claim
 * certificate on close. Open, it
 * focuses Add to LinkedIn, and Escape closes it.
 *
 * The actions leave the app, so each is a callback the host wires; the Modal
 * itself copies, downloads and posts nothing.
 */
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

    useEffect(() => {
        if (show) primaryButton.current?.focus();
    }, [show]);

    if (!show) return null;

    const handleKeyDown = (event) => {
        if (event.key === 'Escape') {
            event.stopPropagation();
            onClose?.(event);
        }
    };

    return (
        // Escape is read here because an inline Modal carries no keyboard handling of its own.
        <div onKeyDown={handleKeyDown} style={{ position: 'absolute', inset: 0, zIndex: 'var(--layer-blanket)' }}>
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
                        <Button appearance="link" text="Copy link" onClick={() => onCopyLink?.(certificate)} />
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
    /** The certificate shown: program, title and the line saying where and when it was issued. */
    certificate: PropTypes.shape({
        id: PropTypes.string,
        program: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        issuedLine: PropTypes.string.isRequired,
    }),
    /** Called when the modal asks to close: Close button, Escape or a press on the Blanket. */
    onClose: PropTypes.func,
    /** Copy link: hands the certificate to the host, which copies its share link. */
    onCopyLink: PropTypes.func,
    /** Download: hands the certificate to the host, which downloads a copy. */
    onDownload: PropTypes.func,
    /** Add to LinkedIn, the one primary: hands the certificate to the host, which opens the share. */
    onAddToLinkedIn: PropTypes.func,
};

export default CertificateModal;
