import React from 'react';
import PropTypes from 'prop-types';

import {
    Accordion,
    Button,
    Heading,
    HeadingContextProvider,
    Icon,
    Card,
} from '@/components';

import CertificateFace from '../certificates/CertificateFace.jsx';
import { LessonsTable, ModulesTable } from './OnboardingStepsTable.jsx';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = [];

/** The certificate's caption, and what the finished steps under it are called to a screen reader and an agent. */
const CERTIFICATE = 'Certificate of onboarding';

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' };

/**
 * Certificate and completed steps: what a tutor sees once all 15 onboarding
 * steps are done. The certificate takes the next-step card's place with one
 * next step, and the finished modules and lessons fold away under it.
 */
const CertificateCard = ({ certificate, modules, lessons, onPickFirstSession, onOpenModule, onOpenLesson }) => (
    <div data-testid="onboarding-certificate" style={stack}>
        <Card surface="raised">
            <HeadingContextProvider>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--inline-xl)' }}>
                    <div style={{ flex: '1 1 0', minInlineSize: 'min(100%, var(--width-2000))', maxInlineSize: 'calc(var(--width-2000) * 2)' }}>
                        <CertificateFace frame="onboarding">
                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>{CERTIFICATE}</span>
                            <Heading size="sm">{certificate.name}</Heading>
                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                                {certificate.detail}
                            </span>
                        </CertificateFace>
                    </div>
                    <span style={{ marginInlineStart: 'auto' }}>
                        <Button appearance="primary" text={certificate.action} onClick={onPickFirstSession} />
                    </span>
                </div>
            </HeadingContextProvider>
        </Card>
        <Card>
            <Accordion
                label={CERTIFICATE}
                flush
                multiple
                items={[
                    {
                        value: 'modules',
                        header: `All ${modules.rows.length} modules done`,
                        elemBefore: <Icon name="circle-check" iconStyle="solid" color="success" />,
                        body: <ModulesTable modules={modules} isFolded onOpenModule={onOpenModule} />,
                    },
                    {
                        value: 'lessons',
                        header: `All ${lessons.rows.length} lessons done`,
                        elemBefore: <Icon name="circle-check" iconStyle="solid" color="success" />,
                        body: <LessonsTable lessons={lessons} isFolded onOpenLesson={onOpenLesson} />,
                    },
                ]}
            />
        </Card>
    </div>
);

CertificateCard.propTypes = {
    /** The certificate: the tutor's `name`, the `detail` line (steps, time, date) and the one next step's `action` text. */
    certificate: PropTypes.shape({
        name: PropTypes.string.isRequired,
        detail: PropTypes.string.isRequired,
        action: PropTypes.string.isRequired,
    }).isRequired,
    /** The finished modules, folded under "All 10 modules done". */
    modules: PropTypes.shape({ meta: PropTypes.string, rows: PropTypes.array.isRequired }).isRequired,
    /** The finished lessons, folded under "All 5 lessons done". */
    lessons: PropTypes.shape({ meta: PropTypes.string, rows: PropTypes.array.isRequired }).isRequired,
    /** The certificate's one next step, Pick your first session. */
    onPickFirstSession: PropTypes.func,
    /** A finished module's title, once its fold is open: called with the row. */
    onOpenModule: PropTypes.func,
    /** A finished lesson's title, once its fold is open: called with the row. */
    onOpenLesson: PropTypes.func,
};

export default CertificateCard;
