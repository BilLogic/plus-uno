import React from 'react';

import { Button, TextField } from '@/components';

/**
 * Known-bad screens for the redline check (`npm run redline`). Each story
 * reproduces a screen the team redlined by hand, defects included, so the
 * check can be seen to fail on it. Not docs: the sidebar leaves these out.
 *
 * The off-scale heights below are the defect being reproduced, which is why
 * they are literals: no token holds 30, 38 or 58.
 */
export default {
    title: 'Get started/Redline fixtures',
    tags: ['!dev', '!autodocs'],
};

const BEFORE_REDESIGN = `
.redline-fixture-reflection,
.redline-fixture-reflection .redline-fixture-question,
.redline-fixture-reflection .redline-fixture-row,
.redline-fixture-reflection .plus-text-field {
    display: flex;
    gap: var(--card-stack-lg);
}
.redline-fixture-reflection,
.redline-fixture-reflection .redline-fixture-question,
.redline-fixture-reflection .plus-text-field {
    flex-direction: column;
}
.redline-fixture-reflection .redline-fixture-row { flex-direction: row; align-items: flex-start; }
.redline-fixture-reflection .plus-field { height: 38px; min-height: 0; } /* docs-literal: the off-scale field height this fixture reproduces */
.redline-fixture-reflection .redline-fixture-row .plus-btn { height: 30px; min-height: 0; } /* docs-literal: the off-scale button height this fixture reproduces */
.redline-fixture-reflection .redline-fixture-row .redline-fixture-tall { height: 58px; } /* docs-literal: the off-scale tall button this fixture reproduces */
`;

/**
 * The session reflection form before its redesign: 30, 38 and 58 px controls,
 * the same 12 px gap between questions as inside them, and two filled buttons.
 */
export const ReflectionBeforeRedesign = () => (
    <div className="redline-fixture-reflection" style={{ maxWidth: 'var(--content-width)', padding: 'var(--page-pad)' }}>
        <style>{BEFORE_REDESIGN}</style>
        <div className="redline-fixture-question">
            <TextField label="How did the session go?" placeholder="A sentence or two" />
            <TextField label="What will you try next time?" placeholder="One thing to try" />
        </div>
        <div className="redline-fixture-question">
            <div className="redline-fixture-row">
                <TextField label="Goal for next session" placeholder="Add a goal" />
                <Button text="Add" />
            </div>
            <TextField label="Support you need" placeholder="Optional" />
        </div>
        <div className="redline-fixture-row">
            <Button appearance="primary" text="Save draft" />
            <Button appearance="primary" text="Submit reflection" className="redline-fixture-tall" />
        </div>
    </div>
);
