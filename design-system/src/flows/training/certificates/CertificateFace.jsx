import React from 'react';
import PropTypes from 'prop-types';

import { CERTIFICATE_FRAMES } from './art.js';

/**
 * A certificate's face: the drawn frame, with the certificate's words centered
 * in its empty middle. The paper is cream in both color modes, so the face
 * keeps the light text tokens.
 */
const FULL_WIDTH = 'calc(var(--width-2000) * 1.375)';

const CertificateFace = ({ frame, maxWidth = FULL_WIDTH, children }) => (
    <div
        data-color-mode="light"
        style={{ position: 'relative', inlineSize: '100%', maxInlineSize: maxWidth, aspectRatio: '3 / 2', colorScheme: 'light' }}
    >
        <img
            src={CERTIFICATE_FRAMES[`frame-${frame}`]}
            alt=""
            style={{ position: 'absolute', inset: 0, inlineSize: '100%', blockSize: '100%', borderRadius: 'var(--radius-md)' }}
        />
        <div
            style={{
                position: 'absolute',
                insetBlock: '10% 24%',
                insetInline: '14%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--stack-sm)',
                textAlign: 'center',
                color: 'var(--ds-text)',
                overflowWrap: 'anywhere',
            }}
        >
            {children}
        </div>
    </div>
);

CertificateFace.propTypes = {
    /** Which drawn frame: `onboarding`, `certified` or `lead`. */
    frame: PropTypes.oneOf(['onboarding', 'certified', 'lead']).isRequired,
    /** Widest it draws, as a CSS length. It stays 3:2, so this also caps its height. */
    maxWidth: PropTypes.string,
    /** The words on the certificate. */
    children: PropTypes.node.isRequired,
};

export default CertificateFace;
