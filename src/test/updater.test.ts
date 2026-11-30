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
