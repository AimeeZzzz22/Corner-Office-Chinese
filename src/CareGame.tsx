// The little care scenes (2-5 seconds each): pour the water, shake the food bag, scoop the litter, change the pee pad or
// the bedding, net the leaves out of the pond. Side view, pixel art from pet/care.png (tools/draw_pet_care.py) and the
// pet's side-on home sheet. Nothing can go wrong: too much water spills a little, too little and it still drinks it all.
import { useEffect, useRef, useState } from 'react';
import { t } from './lang';
import { Need, cleanKind, cleanName } from './pet';
import { petSprite } from './deskSlots';

const A = `${import.meta.env.BASE_URL}assets/`;
const FW = 96, FH = 64, K = 4;   // the room is 96x64 art pixels, drawn 4x
type R = Record<string, [number, number, number, number]>;
let atlasJson: R | null = null;
const loadJson = () => (atlasJson ? Promise.resolve(atlasJson) : fetch(`${A}pet/care.json`).then((r) => r.json()).then((j: R) => (atlasJson = j)));

type Mover = { name: string; x: number; y: number; tx: number; ty: number; t: number; then: () => void };
export default function CareGame({ pet, wear, kind, done, cancel, tap }: { pet: string; wear: string[]; kind: Need; done: () => void; cancel: () => void; tap: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const clean = cleanKind(pet);
  const [line, setLine] = useState(() => kind === 'water' ? t('Press and hold to pour. Let go at the dotted line.', '按住倒水，水位到虚线就松手。')
    : kind === 'food' ? t('Grab the bag and shake it up and down three times.', '抓住粮袋，上下摇三下。')
    : clean === 'litter' ? t('Tap each little clump to scoop it out.', '点一下小团，把它铲进垃圾桶。')
    : clean === 'pad' ? t('Tap the old pad to throw it away.', '点一下旧尿垫，扔进垃圾桶。')
    : clean === 'hay' ? t('Tap the old hay to throw it away.', '点一下旧干草，扔进垃圾桶。')
    : t('Tap each leaf to net it out.', '点一下落叶，用小网兜捞出来。'));
  const lineRef = useRef(setLine); lineRef.current = setLine;
  const doneRef = useRef(done); doneRef.current = done; const tapRef = useRef(tap); tapRef.current = tap;
  const input = useRef<{ down: boolean; x: number; y: number; taps: { x: number; y: number }[] }>({ down: false, x: 0, y: 0, taps: [] });

  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!; ctx.imageSmoothingEnabled = false;
    const atlas = new Image(); atlas.src = `${A}pet/care.png`;
    const sheet = new Image(); sheet.src = `${A}ob/pets/${pet}_home${petSprite(pet, wear).slice(pet.length)}.png`;
    let R: R | null = null; loadJson().then((j) => (R = j));
    const draw = (n: string, x: number, y: number, flip = false) => {
      const r = R?.[n]; if (!r || !atlas.complete) return;
      if (flip) { ctx.save(); ctx.translate(Math.round(x + r[2]) * K, 0); ctx.scale(-1, 1); ctx.drawImage(atlas, r[0], r[1], r[2], r[3], 0, Math.round(y) * K, r[2] * K, r[3] * K); ctx.restore(); }
      else ctx.drawImage(atlas, r[0], r[1], r[2], r[3], Math.round(x) * K, Math.round(y) * K, r[2] * K, r[3] * K);
    };
    const px = (x: number, y: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x) * K, Math.round(y) * K, w * K, h * K); };
    // the pet: x is its middle, feet on the floor at y 47; it faces right in the sheet
    const left = kind === 'clean' && clean !== 'pond';   // scooping and changing the bedding: it waits on the left, out of the way
    const P = { x: left ? 12 : 76, fr: 0, flip: !left, hop: 0 };
    const drawPet = () => {
      if (!sheet.complete || !sheet.naturalWidth) return;
      ctx.save(); ctx.translate(Math.round(P.x) * K, Math.round(47 - 18 - P.hop) * K); if (P.flip) ctx.scale(-1, 1);
      ctx.drawImage(sheet, P.fr * 24, 0, 24, 18, -12 * K, 0, 24 * K, 18 * K); ctx.restore();
    };
    const hearts: { x: number; y: number; t: number; pk: boolean }[] = [];
    const sparkles: { x: number; y: number; t: number }[] = [];
    const drops: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
    let movers: Mover[] = [];
    const move = (name: string, x: number, y: number, tx: number, ty: number, then = () => {}) => movers.push({ name, x, y, tx, ty, t: 0, then });

    // ---- the state of each scene
    let phase: 'play' | 'walk' | 'enjoy' | 'end' = 'play', ph = 0;   // ph: time in the phase
    let level = 0, pouring = false, said = '';                        // water
    let shakes = 0, lastDir = 0, swing = 0, swingY = 0, kib: { x: number; y: number; vy: number }[] = [], bagDir = 0, bagT = 0;   // food
    const clumps = [{ x: 32, on: true }, { x: 41, on: true }, { x: 49, on: true }];   // litter
    const leaves = [{ x: 33, y: 42, c: 's_leaf_o', on: true }, { x: 46, y: 45, c: 's_leaf_b', on: true }, { x: 56, y: 41, c: 's_leaf_g', on: true }];
    let binFull = 0, busy = false, step = 0; const queued: { x: number; y: number }[] = [];   // taps while something is still moving wait their turn
    const free = () => { busy = false; const q = queued.shift(); if (q) onTap(q.x, q.y); };                         // pad / hay: step 0 throw the old one, 1 put the new one in
    let netAt: { x: number; y: number } | null = null;
    const walkTo = (x: number) => { phase = 'walk'; ph = 0; (P as { to?: number }).to = x; };
    const finish = (msg?: string) => { if (msg) lineRef.current(msg); phase = 'enjoy'; ph = 0; for (let i = 0; i < 3; i++) hearts.push({ x: P.x - 4 + i * 4, y: 24 - i * 3, t: -i * 0.25, pk: i === 1 }); };

    const hit = (x: number, y: number, ax: number, ay: number, w: number, h: number) => x >= ax - 3 && x <= ax + w + 3 && y >= ay - 4 && y <= ay + h + 4;
    const onTap = (x: number, y: number) => {
      if (phase !== 'play') return;
      if (busy) { if (queued.length < 3) queued.push({ x, y }); return; }
      if (kind === 'food') { shakes++; bagDir = 1; bagT = 0.25; spill(); tapRef.current(); return; }
      if (kind !== 'clean') return;
      if (clean === 'litter') {
        const c = clumps.find((q) => q.on && hit(x, y, q.x, 40, 5, 4)) ?? clumps.find((q) => q.on && y > 30);
        if (!c) return; c.on = false; busy = true; tapRef.current();
        move('s_scoop', 30, 22, c.x - 6, 32, () => move('s_scoop', c.x - 6, 32, 62, 20, () => { binFull++; if (!clumps.some((q) => q.on)) { lineRef.current(t('All clean!', '干干净净！')); walkTo(41); } else free(); }));
      } else if (clean === 'pond') {
        const l = leaves.find((q) => q.on && hit(x, y, q.x, q.y, 5, 3)) ?? leaves.find((q) => q.on && y > 30);
        if (!l) return; l.on = false; busy = true; tapRef.current();
        move('s_net', 8, 22, l.x - 4, l.y - 9, () => move('s_net', l.x - 4, l.y - 9, 10, 20, () => { if (!leaves.some((q) => q.on)) { lineRef.current(t('The water is clear again!', '水清亮啦！')); walkTo(47); } else free(); }));
      } else {   // pad or hay: throw the old one away, then put the new one in
        const old = clean === 'pad' ? 's_pad_old' : 's_hay_clump', fresh = clean === 'pad' ? 's_pad_roll' : 's_hay_bundle';
        if (step === 0) {
          step = 1; busy = true; tapRef.current();
          move(old, clean === 'pad' ? 26 : 32, clean === 'pad' ? 43 : 30, 70, 22, () => { binFull = 2; free(); lineRef.current(clean === 'pad' ? t('Now tap the new pad to lay it down.', '再点一下新尿垫，把它铺好。') : t('Now tap the fresh hay to put it in the bed.', '再点一下新干草，放进窝里。')); });
        } else if (step === 1) {
          step = 2; busy = true; tapRef.current();
          move(fresh, 8, 14, clean === 'pad' ? 26 : 34, clean === 'pad' ? 40 : 30, () => { step = 3; lineRef.current(clean === 'pad' ? t('Fresh and dry!', '干干爽爽！') : t('Soft new hay!', '软软的新干草！')); walkTo(clean === 'pad' ? 41 : 47); });
        }
      }
    };
    const spill = () => { for (let i = 0; i < 4; i++) kib.push({ x: 48 + Math.random() * 6, y: 30 + Math.random() * 3, vy: 10 + Math.random() * 20 }); };

    let raf = 0, last = performance.now(), tt = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; tt += dt; ph += dt;
      const inp = input.current;
      while (inp.taps.length) { const q = inp.taps.shift()!; onTap(q.x, q.y); }
      // ---- update
      if (kind === 'water' && phase === 'play') {
        const was = pouring; pouring = inp.down;
        if (pouring) { level += dt / 1.6; if (!was) tapRef.current(); if (level > 1.12) for (let i = 0; i < 2; i++) drops.push({ x: Math.random() < 0.5 ? 37 : 58, y: 41, vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 20, t: 0 }); }
        else if (was && level > 0.12) {
          said = level > 1.1 ? t('A little spilled. No problem!', '洒出来一点，没关系！') : level >= 0.8 ? t('Just right!', '刚刚好！') : t('A bit short. It drinks it all anyway.', '少了一点，它还是喝光了。');
          lineRef.current(said); walkTo(56);
        }
      }
      if (kind === 'food' && phase === 'play') {
        if (inp.down) {   // a shake: the pointer goes up, then back down, at least a few pixels each way
          const dy = inp.y - swingY;
          if (Math.abs(dy) > 4) { const dir = Math.sign(dy); if (dir !== lastDir) { if (lastDir === -1 && dir === 1) { shakes++; spill(); tapRef.current(); } lastDir = dir; bagDir = dir; bagT = 0.2; } swingY = inp.y; }
          swing = Math.max(-4, Math.min(4, (inp.y - 24) / 4));
        } else { swing *= 0.8; lastDir = 0; swingY = inp.y; }
        bagT -= dt; if (bagT <= 0) bagDir = 0;
        if (shakes >= 3 && !kib.length) { lineRef.current(t('Full! Here it comes.', '装满啦，它凑过来吃了。')); walkTo(57); }
      }
      kib = kib.filter((k) => { k.vy += 160 * dt; k.y += k.vy * dt; return k.y < 40; });
      for (const m of movers) { m.t = Math.min(1, m.t + dt / 0.45); }
      const fin = movers.filter((m) => m.t >= 1); movers = movers.filter((m) => m.t < 1); fin.forEach((m) => m.then());
      if (phase === 'walk') {
        const to = (P as { to?: number }).to ?? P.x, d = to - P.x, v = 30 * dt;
        P.flip = d < 0; if (Math.abs(d) <= v) { P.x = to; finish(); } else P.x += Math.sign(d) * v;
        P.fr = 2 + (Math.floor(tt * 8) % 4);
      } else if (phase === 'enjoy') {
        P.flip = kind === 'water' || kind === 'food' ? true : P.flip;
        if (kind === 'clean') { P.hop = Math.abs(Math.sin(ph * 7)) * 3 * (ph < 1.2 ? 1 : 0); P.fr = 0; if (clean === 'pond' && Math.random() < 0.3) drops.push({ x: P.x + (Math.random() - 0.5) * 14, y: 42, vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 20, t: 0 }); }
        else P.fr = Math.floor(ph * 3) % 2 ? 6 : 0;   // dips its head to eat or drink
        if (kind === 'water') level = Math.max(0, level - dt / 2.2);
        if (ph > 1.9 && phase === 'enjoy') { phase = 'end'; doneRef.current(); }
      } else if (phase === 'play') { P.fr = Math.floor(tt * 0.6) % 5 === 0 && tt % 1.66 < 0.15 ? 1 : 0; }
      for (const h of hearts) h.t += dt;
      for (const d of drops) { d.t += dt; d.vy += 120 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
      while (drops.length && drops[0].t > 0.8) drops.shift();

      // ---- draw
      ctx.clearRect(0, 0, cv.width, cv.height);
      draw('s_room', 0, 0);
      // a little wall shelf for the tool waiting to be picked up (scoop, net, the fresh pad or hay)
      const shelf = (x: number, y: number, w: number) => { px(x, y, w, 2, '#b07a4c'); px(x, y + 2, w, 1, '#3b2f2a'); px(x + 2, y + 3, 1, 2, '#3b2f2a'); px(x + w - 3, y + 3, 1, 2, '#3b2f2a'); };
      if (kind === 'clean') { if (clean === 'litter') shelf(27, 35, 20); else if (clean === 'pond') shelf(5, 37, 20); else shelf(5, 21, clean === 'pad' ? 16 : 24); }
      if (kind === 'water') {
        draw(`s_bowl_w${Math.min(3, Math.floor(Math.min(1, level) * 3 + (level > 0.02 ? 0.01 : 0)))}`, 37, 39);
        if (phase === 'play') {
          draw(`s_pitcher${pouring ? 2 : 0}`, pouring ? 22 : 18, pouring ? 16 : 18);
          if (pouring) for (let yy = 26; yy < 41; yy++) { px(42 + (yy % 2), yy, 1, 1, '#78beeb'); px(43 - (yy % 2), yy, 1, 1, '#468ccd'); }
        }
        drawPet();
      }
      if (kind === 'food') {
        draw(`s_bowl_f${Math.min(3, shakes)}`, 37, 39);
        if (phase === 'play') draw(`s_bag${bagDir === 1 ? 2 : bagDir === -1 ? 1 : 0}`, 41, 12 + swing);
        for (const k of kib) { px(k.x, k.y, 1, 1, '#cd9632'); px(k.x + 1, k.y, 1, 1, '#f2c14e'); }
        drawPet();
      }
      if (kind === 'clean' && clean === 'litter') {
        draw('s_litter', 24, 38); for (const c of clumps) if (c.on) draw('s_clump', c.x, 40);
        draw(`s_bin${Math.min(3, binFull)}`, 66, 26);
        drawPet();
        const m = movers.find((q) => q.name === 's_scoop');
        if (m) { const x = m.x + (m.tx - m.x) * m.t, y = m.y + (m.ty - m.y) * m.t; draw('s_scoop', x, y); if (m.tx > 50) draw('s_clump', x + 1, y + 6); }
        else if (phase === 'play') draw('s_scoop', 30, 22);
      }
      if (kind === 'clean' && clean === 'pond') {
        draw(phase === 'play' ? 's_pond_dirty' : 's_pond_clean', 24, 38);
        for (const l of leaves) if (l.on) draw(l.c, l.x, l.y);
        drawPet();
        const m = movers.find((q) => q.name === 's_net');
        if (m) { netAt = { x: m.x + (m.tx - m.x) * m.t, y: m.y + (m.ty - m.y) * m.t }; draw('s_net', netAt.x, netAt.y); }
        else if (phase === 'play') draw('s_net', 8, 22);
      }
      if (kind === 'clean' && (clean === 'pad' || clean === 'hay')) {
        if (clean === 'hay') { draw('s_nest', 30, 36); if (step === 0) draw('s_hay_old', 32, 31); if (step >= 3) draw('s_hay_new', 32, 31); }
        else { if (step === 0) draw('s_pad_old', 26, 43); if (step >= 3) draw('s_pad_new', 26, 43); }
        draw(`s_bin${binFull}`, 72, 26);
        if (step <= 1 && !movers.length) draw(clean === 'pad' ? 's_pad_roll' : 's_hay_bundle', 8, 14);
        for (const m of movers) draw(m.name, m.x + (m.tx - m.x) * m.t, m.y + (m.ty - m.y) * m.t);
        drawPet();
        if (clean === 'hay' && step >= 3 && phase !== 'play') draw('s_hay_new', 32, 31);   // it burrows in: only the ears show
      }
      for (const d of drops) draw('s_drop', d.x, d.y);
      for (const h of hearts) if (h.t >= 0 && h.t < 1.4) { ctx.globalAlpha = Math.max(0, 1 - h.t / 1.4); draw(h.pk ? 's_heart_pk' : 's_heart', h.x, h.y - h.t * 10); ctx.globalAlpha = 1; }
      for (const s of sparkles) draw('s_sparkle', s.x, s.y);
      if (kind === 'water' && phase === 'play') {   // the target: the dotted line at the bowl's rim
        for (let x = 40; x < 56; x += 2) px(x, 41, 1, 1, '#468ccd');
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pet, wear, kind, clean]);

  const at = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * FW, y: ((e.clientY - r.top) / r.height) * FH }; };
  const title = kind === 'water' ? t('Water', '喂水') : kind === 'food' ? t('Food', '喂粮') : cleanName(pet);
  return (
    <div className="care-game card" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      <button className="pc-close" aria-label={t('Close', '关闭')} onClick={cancel}>✕</button>
      <div className="cg-title">{title}</div>
      <canvas ref={ref} width={FW * K} height={FH * K} className="cg-canvas"
        onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); const p = at(e); Object.assign(input.current, { down: true, ...p }); input.current.taps.push(p); }}
        onPointerMove={(e) => { const p = at(e); input.current.x = p.x; input.current.y = p.y; }}
        onPointerUp={() => { input.current.down = false; }} onPointerCancel={() => { input.current.down = false; }} />
      <p className="cg-line" aria-live="polite">{line}</p>
    </div>
  );
}
