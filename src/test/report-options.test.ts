import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { Command } from 'commander';
import { registerAllCommands } from '../cli/register-commands';
import { getMappings } from '../cli/option-map';

registerAllCommands(new Command());

function flags(resource: string, operation: string): string[] {
  const mappings = getMappings(resource, operation);
  assert.ok(mappings, `${resource}.${operation} is registered`);
  return mappings.map((m) => m.flag.split(' ')[0]);
}

function describe(resource: string, operation: string, flag: string): string {
  return getMappings(resource, operation)!.find((m) => m.flag.startsWith(flag + ' '))?.description ?? '';
}

test('L7 reports offer only the filters their spec declares', () => {
  for (const op of ['l7-volume', 'l7-bandwidth', 'l7-volume-summary', 'l7-bandwidth-summary']) {
    const f = flags('report', op);
    assert.ok(f.includes('--hostname'), op);
    assert.ok(f.includes('--property-hostname'), op);
    assert.ok(f.includes('--content-code'), op);
    assert.ok(!f.includes('--property'), `${op} must not offer --property`);
    assert.ok(!f.includes('--server-group'), `${op} must not offer --server-group`);
  }
});

test('avg-edge-rtt offers the filters its spec declares', () => {
  const f = flags('report', 'avg-edge-rtt');
  assert.ok(f.includes('--hostname'));
  assert.ok(f.includes('--property'));
  assert.ok(f.includes('--property-hostname'));
  assert.ok(f.includes('--report-range'));
  assert.ok(!f.includes('--server-group'), 'avg-edge-rtt must not offer --server-group');
});

test('--report-range follows the spec: every report that declares it offers it', () => {
  const withRange = [
    'edge-bandwidth', 'edge-volume', 'edge-upload-volume', 'edge-requests', 'edge-status-codes',
    'origin-volume', 'origin-requests', 'origin-status-codes', 'interm-volume', 'cpu-time',
    'avg-edge-rtt', 'origin-fast-route-requests', 'origin-fast-route-volume', 'l7-volume',
    'l7-bandwidth', 'edge-hostname-requests',
    'edge-bandwidth-summary', 'edge-volume-summary', 'edge-requests-summary', 'edge-status-summary',
    'origin-status-summary', 'cpu-summary', 'l7-volume-summary', 'l7-bandwidth-summary',
    'edge-hostname-requests-summary',
  ];
  for (const op of withRange) {
    assert.ok(flags('report', op).includes('--report-range'), `${op} offers --report-range`);
  }
});

test('report logs does not offer --report-range (its spec entry does not declare it)', () => {
  assert.ok(!flags('report', 'logs').includes('--report-range'));
});

test('--scheme help follows each endpoint\'s enum', () => {
  assert.doesNotMatch(describe('report', 'edge-volume-summary', '--scheme'), /\ball\b/);
  assert.match(describe('report', 'edge-requests-summary', '--scheme'), /http \| https \| all/);
});

test('--group-by help is derived from the endpoint spec', () => {
  assert.doesNotMatch(describe('report', 'edge-status-summary', '--group-by'), /legacyTypes/);
  assert.match(describe('report', 'edge-status-summary', '--group-by'), /up to 2/);
  assert.match(describe('report', 'l7-volume-summary', '--group-by'), /contentCodes/);
});

test('required query parameters are flagged required where the spec says so', () => {
  const required = (resource: string, operation: string, flag: string) =>
    getMappings(resource, operation)!.find((m) => m.flag.startsWith(flag + ' '))?.required === true;
  assert.ok(required('annotation', 'list', '--from'));
  assert.ok(required('annotation', 'list', '--to'));
  assert.ok(required('purge', 'summary', '--from'));
  assert.ok(required('purge', 'summary', '--to'));
  assert.ok(required('log-aggregation-point', 'summary', '--from'));
});
