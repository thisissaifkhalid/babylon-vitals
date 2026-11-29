import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countWord, formatMinutes, formatSigned, stepMarker } from '../src/ui/format.js';

test('formatMinutes switches to seconds below a minute', () => {
  assert.equal(formatMinutes(0.03), '2 s');
  assert.equal(formatMinutes(0.001), '1 s');
  assert.equal(formatMinutes(24), '24 min');
});

test('formatSigned uses a typographic minus', () => {
  assert.equal(formatSigned(-1.25, 1), '−1.3');
  assert.equal(formatSigned(0, 0), '+0');
});

test('countWord and stepMarker fall back to digits', () => {
  assert.equal(countWord(6), 'six');
  assert.equal(countWord(12), '12');
  assert.equal(stepMarker(0), '①');
  assert.equal(stepMarker(9), '10.');
});
