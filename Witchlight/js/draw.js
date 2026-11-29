/* draw.js
   The pixel toolbox. The game is drawn at 384 x 216 and scaled up by whole
   numbers. Everything is drawn in code with palette colour names.
   P = current palette, c = canvas context currently being drawn to. */
const SCREEN_W = 384, SCREEN_H = 216;
let P = PALS.B, c = null;
function usePalette(name){ P = PALS[name]; }
function drawTo(ctx){ c = ctx; }

const px = (x, y, k) => { if (!k) return; c.fillStyle = P[k]; c.fillRect(x|0, y|0, 1, 1); };
const rect = (x, y, w, h, k) => { c.fillStyle = P[k]; c.fillRect(x, y, w, h); };
/* A repeatable "random" number from 0 to 1 for a pixel, used for texture. */
function hash(x, y, s){
  let n = (Math.imul(x,374761393) + Math.imul(y,668265263) + Math.imul(s,1442695041)) | 0;
  n = Math.imul(n ^ (n>>>13), 1274126177);
  return ((n ^ (n>>>16)) >>> 0) / 4294967296;
}

/* ---------- 3 x 5 pixel font, capitals only ---------- */
const FONT = {A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',
F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',
K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',
P:'110101110100100',Q:'010101101111011',R:'110101110101101',S:'011100010001110',T:'111010010010010',
U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',
Z:'111001010100111','0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110',
'4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010','8':'111101111101111',
'9':'111101111001110','/':'001001010100100',':':'000010000010000','.':'000000000000010','-':'000000111000000',
'+':'000010111010000','!':'010010010000010','%':'101001010100101',',':'000000000010100',"'":'010010000000000',
'?':'110001010000010','(':'010100100100010',')':'010001001001010','<':'001010100010001','>':'100010001010100',
'=':'000111000111000','*':'000101010101000','[':'110100100100110',']':'011001001001011'};
function text(s, x, y, k, scale = 1){
  c.fillStyle = P[k];
  for (const ch of String(s).toUpperCase()){
    const g = FONT[ch];
    if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') c.fillRect(x + (i%3)*scale, y + ((i/3)|0)*scale, scale, scale);
    x += 4 * scale;
  }
}
const textWidth = (s, scale = 1) => (String(s).length * 4 - 1) * scale;
const textCentre = (s, cx, y, k, scale = 1) => text(s, Math.round(cx - textWidth(s, scale) / 2), y, k, scale);
const textRight = (s, rx, y, k) => text(s, rx - textWidth(s), y, k);
/* Break a sentence into lines of at most n characters. */
function wrap(s, n){
  const lines = []; let line = '';
  for (const word of String(s).split(' ')){
    if (line && (line + ' ' + word).length > n){ lines.push(line); line = word; }
    else line = line ? line + ' ' + word : word;
  }
  if (line) lines.push(line);
  return lines;
}

/* ---------- sprites from rows of letters ---------- */
/* rows: strings where each letter is one pixel. map: letter -> palette name. */
function sprite(rows, map, x, y){
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++){ const k = map[r[i]]; if (k) px(x+i, y+j, k); } });
}

/* ---------- isometric block ---------- */
/* A box standing on a ground diamond centred at (cx, cy). hw = half width,
   H = height. top/left/right are functions that pick a colour per pixel. */
function block(cx, cy, hw, H, top, left, right){
  for (let x = -hw; x < hw; x++){
    const ax = x < 0 ? -x-1 : x, f = ax >> 1, yu = cy - hw/2 + f, yl = cy + hw/2 - 1 - f;
    for (let v = 0; v < H; v++) px(cx+x, yl-H+1+v, (x < 0 ? left : right)(ax, v, cx+x, yl-H+1+v));
    for (let y = yu-H; y <= yl-H; y++){
      const dy = y - (cy-H);
      const u = (x+.5)/32 + (dy+.5)/16, w = (dy+.5)/16 - (x+.5)/32;
      px(cx+x, y, top(u, w, cx+x, y, y === yl-H, x < 0));
    }
  }
}

/* ---------- baking ---------- */
/* Drawing pixel by pixel is slow, so each sprite is drawn once into its own
   small canvas ("baked") and then stamped every frame. The cache is keyed by
   palette, so day and night versions both stay ready.
   fn(wx, wy) draws the thing at world position (wx, wy); that point lands on
   (ax, ay) inside the w x h canvas and becomes the sprite's anchor. */
const bakeCache = new Map();
function bake(key, w, h, ax, ay, wx, wy, fn){
  const full = P.name + '|' + key;
  let s = bakeCache.get(full);
  if (s) return s;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'); ctx.translate(ax - wx, ay - wy);
  const prev = c; c = ctx; fn(wx, wy); c = prev;
  s = { cv, ax, ay }; bakeCache.set(full, s);
  return s;
}
/* Forget baked sprites whose key mentions this text (used for throwaway maps). */
function unbake(part){ for (const key of [...bakeCache.keys()]) if (key.includes(part)) bakeCache.delete(key); }
function stamp(s, x, y, flip){
  x = Math.round(x); y = Math.round(y);
  if (!flip){ c.drawImage(s.cv, x - s.ax, y - s.ay); return; }
  c.save(); c.translate(x + s.ax + 1, y - s.ay); c.scale(-1, 1); c.drawImage(s.cv, 0, 0); c.restore();
}

/* ---------- interface pieces: riveted iron with brass trim ---------- */
function frame(x, y, w, h, fill = 'u1'){
  rect(x,y,w,h,'k'); rect(x+1,y+1,w-2,h-2,'b1');
  rect(x+1,y+1,w-3,1,'b3'); rect(x+1,y+1,1,h-3,'b2'); rect(x+2,y+2,w-4,h-4,fill);
  px(x,y,'void'); px(x+w-1,y,'void'); px(x,y+h-1,'void'); px(x+w-1,y+h-1,'void');
}
function button(x, y, w, label, hot, disabled){
  frame(x, y, w, 13, hot ? 'u3' : 'u2'); rect(x+2, y+2, w-4, 1, hot ? 'c1' : 'u3');
  textCentre(label, x + w/2, y+4, disabled ? 'u3' : hot ? 'b3' : 'w');
}
function bar(x, y, w, frac, dark = 'h1', mid = 'h2', lit = 'h3'){
  rect(x,y,w,7,'k'); rect(x+1,y+1,w-2,5,dark);
  const f = Math.round((w-2) * clamp(frac, 0, 1));
  rect(x+1,y+1,f,5,mid); rect(x+1,y+1,f,1,lit);
  for (let i = x+8; i < x+w-1; i += 8) px(i, y+5, 'k');
}
function pips(x, y, n, full){
  for (let i = 0; i < n; i++){
    const X = x + i*6, on = i < full;
    rect(X,y,5,6,'k'); rect(X+1,y+1,3,4, on ? 'm2' : 'm1');
    if (on){ px(X+1,y+1,'m3'); px(X+2,y+1,'m3'); }
  }
}
/* Dark see-through sheet behind pop-up panels. */
function dim(){ for (let y = 0; y < SCREEN_H; y++) for (let x = (y&1); x < SCREEN_W; x += 2) px(x, y, 'void'); }
