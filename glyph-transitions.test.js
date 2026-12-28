import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDERS, GLYPHS, noise, cellAt, drawFrame } from './glyph-transitions.js';

const W = 220;
const H = 132;
function record(t, options) {
  const calls = [];
  const ctx = { clearRect: () => {}, fillRect: (...a) => calls.push(['rect', ...a]), fillText: (...a) => calls.push(['text', ...a]) };
  drawFrame(ctx, W, H, t, options);
  return calls;
}
const covered = (calls) => calls.filter((c) => c[0] === 'rect' && c[4] === 22).length;

test('orders go from 0 to 1 and never outside', () => {
  for (const [name, order] of Object.entries(ORDERS)) {
    const all = [];
    for (let y = 0; y < 7; y++) for (let x = 0; x < 11; x++) all.push(order(x, y, 11, 7));
    assert.equal(Math.min(...all), 0, name);
    assert.equal(Math.max(...all), 1, name);
    assert.ok(Number.isFinite(order(0, 0, 1, 1)), name);
  }
});

test('the page is clear at both ends and fully covered in the middle', () => {
  for (const order of Object.keys(ORDERS)) {
    assert.equal(record(0, { order }).length, 0);
    assert.equal(record(1, { order }).length, 0);
    assert.equal(covered(record(0.5, { order })), 60, order);
  }
});

test('the cover grows, then shrinks', () => {
  const at = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((t) => covered(record(t)));
  assert.deepEqual(at.slice(0, 5), [...at.slice(0, 5)].sort((a, b) => a - b));
  assert.deepEqual(at.slice(4), [...at.slice(4)].sort((a, b) => b - a));
});

test('the same time gives the same frame', () => {
  assert.deepEqual(record(0.37), record(0.37));
  assert.notDeepEqual(record(0.5, { frame: 1 }), record(0.5, { frame: 40 }));
});

test('characters come from the chosen set', () => {
  for (const glyphs of [...Object.values(GLYPHS), '🙂a']) {
    const set = new Set(Array.from(glyphs));
    for (let i = 0; i < 200; i++) assert.ok(set.has(cellAt(i, 3, 200, 9, 1, i, { glyphs }).glyph));
  }
});

test('right to left mirrors left to right', () => {
  assert.equal(ORDERS['columns-rtl'](0, 0, 10, 5), ORDERS.columns(9, 0, 10, 5));
  assert.equal(ORDERS['lines-rtl'](9, 2, 10, 5), ORDERS.lines(0, 2, 10, 5));
});

test('an unknown order says so; a function works', () => {
  assert.throws(() => record(0.3, { order: 'spiral' }), /Unknown order: spiral/);
  assert.equal(covered(record(0.5, { order: (x, y, w) => x / w })), 60);
});

test('noise stays between 0 and 1 and is spread out', () => {
  const v = Array.from({ length: 5000 }, (_, i) => noise(i % 71, i % 53, i));
  assert.ok(v.every((n) => n >= 0 && n < 1));
  const mean = v.reduce((a, b) => a + b) / v.length;
  assert.ok(mean > 0.45 && mean < 0.55, String(mean));
});
