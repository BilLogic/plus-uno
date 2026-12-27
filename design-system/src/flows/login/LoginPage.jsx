import React from 'react';
import PropTypes from 'prop-types';

import { Heading, Link, Logo, Page } from '@/components';

/**
 * The shell login screens share: a centered column capped at --field-width-xl,
 * the PLUS mark, one h1 with its supporting description line, the screen's
 * primary content, and the "Need help? Contact us" footer.
 */
const LoginPage = ({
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
                // The window's height, shrinking to a shorter column it is placed in, never below its content.
                blockSize: '100vh',
                minBlockSize: 'min-content',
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
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                        <Heading as="h1" size="lg">{title}</Heading>
                        {description && (
                            <div className="body-default" style={{ color: 'var(--ds-text-subtle)' }}>{description}</div>
                        )}
                    </div>
                </div>
                {children}
                <p
                    className="body-default"
                    style={{
                        margin: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--ds-text-subtle)',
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

LoginPage.propTypes = {
    /** The page's main title, rendered as a size lg h1 Heading. */
    title: PropTypes.node.isRequired,
    /** Supporting description line below the title. */
    description: PropTypes.node,
    /** Where "Contact us" goes. */
    contactHref: PropTypes.string,
    /** Screen content placed inside the centered column. */
    children: PropTypes.node,
    /** Extra class on the page. */
    className: PropTypes.string,
    /** Extra styles on the page. */
    style: PropTypes.object,
};

export default LoginPage;
