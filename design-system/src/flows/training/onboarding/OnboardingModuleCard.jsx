import React from 'react';
import PropTypes from 'prop-types';

import { Button, Heading, HeadingContextProvider, Icon } from '@/components';
import { Card } from '@/templates';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = [];

const detail = { font: 'var(--body-sm)', color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' };

/**
 * Lead tutor onboarding: Module 11, for leads only, as a raised card with its
 * one action, above the flat record of the onboarding the lead finished
 * first. The module gates nothing, so it carries no lock line or count.
 */
const OnboardingModuleCard = ({ leadModule, record, onStartLeadModule }) => (
    <HeadingContextProvider>
        <div data-testid="lead-tutor-module" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
            <Card surface="raised">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-xl)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', flex: 1, minInlineSize: 0 }}>
                        <Heading size="xs">{leadModule.title}</Heading>
                        <span style={detail}>{leadModule.time}</span>
                    </div>
                    <Button appearance="primary" text={leadModule.action} onClick={onStartLeadModule} />
                </div>
            </Card>
            <Card>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                    <Icon name="circle-check" iconStyle="solid" color="success" />
                    <div style={{ display: 'flex', flexDirection: 'column', minInlineSize: 0 }}>
                        <Heading size="xxs">{record.title}</Heading>
                        <span style={detail}>{record.detail}</span>
                    </div>
                </div>
            </Card>
        </div>
    </HeadingContextProvider>
);

OnboardingModuleCard.propTypes = {
    /** The lead module: its `title`, `time` ("15 min") and its one `action` ("Start module"). */
    leadModule: PropTypes.shape({
        title: PropTypes.string.isRequired,
        time: PropTypes.string.isRequired,
        action: PropTypes.string.isRequired,
    }).isRequired,
    /** The finished onboarding: `title` ("Onboarding complete") and `detail` (what was done and when). */
    record: PropTypes.shape({
        title: PropTypes.string.isRequired,
        detail: PropTypes.string.isRequired,
    }).isRequired,
    /** The lead module's Start module. */
    onStartLeadModule: PropTypes.func,
};

export default OnboardingModuleCard;
