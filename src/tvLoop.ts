// The TV in the flat plays a looping night-city screensaver: an original scene in the spirit of a streaming box's idle
// animation (a magenta-and-blue city at night scrolling sideways, a diner, a cinema, cars, and a friendly giant
// peeking over the rooftops). Drawn smoothly in code, not pixel art, straight into the TV's screen rect.
const W = 200, H = 110;                      // scene units; scaled to the screen rect

function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// building rows are generated once and repeat every `span` units, so each layer wraps seamlessly
type Bldg = { x: number; w: number; h: number; c: string; lit: number[]; roof: number };
function row(seed: number, span: number, minH: number, maxH: number, cols: string[], litP: number): Bldg[] {
  const r = rng(seed), out: Bldg[] = []; let x = 0;
  while (x < span) {
    const w = Math.min(span - x, 12 + Math.floor(r() * 18)); const h = minH + r() * (maxH - minH);
    const lit: number[] = []; for (let i = 0; i < 80; i++) lit.push(r() < litP ? (r() < 0.25 ? 2 : 1) : 0);
    out.push({ x, w, h, c: cols[Math.floor(r() * cols.length)], lit, roof: Math.floor(r() * 4) });
    x += w + (r() < 0.3 ? 2 : 0);
  }
  return out;
}
const FAR = row(7, 260, 30, 62, ['#3b2470', '#33215f', '#432a7a'], 0.12);
const MID = row(21, 320, 22, 48, ['#5a2e86', '#4b2a7c', '#6a3492', '#3f3a8c'], 0.45);
const STARS = (() => { const r = rng(3); return Array.from({ length: 40 }, () => [r() * W, r() * 46, r() * 6.28, 0.4 + r() * 0.8]); })();

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rad: number) {
  c.beginPath(); c.roundRect(x, y, w, h, rad); c.fill();
}
function layer(c: CanvasRenderingContext2D, bs: Bldg[], span: number, off: number, base: number, t: number, windows: boolean) {
  for (let k = -1; k <= Math.ceil(W / span); k++) {
    for (const b of bs) {
      const x = b.x + k * span - (off % span); if (x > W || x + b.w < 0) continue;
      const top = base - b.h; c.fillStyle = b.c; c.fillRect(x, top, b.w, b.h);
      if (b.roof === 1) { c.fillRect(x + b.w / 2 - 0.5, top - 6, 1, 6); c.fillStyle = (Math.floor(t * 1.5) % 2) ? '#ff5d8f' : '#7a2a5a'; c.beginPath(); c.arc(x + b.w / 2, top - 6, 1, 0, 7); c.fill(); }
      if (b.roof === 2) { c.fillStyle = b.c; c.beginPath(); c.moveTo(x, top); c.lineTo(x + b.w / 2, top - 5); c.lineTo(x + b.w, top); c.fill(); }
      if (b.roof === 3) { c.fillStyle = '#2a1a4f'; c.fillRect(x + 2, top - 3, 4, 3); }
      const cols = Math.max(1, Math.floor((b.w - 3) / 4)), rows = Math.floor((b.h - 4) / (windows ? 5 : 6));
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const v = b.lit[(j * cols + i) % b.lit.length]; if (!v) continue;
        const flick = v === 2 && Math.sin(t * 2 + i + j * 3) > 0.6;
        c.fillStyle = flick ? '#5a3b7a' : v === 2 ? '#8fe8ff' : windows ? '#ffd27a' : '#c9a6ff';
        c.fillRect(x + 2 + i * 4, top + 3 + j * (windows ? 5 : 6), windows ? 2 : 1.4, windows ? 2.6 : 1.6);
      }
    }
  }
}
// the street: one repeating block of shops
const STREET = 300;
function shops(c: CanvasRenderingContext2D, off: number, t: number) {
  const base = 92;
  for (let k = -1; k <= 1; k++) {
    const o = k * STREET - (off % STREET);
    const at = (x: number) => x + o;
    // diner: rounded chrome front, red neon sign
    c.fillStyle = '#d8d4e8'; rr(c, at(4), base - 26, 46, 26, 3);
    c.fillStyle = '#7fe6ff'; for (let i = 0; i < 5; i++) c.fillRect(at(8 + i * 8), base - 18, 6, 8);
    c.fillStyle = '#ff4f6a'; c.fillRect(at(4), base - 6, 46, 2);
    const on = Math.sin(t * 3) > -0.7; c.fillStyle = on ? '#ff3d6e' : '#7a2440'; rr(c, at(12), base - 34, 30, 7, 3);
    c.fillStyle = on ? '#ffe3ec' : '#b97a90'; c.font = 'bold 5px sans-serif'; c.textAlign = 'center'; c.fillText('DINER', at(27), base - 28.6);
    // cinema: marquee with chasing bulbs
    c.fillStyle = '#3a2c6e'; c.fillRect(at(58), base - 40, 44, 40);
    c.fillStyle = '#f2c14e'; c.fillRect(at(54), base - 30, 52, 9);
    for (let i = 0; i < 13; i++) { c.fillStyle = (i + Math.floor(t * 6)) % 3 === 0 ? '#fff7c2' : '#a8741e'; c.beginPath(); c.arc(at(56 + i * 4), base - 21.5, 0.8, 0, 7); c.fill(); }
    c.fillStyle = '#3a2c6e'; c.font = 'bold 5px sans-serif'; c.fillText('CINEMA', at(80), base - 23.5);
    c.fillStyle = '#1d1640'; c.fillRect(at(66), base - 16, 28, 16); c.fillStyle = '#ffd27a'; c.fillRect(at(70), base - 13, 8, 10); c.fillRect(at(82), base - 13, 8, 10);
    // donut shop with a giant donut on the roof
    c.fillStyle = '#ff9ec2'; c.fillRect(at(110), base - 22, 36, 22);
    c.fillStyle = '#ffe0ec'; c.fillRect(at(114), base - 15, 28, 9);
    c.save(); c.translate(at(128), base - 30); c.rotate(Math.sin(t) * 0.15);
    c.fillStyle = '#e9a05c'; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill(); c.fillStyle = '#ff6fb1'; c.beginPath(); c.arc(0, -0.5, 6, 0, 7); c.fill();
    c.fillStyle = '#ff9ec2'; c.beginPath(); c.arc(0, 0, 2.4, 0, 7); c.fill(); c.restore();
    // laundromat, flower shop, and a tall billboard building
    c.fillStyle = '#4f7bd8'; c.fillRect(at(152), base - 24, 30, 24);
    c.fillStyle = '#dfe8ff'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(at(158 + i * 9), base - 12, 3, 0, 7); c.fill(); }
    c.fillStyle = '#4f7bd8'; for (let i = 0; i < 3; i++) { c.save(); c.translate(at(158 + i * 9), base - 12); c.rotate(t * 4 + i); c.fillRect(-1.6, -0.4, 3.2, 0.8); c.restore(); }
    c.fillStyle = '#2f8f6a'; c.fillRect(at(188), base - 20, 30, 20);
    for (let i = 0; i < 6; i++) { c.fillStyle = ['#ff6f91', '#ffd166', '#c792ff'][i % 3]; c.beginPath(); c.arc(at(192 + i * 4.5), base - 4, 1.8, 0, 7); c.fill(); }
    c.fillStyle = '#2a1f55'; c.fillRect(at(226), base - 54, 40, 54);
    const hue = (t * 40) % 360; c.fillStyle = `hsl(${hue}, 85%, 62%)`; rr(c, at(230), base - 50, 32, 16, 2);
    c.fillStyle = '#ffffff'; c.beginPath(); const hx = at(246), hy = base - 42;                 // a heart on the billboard
    c.moveTo(hx, hy + 4); c.bezierCurveTo(hx - 7, hy - 1, hx - 3, hy - 6, hx, hy - 2); c.bezierCurveTo(hx + 3, hy - 6, hx + 7, hy - 1, hx, hy + 4); c.fill();
    c.fillStyle = '#ffd27a'; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) if ((i * 7 + j * 3) % 4) c.fillRect(at(230 + i * 5.5), base - 30 + j * 6, 2, 3);
    // street lamps
    for (const lx of [52, 106, 148, 222, 290]) {
      c.fillStyle = '#1b1535'; c.fillRect(at(lx), base - 22, 1.2, 22); c.fillRect(at(lx) - 2, base - 22, 4, 1.4);
      const g = c.createRadialGradient(at(lx), base - 20, 0, at(lx), base - 20, 10); g.addColorStop(0, 'rgba(255,220,150,.55)'); g.addColorStop(1, 'rgba(255,220,150,0)');
      c.fillStyle = g; c.beginPath(); c.arc(at(lx), base - 20, 10, 0, 7); c.fill();
    }
  }
}
function car(c: CanvasRenderingContext2D, x: number, y: number, col: string, dir: number) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  c.fillStyle = col; rr(c, -9, -4, 18, 4.5, 2); rr(c, -5, -7.5, 10, 4.5, 2);
  c.fillStyle = '#bfe9ff'; c.fillRect(-3.5, -6.6, 3, 2.6); c.fillRect(0.5, -6.6, 3, 2.6);
  c.fillStyle = '#16122c'; c.beginPath(); c.arc(-5, 0.5, 1.8, 0, 7); c.arc(5, 0.5, 1.8, 0, 7); c.fill();
  c.fillStyle = '#fff2b0'; c.fillRect(8.4, -3, 1.2, 1.4); c.fillStyle = '#ff4060'; c.fillRect(-9.6, -3, 1, 1.4);
  const g = c.createLinearGradient(9, 0, 22, 0); g.addColorStop(0, 'rgba(255,240,170,.45)'); g.addColorStop(1, 'rgba(255,240,170,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(9, -3); c.lineTo(22, -5); c.lineTo(22, 0); c.closePath(); c.fill();
  c.restore();
}
// a friendly giant (round, furry, one big eye) rises behind the rooftops now and then, looks around, waves, sinks back
function giant(c: CanvasRenderingContext2D, t: number) {
  const cycle = 24, p = (t % cycle) / cycle; if (p > 0.45) return;
  const rise = Math.sin(Math.min(1, p / 0.45) * Math.PI), x = 140 - p * 30, y = 72 - rise * 34;
  c.fillStyle = '#7b5cff'; c.beginPath(); c.ellipse(x, y, 16, 18, 0, 0, 7); c.fill();
  for (let i = 0; i < 10; i++) { const a = Math.PI + (i / 9) * Math.PI; c.beginPath(); c.arc(x + Math.cos(a) * 15, y + Math.sin(a) * 17, 2.4, 0, 7); c.fill(); }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - 6, 6, 0, 7); c.fill();
  const look = Math.sin(t * 1.3) * 2.2; c.fillStyle = '#1b1240'; c.beginPath(); c.arc(x + look, y - 5.5, 3, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x + look + 1, y - 6.8, 1, 0, 7); c.fill();
  c.fillStyle = '#ff8fc8'; c.beginPath(); c.ellipse(x - 8, y + 1, 2.4, 1.4, 0, 0, 7); c.ellipse(x + 8, y + 1, 2.4, 1.4, 0, 0, 7); c.fill();
  c.strokeStyle = '#1b1240'; c.lineWidth = 0.9; c.beginPath(); c.arc(x, y + 2, 3, 0.2, Math.PI - 0.2); c.stroke();
  const wave = Math.sin(t * 6) * 0.5; c.fillStyle = '#7b5cff'; c.save(); c.translate(x + 14, y - 2); c.rotate(-0.9 + wave); rr(c, -2, -12, 4.5, 12, 2.2); c.restore();
}
export function drawTvLoop(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.translate(x, y); c.scale(w / W, h / H); c.imageSmoothingEnabled = true;
  const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1d0f45'); sky.addColorStop(0.5, '#5b2479'); sky.addColorStop(0.8, '#b0407f'); sky.addColorStop(1, '#ff7aa2');
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  for (const [sx, sy, ph, s] of STARS) { c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * s + ph)); c.fillStyle = '#fff'; c.fillRect(sx, sy, 0.9, 0.9); }
  c.globalAlpha = 1;
  c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(160, 18, 8, 0, 7); c.fill(); c.fillStyle = '#5b2479'; c.globalAlpha = 0.25; c.beginPath(); c.arc(163, 16, 7, 0, 7); c.fill(); c.globalAlpha = 1;
  const bx = ((t * 9) % 320) - 60; c.fillStyle = '#d6c8ff'; c.beginPath(); c.ellipse(bx, 26, 12, 4.5, 0, 0, 7); c.fill();   // a blimp drifting by
  c.fillStyle = '#ff6fb1'; c.fillRect(bx - 3, 29.5, 6, 2); c.fillStyle = (Math.floor(t * 2) % 2) ? '#7fe6ff' : '#ffd27a'; c.fillRect(bx - 8, 25, 16, 1.2);
  layer(c, FAR, 260, t * 4, 80, t, false);
  giant(c, t);
  layer(c, MID, 320, t * 9, 86, t, true);
  shops(c, t * 18, t);
  c.fillStyle = '#2a2350'; c.fillRect(0, 92, W, 3);                                     // kerb
  c.fillStyle = '#17132e'; c.fillRect(0, 95, W, 15);                                    // road
  c.fillStyle = '#f2c14e'; for (let i = -1; i < 12; i++) c.fillRect(i * 20 - ((t * 30) % 20), 102, 9, 1);
  car(c, ((t * 34) % 280) - 40, 100, '#ff5d8f', 1);
  car(c, 240 - ((t * 26 + 120) % 280), 107, '#4fd1c5', -1);
  car(c, ((t * 22 + 150) % 280) - 40, 100, '#ffd166', 1);
  const glare = c.createLinearGradient(0, 0, W, H); glare.addColorStop(0, 'rgba(255,255,255,.10)'); glare.addColorStop(0.35, 'rgba(255,255,255,0)'); c.fillStyle = glare; c.fillRect(0, 0, W, H);
  c.restore();
}
