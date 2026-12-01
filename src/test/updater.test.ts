import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { isNewer } from '../cli/updater';

test('isNewer compares release versions', () => {
  assert.equal(isNewer('2.0.0', '2.0.1'), true);
  assert.equal(isNewer('2.0.1', '2.0.0'), false);
  assert.equal(isNewer('2.0.0', '2.0.0'), false);
  assert.equal(isNewer('2.0.0', '2.1.0'), true);
  assert.equal(isNewer('2.9.9', '3.0.0'), true);
  assert.equal(isNewer('v2.0.0', '2.0.1'), true);
  assert.equal(isNewer('2.0', '2.0.1'), true);
});

test('isNewer orders pre-releases by semver precedence', () => {
  // A release outranks any pre-release of the same version.
  assert.equal(isNewer('2.0.0-beta.1', '2.0.0'), true);
  assert.equal(isNewer('2.0.0', '2.0.0-beta.1'), false);

  // Numeric identifiers compare numerically, not as strings.
  assert.equal(isNewer('2.0.0-beta.2', '2.0.0-beta.10'), true);
  assert.equal(isNewer('2.0.0-beta.10', '2.0.0-beta.2'), false);

  // Fewer identifiers sorts first.
  assert.equal(isNewer('2.0.0-alpha', '2.0.0-alpha.1'), true);
  assert.equal(isNewer('2.0.0-alpha.1', '2.0.0-alpha'), false);

  // Numeric identifiers sort before alphanumeric ones.
  assert.equal(isNewer('2.0.0-1', '2.0.0-beta'), true);
  assert.equal(isNewer('2.0.0-beta', '2.0.0-1'), false);

  // Alphanumeric identifiers compare in ASCII order.
  assert.equal(isNewer('2.0.0-alpha', '2.0.0-beta'), true);

  // Build metadata is ignored.
  assert.equal(isNewer('2.0.0+build5', '2.0.0'), false);
});

test('isNewer compares numeric identifiers beyond the safe integer range', () => {
  // Both of these round to the same Number, so a Number() comparison calls them equal.
  assert.equal(isNewer('2.0.0-beta.9007199254740992', '2.0.0-beta.9007199254740993'), true);
  assert.equal(isNewer('2.0.0-beta.9007199254740993', '2.0.0-beta.9007199254740992'), false);

  // More digits is larger even when the shorter one is all nines.
  assert.equal(isNewer('2.0.0-beta.99999999999999999999', '2.0.0-beta.100000000000000000000'), true);
  assert.equal(isNewer('2.0.0-beta.100000000000000000000', '2.0.0-beta.99999999999999999999'), false);
});

test('isNewer compares version parts beyond the safe integer range', () => {
  assert.equal(isNewer('2.0.9007199254740992', '2.0.9007199254740993'), true);
  assert.equal(isNewer('2.0.9007199254740993', '2.0.9007199254740992'), false);
  assert.equal(isNewer('1.99999999999999999999.0', '1.100000000000000000000.0'), true);
});

test('isNewer treats leading zeros as insignificant and equal values as equal', () => {
  assert.equal(isNewer('2.0.0-beta.01', '2.0.0-beta.1'), false);
  assert.equal(isNewer('2.0.0-beta.1', '2.0.0-beta.01'), false);
  assert.equal(isNewer('2.0.0-beta.010', '2.0.0-beta.9'), false);
  assert.equal(isNewer('2.0.0-beta.9', '2.0.0-beta.010'), true);
  assert.equal(isNewer('2.00.0', '2.0.1'), true);
  assert.equal(isNewer('2.0.0', '2.0.0'), false);
});

test('isNewer keeps counting missing or non-numeric parts as zero', () => {
  assert.equal(isNewer('2', '2.0.1'), true);
  assert.equal(isNewer('2.x.0', '2.0.1'), true);
  assert.equal(isNewer('', '0.0.1'), true);
  assert.equal(isNewer('', ''), false);
});
