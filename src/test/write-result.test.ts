import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { printCreateSuccess, printWriteResult, writeResultData } from '../cli/output';

function captureStdout(fn: () => void): string {
  const original = process.stdout.write;
  let out = '';
  process.stdout.write = ((chunk: unknown) => {
    out += String(chunk);
    return true;
  }) as typeof process.stdout.write;
  try {
    fn();
  } finally {
    process.stdout.write = original;
  }
  return out;
}

test('writeResultData wraps fields in the data/success envelope', () => {
  assert.equal(writeResultData(), '{"data":{"success":true}}');
  assert.equal(
    writeResultData({ propertyId: 'abc' }),
    '{"data":{"success":true,"propertyId":"abc"}}',
  );
});

test('printWriteResult emits the envelope when not a TTY', () => {
  const out = captureStdout(() =>
    printWriteResult({ propertyId: 'abc' }, 'json', 'ignored'));
  assert.equal(out, '{"data":{"success":true,"propertyId":"abc"}}\n');
});

test('printCreateSuccess emits the envelope when not a TTY', () => {
  const out = captureStdout(() =>
    printCreateSuccess('Property', 'propertyId', 'abc', 'json'));
  assert.equal(out, '{"data":{"success":true,"propertyId":"abc"}}\n');
});

function captureStreams(fn: () => void, { isTTY }: { isTTY: boolean }): { out: string; err: string } {
  const originalOut = process.stdout.write;
  const originalErr = process.stderr.write;
  const originalTTY = process.stdout.isTTY;
  let out = '';
  let err = '';
  process.stdout.write = ((chunk: unknown) => { out += String(chunk); return true; }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: unknown) => { err += String(chunk); return true; }) as typeof process.stderr.write;
  process.stdout.isTTY = isTTY;
  try {
    fn();
  } finally {
    process.stdout.write = originalOut;
    process.stderr.write = originalErr;
    process.stdout.isTTY = originalTTY;
  }
  return { out, err };
}

test('--output table prints the human message instead of the JSON envelope', () => {
  const { out, err } = captureStreams(
    () => printWriteResult({ propertyId: 'abc' }, 'table', 'Property abc updated.'),
    { isTTY: false },
  );
  assert.equal(out, '');
  assert.equal(err, 'Property abc updated.\n');
});

test('--output table without a human message still emits the envelope', () => {
  const { out, err } = captureStreams(
    () => printWriteResult({ propertyId: 'abc' }, 'table'),
    { isTTY: false },
  );
  assert.equal(out, '{"data":{"success":true,"propertyId":"abc"}}\n');
  assert.equal(err, '');
});

test('no format: human message on a TTY, envelope when piped', () => {
  const tty = captureStreams(
    () => printWriteResult({ propertyId: 'abc' }, undefined, 'Property abc updated.'),
    { isTTY: true },
  );
  assert.equal(tty.out, '');
  assert.equal(tty.err, 'Property abc updated.\n');

  const piped = captureStreams(
    () => printWriteResult({ propertyId: 'abc' }, undefined, 'ignored'),
    { isTTY: false },
  );
  assert.equal(piped.out, '{"data":{"success":true,"propertyId":"abc"}}\n');
  assert.equal(piped.err, '');
});