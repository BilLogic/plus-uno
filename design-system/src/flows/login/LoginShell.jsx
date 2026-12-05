import React from 'react';
import PropTypes from 'prop-types';

import { Heading, Link, Logo, PageHeader } from '@/components';
import { Page } from '@/templates';

/**
 * The shell login screens share: a centered column capped at --field-width-xl,
 * the PLUS mark, one h1 with its supporting description line, the screen's
 * primary content, and the "Need help? Contact us" footer.
 */
const LoginShell = ({
    title,
    description,
    contactHref = '#contact',
    children,
    className,
    style,
    ...rest
}) => {
    return (
        <Page
            className={className}
            style={{
                minBlockSize: '100vh',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                boxSizing: 'border-box',
                ...style,
            }}
            {...rest}
        >
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'stretch',
                    gap: 'var(--stack-2xl)',
                    inlineSize: '100%',
                    maxInlineSize: 'var(--field-width-xl)',
                    marginInline: 'auto',
                }}
            >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--stack-lg)', textAlign: 'center' }}>
                    <div>
                        <Logo size={48} appearance="colored" />
                    </div>
                    <PageHeader
                        disableTitleStyles
                        title={(
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                <Heading as="h1" size="lg" color="color.text">
                                    {title}
                                </Heading>
                                {description && (
                                    <div
                                        style={{
                                            color: 'var(--ds-text-subtle)',
                                            font: 'var(--body-default)',
                                            letterSpacing: 'var(--body-default-tracking)',
                                        }}
                                    >
                                        {description}
                                    </div>
                                )}
                            </div>
                        )}
                    />
                </div>
                {children}
                <p
                    style={{
                        margin: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--ds-text-subtle)',
                        font: 'var(--body-default)',
                        letterSpacing: 'var(--body-default-tracking)',
                    }}
                >
                    <span>Need help?&nbsp;</span>
                    <Link href={contactHref}>
                        Contact us
                    </Link>
                </p>
            </div>
        </Page>
    );
};

LoginShell.propTypes = {
    /** The page's main title, rendered as a size lg h1 Heading. */
    title: PropTypes.node.isRequired,
    /** Supporting description line below the title. */
    description: PropTypes.node,
    /** Where "Contact us" goes. */
    contactHref: PropTypes.string,
    /** Screen content placed inside the centered column. */
    children: PropTypes.node,
    className: PropTypes.string,
    style: PropTypes.object,
};

export default LoginShell;
