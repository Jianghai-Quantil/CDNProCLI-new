import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { parseIntegerOption } from '../cli/util';

test('parseIntegerOption accepts integer strings', () => {
  assert.equal(parseIntegerOption('3', '--property-version'), 3);
});

test('parseIntegerOption rejects non-integers', () => {
  assert.throws(
    () => parseIntegerOption('3.5', '--property-version'),
    /--property-version must be an integer/,
  );
  assert.throws(
    () => parseIntegerOption('abc', '--property-version'),
    /--property-version must be an integer/,
  );
});

test('parseIntegerOption rejects number syntax that is not a plain integer', () => {
  for (const value of ['1e3', '0x10', '', '   ', '3.0']) {
    assert.throws(
      () => parseIntegerOption(value, '--n'),
      /--n must be an integer/,
      JSON.stringify(value),
    );
  }
});

test('parseIntegerOption ignores surrounding whitespace and accepts a sign', () => {
  assert.equal(parseIntegerOption(' 5 ', '--n'), 5);
  assert.equal(parseIntegerOption('-3', '--n'), -3);
});

test('parseIntegerOption rejects integers outside the safe range', () => {
  assert.throws(
    () => parseIntegerOption('9007199254740993', '--n'),
    /--n must be an integer/,
  );
});

import { enrichWithLocationId } from '../cli/util';

function rawResponse(obj: unknown, location?: string | string[]) {
  return { obj, ctx: { _res: { headers: location === undefined ? {} : { location } } } };
}

test('enrichWithLocationId prefers the body id', () => {
  assert.deepEqual(enrichWithLocationId(rawResponse({ id: 'abc' }, '/cdn/x/zzz')), { id: 'abc' });
});

test('enrichWithLocationId takes the id from the Location header', () => {
  assert.equal(enrichWithLocationId(rawResponse(null, 'https://h/cdn/properties/p1'))['id'], 'p1');
  assert.equal(enrichWithLocationId(rawResponse({}, 'https://h/cdn/properties/p1/'))['id'], 'p1');
  assert.equal(enrichWithLocationId(rawResponse('', 'https://h/cdn/properties/p1?x=1'))['id'], 'p1');
  assert.equal(enrichWithLocationId(rawResponse({}, ['https://h/cdn/properties/p2']))['id'], 'p2');
});

test('enrichWithLocationId fails loudly when no id is available', () => {
  assert.throws(() => enrichWithLocationId(rawResponse({})), /no resource ID/);
  assert.throws(() => enrichWithLocationId(rawResponse({ id: '' }, '')), /no resource ID/);
});
