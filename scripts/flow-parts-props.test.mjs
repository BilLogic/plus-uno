import assert from 'node:assert/strict';
import test from 'node:test';
import { buildFlowParts } from './lib/flow-parts.mjs';
import { checkPartPropDescriptions } from './generate-flow-parts.mjs';

test('buildFlowParts populates props with real type, default, required, and description', () => {
  const parts = buildFlowParts('.');
  const todayCard = parts.Home?.TodayCard;
  assert.ok(todayCard, 'Home.TodayCard part exists');
  assert.ok(Array.isArray(todayCard.props), 'TodayCard has props array');
  assert.ok(todayCard.props.length > 0, 'TodayCard has at least one prop');

  const statusProp = todayCard.props.find((p) => p.name === 'status');
  assert.ok(statusProp, 'TodayCard has status prop');
  assert.equal(statusProp.name, 'status');
  assert.equal(statusProp.type, 'enum');
  assert.deepEqual(statusProp.values, ['ready', 'loading', 'error']);
  assert.equal(statusProp.required, false);
  assert.match(statusProp.description, /Status of the session card/i);
});

test('checkPartPropDescriptions names any prop with no description', () => {
  const mockParts = {
    Flow: {
      MockPart: {
        source: 'design-system/src/flows/mock/MockPart.jsx',
        props: [
          { name: 'withDesc', description: 'Has description' },
          { name: 'withoutDesc', description: '' },
        ],
      },
    },
  };
  const missing = checkPartPropDescriptions(mockParts);
  assert.equal(missing.length, 1);
  assert.equal(missing[0].part, 'Flow.MockPart');
  assert.equal(missing[0].prop, 'withoutDesc');
  assert.match(missing[0].message, /Flow\.MockPart prop `withoutDesc` has no description/);
});
