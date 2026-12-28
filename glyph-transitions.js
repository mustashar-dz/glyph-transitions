// Page and scene transitions made of characters. No dependency.
// Every frame is a pure function of time: the same t always gives the same picture.

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Same number in, same number out, between 0 and 1. */
export function noise(a, b = 0, c = 0) {
  let h = (Math.imul(a + 1, 374761393) + Math.imul(b + 1, 668265263) + Math.imul(c + 1, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Order in which cells arrive: (column, row, columns, rows) → 0 first, 1 last. */
export const ORDERS = {
  // Written line by line, as text is typed.
  lines: (x, y, w, h) => (y * w + x) / Math.max(1, w * h - 1),
  // The same, from the right, for Arabic pages.
  'lines-rtl': (x, y, w, h) => (y * w + (w - 1 - x)) / Math.max(1, w * h - 1),
  columns: (x, y, w) => x / Math.max(1, w - 1),
  'columns-rtl': (x, y, w) => (w - 1 - x) / Math.max(1, w - 1),
  rise: (x, y, w, h) => (h - 1 - y) / Math.max(1, h - 1),
  diagonal: (x, y, w, h) => (x + y) / Math.max(1, w + h - 2),
  // Opens from the middle row towards the top and the bottom.
  shutter: (x, y, w, h) => Math.abs(y - (h - 1) / 2) / Math.max(0.5, (h - 1) / 2),
};

export const GLYPHS = {
  code: '{}[]()<>/=+*;:.01',
  digits: '0123456789',
  latin: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  arabic: 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي',
};

/**
 * State of one cell. `progress` goes from 0 (clear) to 1 (covered).
 * Returns null for an empty cell, or { level, glyph }: level 0 to 1 is how settled the cell is.
 */
export function cellAt(x, y, cols, rows, progress, tick, { order = 'lines', glyphs = GLYPHS.code, spread = 0.25 } = {}) {
  const rank = typeof order === 'function' ? order(x, y, cols, rows) : ORDERS[order](x, y, cols, rows);
  const level = clamp((progress * (1 + spread) - rank) / spread);
  if (level <= 0) return null;
  const chars = Array.from(glyphs);
  // Each cell changes on its own beat, so the surface stays alive without moving.
  const beat = Math.floor(tick / 3 + noise(x, y) * 8);
  return { level, glyph: chars[Math.floor(noise(x, y, beat) * chars.length)] };
}

/**
 * Draws one frame on a 2D context of `width` × `height` CSS pixels.
 * `t` runs from 0 to 1: the characters cover the page until 0.5, then leave it in the same order.
 */
export function drawFrame(ctx, width, height, t, options = {}) {
  const { cell = 22, color = '#f4f2ec', background = '#14150f', font = 'ui-monospace, Menlo, Consolas, monospace', frame = Math.round(t * 60) } = options;
  if (typeof (options.order ?? 'lines') === 'string' && !ORDERS[options.order ?? 'lines']) throw new Error(`Unknown order: ${options.order}`);
  ctx.clearRect(0, 0, width, height);
  if (t <= 0 || t >= 1) return;
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const leaving = t > 0.5;
  const progress = ease(clamp(leaving ? (t - 0.5) / 0.46 : t / 0.46));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(cell * 0.68)}px ${font}`;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const now = cellAt(x, y, cols, rows, progress, frame, options);
      const level = leaving ? 1 - (now ? now.level : 0) : now ? now.level : 0;
      if (level <= 0) continue;
      const glyph = now ? now.glyph : cellAt(x, y, cols, rows, 1, frame, options).glyph;
      const px = x * cell;
      const py = y * cell;
      // First the character alone, then its cell fills behind it.
      const fill = clamp((level - 0.45) / 0.55);
      if (fill > 0) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = background;
        const h = Math.ceil(cell * fill);
        ctx.fillRect(px, py + cell - h, cell, h);
      }
      ctx.globalAlpha = clamp(level * 2.2);
      ctx.fillStyle = fill > 0.5 ? color : background;
      ctx.fillText(glyph, px + cell / 2, py + cell / 2);
    }
  }
  ctx.globalAlpha = 1;
}

/**
 * Covers the page, runs `onCovered` while nothing under it is visible, then reveals the page.
 * If `onCovered` returns a promise, the cover stays until it settles.
 * People who asked their system for less motion get the change with no animation.
 */
export async function play({ onCovered, duration = 1400, container, zIndex = 9999, ...options } = {}) {
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    await onCovered?.();
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = `position:${container ? 'absolute' : 'fixed'};inset:0;width:100%;height:100%;z-index:${zIndex}`;
  (container || document.body).append(canvas);
  const ctx = canvas.getContext('2d');
  const run = (from, to, ms, until) =>
    new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        const p = clamp((now - start) / ms);
        const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
        const { clientWidth: w, clientHeight: h } = canvas;
        const [W, H] = [Math.round(w * ratio), Math.round(h * ratio)];
        if (canvas.width !== W || canvas.height !== H) [canvas.width, canvas.height] = [W, H];
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawFrame(ctx, w, h, from + (to - from) * p, { ...options, frame: Math.round(now / 16.7) });
        if (until ? until() : p >= 1) resolve();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  try {
    await run(0, 0.5, duration / 2);
    let settled = false;
    const work = Promise.resolve().then(() => onCovered?.());
    work.then(() => (settled = true), () => (settled = true));
    await run(0.5, 0.5, 1, () => settled);
    await work;
    await run(0.5, 1, duration / 2);
  } finally {
    canvas.remove();
  }
}
