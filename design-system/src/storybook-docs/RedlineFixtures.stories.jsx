import React from 'react';

import { Button, CountTag, Tabs, TextField } from '@/components';
import { Card } from '@/templates';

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

ReflectionBeforeRedesign.parameters = {
    redline: {
        accept: [
            {
                rule: 'corner-radius',
                selector: 'div.redline-fixture-reflection > div.redline-fixture-row > button.plus-btn.plus-btn--primary',
                label: 'Submit reflection',
                reason: 'Tall 58 px fixture button intentionally keeps default button radius so the fixture isolates the control-height defect.',
            },
        ],
    },
};

const TOOLBAR_ROW = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--card-stack-lg)' };

/**
 * A tab that counts its absences in a Count tag, and a toolbar under it that
 * says the same count in a sentence: one fact, two homes.
 */
export const CountRepeatedInToolbar = () => (
    <div className="redline-fixture-repeat" style={{ maxWidth: 'var(--content-width)', padding: 'var(--page-pad)' }}>
        <Tabs defaultActiveKey="unexcused">
            <Tabs.Tab eventKey="unexcused">Unexcused <CountTag value={12} /></Tabs.Tab>
            <Tabs.Tab eventKey="excused">Excused</Tabs.Tab>
        </Tabs>
        <div style={TOOLBAR_ROW}>
            <p style={{ margin: 0 }}>12 unexcused absences</p>
            <Button text="Export" />
        </div>
    </div>
);

/** The same screen with the count in its one home: the tab. The toolbar keeps the action. */
export const CountOnce = () => (
    <div className="redline-fixture-repeat" style={{ maxWidth: 'var(--content-width)', padding: 'var(--page-pad)' }}>
        <Tabs defaultActiveKey="unexcused">
            <Tabs.Tab eventKey="unexcused">Unexcused <CountTag value={12} /></Tabs.Tab>
            <Tabs.Tab eventKey="excused">Excused</Tabs.Tab>
        </Tabs>
        <div style={TOOLBAR_ROW}>
            <Button text="Export" />
        </div>
    </div>
);

const CRAFT_BREAKS = `
.redline-fixture-craft { display: flex; flex-direction: column; gap: var(--page-stack-md); }
.redline-fixture-craft .redline-fixture-heading { margin: 0 0 0 0; }
.redline-fixture-craft .redline-fixture-list { display: flex; flex-direction: column; gap: 16px; margin: 0; padding: 0; list-style: none; } /* docs-literal: items farther apart than the heading */
.redline-fixture-craft .redline-fixture-truncating .plus-template-card-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } /* docs-literal: a Card title that truncates */
.redline-fixture-craft .redline-fixture-proportional .plus-count.plus-count { font-variant-numeric: normal; }
`;

/**
 * One screen that breaks each rule the gate holds, once: a Card inside a Card,
 * two raised Cards, a Count tag in proportional figures, a Card title that
 * ends in an ellipsis, a heading closer to its list than the list's own
 * items, and two selected items in one navigation. The gate run leaves the
 * fixtures out; only the check's own tests measure this one.
 */
export const CraftBreaks = () => (
    <div className="redline-fixture-craft" style={{ maxWidth: 'var(--content-width)', padding: 'var(--page-pad)' }}>
        <style>{CRAFT_BREAKS}</style>
        <Card surface="raised" title="Outer">
            <Card surface="raised" title="Inner">Nested</Card>
        </Card>
        <div className="redline-fixture-proportional">
            <CountTag value={12} />
        </div>
        <div className="redline-fixture-truncating" style={{ width: 160 }}>
            <Card title="A very long Card title that cannot fit its line">Body</Card>
        </div>
        <div>
            <h3 className="redline-fixture-heading">Today</h3>
            <ul className="redline-fixture-list">
                <li>First</li>
                <li>Second</li>
                <li>Third</li>
            </ul>
        </div>
        <nav aria-label="Fixture navigation">
            <a href="#one" aria-current="page">One</a>
            <a href="#two" aria-current="page">Two</a>
        </nav>
    </div>
);
