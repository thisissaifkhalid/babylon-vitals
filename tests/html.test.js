import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, html } from '../src/ui/html.js';

/** Formatting may wrap template lines; markup between tags is what matters. */
const compact = (value) => String(value).replace(/>\s+</g, '><').trim();

test('interpolated text is escaped', () => {
  assert.equal(String(html`<b>${'<script>&'}</b>`), '<b>&lt;script&gt;&amp;</b>');
});

test('nested templates and arrays stay markup', () => {
  const items = ['a', 'b'].map((x) => html`<li>${x}</li>`);
  assert.equal(
    compact(
      html`<ul>
        ${items}
      </ul>`,
    ),
    '<ul><li>a</li><li>b</li></ul>',
  );
});

test('null, undefined and false render nothing; zero renders', () => {
  assert.equal(String(html`${null}${undefined}${false}${0}`), '0');
});

test('quotes are escaped for attributes', () => {
  assert.equal(escapeHtml(`"'`), '&quot;&#39;');
});
