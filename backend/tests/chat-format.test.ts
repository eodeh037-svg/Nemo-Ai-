import assert from 'node:assert/strict';
import test from 'node:test';

import { formatChatReply } from '../src/modules/chat/formatReply.js';

test('removes markdown headings, bold, and stray markers', () => {
  const input = [
    '### Budget summary',
    '',
    '**Income:** NGN 300,000',
    'Your **savings target** is on track.',
  ].join('\n');

  const out = formatChatReply(input);
  assert.equal(
    out,
    ['Budget summary', '', 'Income: NGN 300,000', 'Your savings target is on track.'].join('\n'),
  );
});

test('converts markdown bullets to readable bullets and preserves numbers', () => {
  const input = [
    '- Spend less on food',
    '* Save NGN 50,000 monthly',
    '+ Keep emergency fund at 3 months',
    '-500 should not become a bullet',
    'A calculation: 2*3 is 6',
  ].join('\n');

  const out = formatChatReply(input);
  assert.match(out, /• Spend less on food/);
  assert.match(out, /• Save NGN 50,000 monthly/);
  assert.match(out, /• Keep emergency fund at 3 months/);
  assert.match(out, /-500 should not become a bullet/);
  assert.match(out, /2\*3 is 6/);
});

test('preserves paragraphs, spacing, currency, percentages and dates', () => {
  const input = [
    'You spent NGN 120,000 in March 2026.',
    '',
    'That is 40% of your income.',
    '',
    'Next step: set aside $50.25 on 2026-12-01.',
  ].join('\n');

  const out = formatChatReply(input);
  assert.equal(out, input);
});

test('normalizes excessive blank lines and trims', () => {
  const out = formatChatReply('\n\nHello\n\n\n\nWorld\n\n');
  assert.equal(out, 'Hello\n\nWorld');
});

test('returns empty string for empty or whitespace-only model output', () => {
  assert.equal(formatChatReply('   \n\n  '), '');
  assert.equal(formatChatReply(''), '');
});

test('falls back safely when content is only markdown markers', () => {
  const out = formatChatReply('### ** **');
  assert.equal(out, '');
});
