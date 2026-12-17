/**
 * Tests for flow-drift check (scripts/lib/flow-drift.mjs):
 * Rules (a) to (f) on fixture trees, plus real repo verification.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { checkFlowDrift, titleOf } from './flow-drift.mjs';
import { readShelves } from './flow-shelves.mjs';
import { buildFlowParts } from './flow-parts.mjs';
import { REPO_ROOT } from './corpus.mjs';

function createFixture(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-drift-fixture-'));
  for (const [relPath, content] of Object.entries(files)) {
    const absPath = path.join(root, relPath);
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, content, 'utf8');
  }
  return root;
}

const GOOD_FIXTURE_FILES = {
  // Screen on shelf
  'design-system/src/screens/toolkit/sessions/SessionsScreen.stories.jsx': `
    export default {
      title: 'Screens/Toolkit/Sessions',
      component: () => null,
      parameters: {
        docs: {
          page: () => null,
        },
      },
    };
    export const Sessions = { name: 'Sessions' };
  `,
  'design-system/src/screens/toolkit/sessions/Sessions.stories.jsx': `
    export default {
      title: 'Screens/Toolkit/Sessions/States',
      component: () => null,
    };
    export const OpenToYou = { name: 'Open to you' };
    export const Taken = { name: 'Taken' };
    export const TestHidden = { name: 'Test: hidden', tags: ['!dev'] };
  `,
  'design-system/src/screens/toolkit/sessions/sessionsScreen.js': `
    export const SESSIONS_STATES_PREFIX = 'screens-toolkit-sessions-states';
    export const SESSIONS_PARTS = [
      { name: 'Sessions list' },
      { name: 'Take a fill-in' },
    ];
  `,
  // Part on shelf
  'design-system/src/screens/toolkit/sessions/SessionsList.stories.jsx': `
    export default {
      title: 'Screens/Toolkit/Sessions/Sessions list',
      component: () => null,
    };
  `,
  'design-system/src/screens/toolkit/sessions/TakeFillIn.stories.jsx': `
    export default {
      title: 'Screens/Toolkit/Sessions/Take a fill-in',
      component: () => null,
    };
  `,
  // Phase flow
  'design-system/src/flows/pre-session/preSessionFlows.js': `
    export const PICK_UP = {
      name: 'Pick up a fill-in',
      scenario: 'Fill-in Request',
      story: 'As a tutor...',
      steps: [
        {
          number: 1,
          screen: 'Sessions',
          state: 'OpenToYou',
          parts: ['Sessions list'],
        },
        {
          number: 2,
          screen: 'Sessions',
          state: 'Taken',
          parts: ['Take a fill-in'],
        },
      ],
    };
  `,
};

test('good fixture passes with zero findings', () => {
  const root = createFixture(GOOD_FIXTURE_FILES);
  const findings = checkFlowDrift(root);
  assert.deepEqual(findings, []);
});

const FLOW_RECORD = (scenarioLine) => `
  export const PICK_UP = {
    name: 'Pick up a fill-in',
    ${scenarioLine}
    steps: [{ number: 1, screen: 'Sessions', state: 'OpenToYou', parts: ['Sessions list'] }],
  };
`;
const FLOW_STORY = (title) => `
  import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
  export default { title: '${title}' };
`;

test('rule (e): fails a Flow record with no scenario field, and stays quiet when it has one', () => {
  const bad = createFixture({
    ...GOOD_FIXTURE_FILES,
    'design-system/src/flows/pre-session/preSessionFlows.js': FLOW_RECORD(''),
  });
  const findings = checkFlowDrift(bad);
  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /Flow "Pick up a fill-in" has no scenario field/);

  const good = createFixture({
    ...GOOD_FIXTURE_FILES,
    'design-system/src/flows/pre-session/preSessionFlows.js': FLOW_RECORD("scenario: 'Fill-in Request', path: null,"),
  });
  assert.deepEqual(checkFlowDrift(good), []);
});

test('rule (f): fails a Flow page titled directly in its phase folder, and passes one in its scenario folder', () => {
  const files = (title) => ({
    ...GOOD_FIXTURE_FILES,
    'design-system/src/flows/pre-session/preSessionFlows.js': FLOW_RECORD("scenario: 'Fill-in Request', path: null,"),
    'design-system/src/flows/pre-session/PickUp.stories.jsx': FLOW_STORY(title),
  });
  const bad = checkFlowDrift(createFixture(files('Flows/Pre-session/Pick up a fill-in')));
  assert.equal(bad.length, 1);
  assert.match(bad[0].message, /sits directly in the Pre-session folder/);
  assert.match(bad[0].message, /Title it "Flows\/Pre-session\/Fill-in Request\/Pick up a fill-in"/);

  const wrong = checkFlowDrift(createFixture(files('Flows/Pre-session/Call-off Request/Pick up a fill-in')));
  assert.equal(wrong.length, 1);
  assert.match(wrong[0].message, /but its scenario is "Fill-in Request"/);

  assert.deepEqual(checkFlowDrift(createFixture(files('Flows/Pre-session/Fill-in Request/Pick up a fill-in'))), []);
});

test('rule (a): fails when a Flow step names a Screen state no state story exports', () => {
  // Bad fixture: step names 'NonExistentState'
  const badFiles = {
    ...GOOD_FIXTURE_FILES,
    'design-system/src/flows/pre-session/preSessionFlows.js': `
      export const PICK_UP = {
        name: 'Pick up a fill-in',
        scenario: 'Fill-in Request',
        steps: [
          {
            number: 1,
            screen: 'Sessions',
            state: 'NonExistentState',
            parts: ['Sessions list'],
          },
        ],
      };
    `,
  };
  const root = createFixture(badFiles);
  const findings = checkFlowDrift(root);
  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /Flow "Pick up a fill-in" step 1 names state "NonExistentState" which is not offered by Screen "Sessions"/);
});

test('rule (a): fails when a Flow step names a hidden (tags !dev) state', () => {
  // Bad fixture: step names 'TestHidden' which is tagged with '!dev'
  const badFiles = {
    ...GOOD_FIXTURE_FILES,
    'design-system/src/flows/pre-session/preSessionFlows.js': `
      export const PICK_UP = {
        name: 'Pick up a fill-in',
        scenario: 'Fill-in Request',
        steps: [
          {
            number: 1,
            screen: 'Sessions',
            state: 'TestHidden',
            parts: ['Sessions list'],
          },
        ],
      };
    `,
  };
  const root = createFixture(badFiles);
  const findings = checkFlowDrift(root);
  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /Flow "Pick up a fill-in" step 1 names state "TestHidden" which is not offered by Screen "Sessions"/);
});

test('load failure: reports finding when a flow records file fails to parse', () => {
  const badFiles = {
    ...GOOD_FIXTURE_FILES,
    'design-system/src/flows/pre-session/preSessionFlows.js': `
      export const BROKEN = {
        // syntax error unclosed
        name: 'Broken flow'
    `,
  };
  const root = createFixture(badFiles);
  const findings = checkFlowDrift(root);
  assert.ok(findings.length >= 1);
  assert.match(findings[0].message, /Failed to load flow records/);
});

test('load failure: reports finding when flow-parts.json fails to parse', () => {
  const badFiles = {
    ...GOOD_FIXTURE_FILES,
    'design-system/src/flows/flow-parts.json': `{ bad json syntax `,
  };
  const root = createFixture(badFiles);
  const findings = checkFlowDrift(root);
  assert.ok(findings.length >= 1);
  assert.match(findings[0].message, /Failed to parse design-system\/src\/flows\/flow-parts\.json/);
});

test('load failure: fails if zero phase Flows are found while phase folders exist', () => {
  const badFiles = {
    ...GOOD_FIXTURE_FILES,
    'design-system/src/flows/pre-session/preSessionFlows.js': `
      export const EMPTY = { notAFlow: true };
    `,
  };
  const root = createFixture(badFiles);
  const findings = checkFlowDrift(root);
  assert.ok(findings.length >= 1);
  assert.match(findings[0].message, /Zero phase Flows found while phase folder/);
});

test('rule (b): fails when a Screen state story is not offered in state picker or title does not match prefix', () => {
  // Bad fixture 1: explicit stateKeys omits an exported active state
  const badFilesPicker = {
    ...GOOD_FIXTURE_FILES,
    'design-system/src/screens/toolkit/sessions/SessionsScreen.stories.jsx': `
      export default {
        title: 'Screens/Toolkit/Sessions',
        component: () => null,
      };
      export const Sessions = {
        render: () => <ScreenPage stateKeys={['OpenToYou']} />
      };
    `,
  };
  const root1 = createFixture(badFilesPicker);
  const findings1 = checkFlowDrift(root1);
  assert.ok(findings1.some((f) => f.message.includes('Screen state story "Taken" is not offered by Screen page "Sessions"')));

  // Bad fixture 2: Screen states prefix does not match States title
  const badFilesPrefix = {
    ...GOOD_FIXTURE_FILES,
    'design-system/src/screens/toolkit/sessions/SessionsScreen.stories.jsx': `
      export default {
        title: 'Screens/Toolkit/Sessions',
        component: () => null,
      };
      export const Sessions = {
        render: () => <ScreenPage statesStoryPrefix="wrong-states-prefix" />
      };
    `,
  };
  const root2 = createFixture(badFilesPrefix);
  const findings2 = checkFlowDrift(root2);
  assert.ok(findings2.some((f) => f.message.includes('states prefix') && f.message.includes('does not match States story title')));
});

test('rule (c): fails when a Part has no owning Screen on the new shelves', () => {
  // Bad fixture: Part for non-existent screen 'UnknownScreen'
  const badFiles = {
    ...GOOD_FIXTURE_FILES,
    'design-system/src/screens/toolkit/unknown/OrphanPart.stories.jsx': `
      export default {
        title: 'Screens/Toolkit/UnknownScreen/Orphan part',
        component: () => null,
      };
    `,
  };
  const root = createFixture(badFiles);
  const findings = checkFlowDrift(root);
  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /Part "Orphan part" has no owning Screen "UnknownScreen" in area "Toolkit" on the new shelves/);
});

test('rule (d): fails when a Flow step part name is not one of its Screen\'s Parts', () => {
  // Bad fixture: step names 'ImaginaryPart'
  const badFiles = {
    ...GOOD_FIXTURE_FILES,
    'design-system/src/flows/pre-session/preSessionFlows.js': `
      export const PICK_UP = {
        name: 'Pick up a fill-in',
        scenario: 'Fill-in Request',
        steps: [
          {
            number: 1,
            screen: 'Sessions',
            state: 'OpenToYou',
            parts: ['ImaginaryPart'],
          },
        ],
      };
    `,
  };
  const root = createFixture(badFiles);
  const findings = checkFlowDrift(root);
  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /Flow "Pick up a fill-in" step 1 names part "ImaginaryPart" which is not a Part of Screen "Sessions"/);
});

test('titleOf and checkFlowDrift preserve apostrophes in double-quoted titles', () => {
  assert.equal(
    titleOf('export default {\n  title: "Flows/In-session/Switch to another of today\'s sessions",\n};\n'),
    "Flows/In-session/Switch to another of today's sessions",
  );
  assert.equal(
    titleOf('<Meta title="Flows/Post-session/Reply to my supervisor\'s feedback" />\n'),
    "Flows/Post-session/Reply to my supervisor's feedback",
  );

  const root = createFixture({
    ...GOOD_FIXTURE_FILES,
    'design-system/src/screens/toolkit/sessions/TutorSchedule.stories.jsx': `
      export default {
        title: "Screens/Toolkit/Sessions/Tutor's schedule",
        component: () => null,
      };
    `,
  });
  assert.deepEqual(checkFlowDrift(root), []);
});

const SHARED_SCREEN_NAME_FIXTURE = {
  ...GOOD_FIXTURE_FILES,
  'design-system/src/screens/admin/sessions/SessionsScreen.stories.jsx': `
    export default {
      title: 'Screens/Admin/Sessions',
      component: () => null,
      parameters: { docs: { page: () => null } },
    };
    export const Sessions = { name: 'Sessions' };
  `,
  'design-system/src/screens/admin/sessions/Sessions.stories.jsx': `
    export default {
      title: 'Screens/Admin/Sessions/States',
      component: () => null,
    };
    export const CallOffsToDecide = { name: 'Call-offs to decide' };
  `,
  'design-system/src/screens/admin/sessions/sessionsScreen.js': `
    export const SESSIONS_STATES_PREFIX = 'screens-admin-sessions-states';
    export const SESSIONS_PARTS = [{ name: 'Approvals table' }];
  `,
  'design-system/src/screens/admin/sessions/ApprovalsTable.stories.jsx': `
    export default {
      title: 'Screens/Admin/Sessions/Approvals table',
      component: () => null,
    };
  `,
};

test('shared Screen names: fails on an ambiguous bare Screen name', () => {
  const root = createFixture(SHARED_SCREEN_NAME_FIXTURE);
  const findings = checkFlowDrift(root);
  assert.equal(findings.length, 2);
  assert.match(findings[0].message, /ambiguous Screen "Sessions".*qualify as Area\/Name/);
});

test('shared Screen names: fails on a cross-area state even when another area offers it', () => {
  const crossAreaFiles = {
    ...SHARED_SCREEN_NAME_FIXTURE,
    'design-system/src/flows/pre-session/preSessionFlows.js': `
      export const PICK_UP = {
        name: 'Pick up a fill-in',
        scenario: 'Fill-in Request',
        steps: [
          {
            number: 1,
            screen: 'Toolkit/Sessions',
            state: 'CallOffsToDecide',
            parts: ['Sessions list'],
          },
        ],
      };
      export const DECIDE = {
        name: 'Decide late call-offs',
        scenario: 'Fill-in Request',
        steps: [
          {
            number: 1,
            screen: 'Admin/Sessions',
            state: 'OpenToYou',
            parts: ['Approvals table'],
          },
        ],
      };
    `,
  };
  const root = createFixture(crossAreaFiles);
  const findings = checkFlowDrift(root);
  assert.equal(findings.length, 2);
  assert.match(findings[0].message, /Flow "Pick up a fill-in" step 1 names state "CallOffsToDecide" which is not offered by Screen "Sessions"/);
  assert.match(findings[1].message, /Flow "Decide late call-offs" step 1 names state "OpenToYou" which is not offered by Screen "Sessions"/);
});

test('shared Screen names: stays quiet when steps qualify the Screen as Area/Name', () => {
  const qualifiedFiles = {
    ...SHARED_SCREEN_NAME_FIXTURE,
    'design-system/src/flows/pre-session/preSessionFlows.js': `
      export const PICK_UP = {
        name: 'Pick up a fill-in',
        scenario: 'Fill-in Request',
        steps: [
          {
            number: 1,
            screen: 'Toolkit/Sessions',
            state: 'OpenToYou',
            parts: ['Sessions list'],
          },
        ],
      };
      export const DECIDE = {
        name: 'Decide late call-offs',
        scenario: 'Fill-in Request',
        steps: [
          {
            number: 1,
            screen: 'Admin/Sessions',
            state: 'CallOffsToDecide',
            parts: ['Approvals table'],
          },
        ],
      };
    `,
  };
  const root = createFixture(qualifiedFiles);
  assert.deepEqual(checkFlowDrift(root), []);
});

const SHARED_PART_FILES = {
  ...GOOD_FIXTURE_FILES,
  'design-system/src/screens/toolkit/sessions/Shared.stories.jsx': `
    export default {
      title: 'Screens/Toolkit/Shared parts/Sessions banner',
      component: () => null,
    };
  `,
};

test('a Shared part needs no Screen of its own, only a Screen in its area', () => {
  assert.deepEqual(checkFlowDrift(createFixture(SHARED_PART_FILES)), []);
  const { parts } = readShelves(createFixture(SHARED_PART_FILES));
  assert.equal(parts.find((p) => p.name === 'Sessions banner')?.shared, true);
  const orphaned = createFixture({
    ...SHARED_PART_FILES,
    'design-system/src/screens/login/shared/Banner.stories.jsx': `
      export default {
        title: 'Screens/Login/Shared parts/Login banner',
        component: () => null,
      };
    `,
  });
  const findings = checkFlowDrift(orphaned);
  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /Shared Part "Login banner" has no Screens in area "Login"/);
});

test('a story title is the one on the default export, not a title: in an args object above it', () => {
  const src = "const args = { title: '6 students in your group' };\nexport default {\n  title: 'Screens/Home/Home/Students card',\n  args,\n};\n";
  assert.equal(titleOf(src), 'Screens/Home/Home/Students card');
  assert.equal(titleOf("const meta = { title: 'Screens/A/B' };\nexport default meta;\n"), 'Screens/A/B');
});

test('the shelves and the flow-parts data count the same Parts', () => {
  const shelved = readShelves(REPO_ROOT).parts.map((p) => p.name).sort();
  const computed = Object.values(buildFlowParts(REPO_ROOT)).flatMap((area) => Object.values(area).map((part) => part.name)).sort();
  assert.deepEqual(shelved, computed);
});

test('the real repo passes flow drift check with zero findings', () => {
  const findings = checkFlowDrift(REPO_ROOT);
  assert.deepEqual(findings, []);
});
