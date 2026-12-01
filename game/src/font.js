// A 3x5 pixel font drawn with rectangles, so the HUD and screens share the world's pixel art. Text is cached.

const GLYPHS = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010',
  8: '111101111101111', 9: '111101111001110',
  '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', '!': '010010010000010',
  '?': '110001010000010', '-': '000000111000000', '+': '000010111010000', '/': '001001010100100',
  "'": '010010000000000', '(': '010100100100010', ')': '010001001001010', '%': '101001010100101',
  '#': '101111101111101', '>': '100010001010100', '<': '001010100010001', '=': '000111000111000',
  '*': '000101010101000', ' ': '000000000000000',
};

const cache = new Map();

/** Width in logical pixels of `text` at `scale`. */
export function textWidth(text, scale = 1) {
  return text.length === 0 ? 0 : (text.length * 4 - 1) * scale;
}

function renderText(text, color, scale, shadow) {
  const w = textWidth(text, scale) + (shadow ? scale : 0);
  const h = 5 * scale + (shadow ? scale : 0);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, w);
  canvas.height = h;
  const g = canvas.getContext('2d');
  const paint = (ox, oy, fill) => {
    g.fillStyle = fill;
    let x = 0;
    for (const ch of text.toUpperCase()) {
      const glyph = GLYPHS[ch] ?? GLYPHS['?'];
      for (let i = 0; i < 15; i++) {
        if (glyph[i] === '1') g.fillRect(ox + x + (i % 3) * scale, oy + Math.floor(i / 3) * scale, scale, scale);
      }
      x += 4 * scale;
    }
  };
  if (shadow) paint(scale, scale, shadow);
  paint(0, 0, color);
  return canvas;
}

/**
 * Draws `text` at (x,y) in logical pixels. align: 'left' | 'center' | 'right'.
 * shadow is a colour for a one-pixel drop shadow, or null.
 */
export function drawText(ctx, text, x, y, { color = '#f4ecd8', scale = 1, align = 'left', shadow = '#120d1c' } = {}) {
  const key = `${text}|${color}|${scale}|${shadow}`;
  let img = cache.get(key);
  if (!img) {
    if (cache.size > 400) cache.clear();
    img = renderText(String(text), color, scale, shadow);
    cache.set(key, img);
  }
  let dx = x;
  if (align === 'center') dx = x - Math.floor(textWidth(text, scale) / 2);
  else if (align === 'right') dx = x - textWidth(text, scale);
  ctx.drawImage(img, Math.round(dx), Math.round(y));
}
