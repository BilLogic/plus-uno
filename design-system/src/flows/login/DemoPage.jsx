import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Illustration, RadioGroup, VisuallyHidden } from '@/components';
import { Card } from '@/templates';
import LoginShell from './LoginShell.jsx';

/** The patterns this screen follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors'];

export const DEMO_OPTIONS = [
    {
        value: 'supervisor',
        label: 'Supervisor',
        description: 'Supervise tutors and sessions',
        illustration: <Illustration character="advocacy" />,
    },
    {
        value: 'tutor',
        label: 'Tutor',
        description: 'Run sessions with students',
        illustration: <Illustration character="relationships" />,
    },
];

/**
 * The Try a demo screen: visitors choose between Supervisor and Tutor demo views.
 * Offers two pictured choice tiles, validates that one is picked on Continue,
 * and allows navigating Back to log in.
 */
const DemoPage = ({
    onContinue,
    onBack,
    contactHref = '#contact',
    defaultRole = null,
}) => {
    const [selectedRole, setSelectedRole] = useState(defaultRole);
    const [hasError, setHasError] = useState(false);
    const reported = useRef(false);
    const groupRef = useRef(null);

    const handleRoleChange = (role) => {
        setSelectedRole(role);
        if (hasError) setHasError(false);
        reported.current = false;
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        if (reported.current) return;
        if (!selectedRole) {
            setHasError(true);
            groupRef.current?.querySelector('[role="radio"]')?.focus();
            return;
        }
        reported.current = true;
        onContinue?.(selectedRole);
    };

    return (
        <LoginShell
            title="Try a demo"
            description="Pick the view you want to explore."
            contactHref={contactHref}
        >
            <Card surface="raised" gap="md">
                <form
                    noValidate
                    onSubmit={handleSubmit}
                    style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}
                >
                    <div ref={groupRef}>
                        <RadioGroup
                            name="demo-view"
                            legend={<VisuallyHidden>Demo view</VisuallyHidden>}
                            appearance="tile"
                            orientation="inline"
                            options={DEMO_OPTIONS}
                            value={selectedRole}
                            onChange={handleRoleChange}
                            error={hasError ? 'Pick a demo view to continue.' : undefined}
                            shouldFitContainer
                        />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                        <Button
                            type="submit"
                            appearance="primary"
                            shouldFitContainer
                        >
                            Continue
                        </Button>
                        <Button
                            type="button"
                            appearance="default"
                            shouldFitContainer
                            onClick={onBack}
                        >
                            Back
                        </Button>
                    </div>
                </form>
            </Card>
        </LoginShell>
    );
};

DemoPage.propTypes = {
    /** Callback fired when Continue is pressed with the chosen role: `supervisor` | `tutor`. */
    onContinue: PropTypes.func,
    /** Callback fired when Back is pressed. */
    onBack: PropTypes.func,
    /** Href for the Contact us link in the footer. */
    contactHref: PropTypes.string,
    /** Initially selected role, or null if nothing is picked. */
    defaultRole: PropTypes.oneOf(['supervisor', 'tutor']),
};

export default DemoPage;
