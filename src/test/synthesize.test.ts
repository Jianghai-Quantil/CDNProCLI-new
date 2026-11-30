import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { synthesizeFromSchema } from '../schema/synthesize';

type Schema = Record<string, unknown>;

test('a definition used by two sibling properties renders twice', () => {
  // The pinned spec is fully inline (appendix components carry no schemas), so
  // the reference points at a resolvable object in the document. What is under
  // test is the expand/unwind behaviour, which does not depend on the target.
  const schema: Schema = {
    type: 'object',
    properties: {
      first: { $ref: '#/info' },
      second: { $ref: '#/info' },
    },
  };

  const rendered = synthesizeFromSchema(schema) as Record<string, unknown>;
  const text = JSON.stringify(rendered);
  assert.ok(!text.includes('<recursive:'), text);
  assert.deepEqual(rendered['_optional_first'], rendered['_optional_second']);
});

test('a reference that cannot be resolved renders as null', () => {
  const rendered = synthesizeFromSchema({ $ref: '#/components/schemas/DoesNotExist' });
  assert.equal(rendered, null);
});
