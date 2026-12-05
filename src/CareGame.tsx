// The little care scenes (2-5 seconds each): pour the water, shake the food bag, scoop the litter, change the pee pad or
// the bedding, net the leaves out of the pond. A 3/4 view room that matches where you are (the office; at home the
// kitchen for food and water, the bathroom for cleaning, the bedroom for a hay bed), pixel art from pet/care.png
// (tools/draw_pet_care.py) and the pet's side-on home sheet (13-14: head down, eating). Nothing can go wrong: too much
// water spills a little, too little and it still drinks it all.
import { useEffect, useRef, useState } from 'react';
import { t } from './lang';
import { Need, cleanKind, cleanName } from './pet';
import { petSprite } from './deskSlots';
import { careArt, drawCare } from './careArt';

const A = `${import.meta.env.BASE_URL}assets/`;
const FW = 96, FH = 60, K = 4;   // the room is 96x60 art pixels, drawn 4x
export type CarePlace = 'office' | 'home';
type Mover = { name: string; x: number; y: number; tx: number; ty: number; t: number; dur: number; then: () => void };

export default function CareGame({ pet, wear, kind, place, done, cancel, tap }: { pet: string; wear: string[]; kind: Need; place: CarePlace; done: () => void; cancel: () => void; tap: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const clean = cleanKind(pet);
  const [line, setLine] = useState(() => kind === 'water' ? t('Press and hold to pour. Let go when the rim lights up.', '按住倒水，碗沿发亮就松手。')
    : kind === 'food' ? t('Grab the bag and shake it up and down three times.', '抓住粮袋，上下摇三下。')
    : clean === 'litter' ? t('Tap each little clump to scoop it out.', '点一下小团，把它铲进垃圾桶。')
    : clean === 'pad' ? t('Tap the old pad to throw it away.', '点一下旧尿垫，扔进垃圾桶。')
    : clean === 'hay' ? t('Tap the old hay to throw it away.', '点一下旧干草，扔进垃圾桶。')
    : t('Tap each leaf to net it out.', '点一下落叶，用小网兜捞出来。'));
  const [prog, setProg] = useState<[number, number] | null>(null);   // steps done / of, shown beside the title (not over the scene)
  const lineRef = useRef(setLine); lineRef.current = setLine; const progRef = useRef(setProg); progRef.current = setProg;
  const doneRef = useRef(done); doneRef.current = done; const tapRef = useRef(tap); tapRef.current = tap;
  const input = useRef<{ down: boolean; x: number; y: number; taps: { x: number; y: number }[] }>({ down: false, x: 0, y: 0, taps: [] });

  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!; ctx.imageSmoothingEnabled = false;
    const sheet = new Image(); sheet.src = `${A}ob/pets/${pet}_home${petSprite(pet, wear).slice(pet.length)}.png`;
    const room = place === 'office' ? 'office' : kind !== 'clean' ? 'kitchen' : clean === 'hay' ? 'bed' : 'bath';
    const draw = (n: string, x: number, y: number) => drawCare(ctx, n, x, y, K);
    const px = (x: number, y: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x) * K, Math.round(y) * K, w * K, h * K); };
    const alpha = (a: number, f: () => void) => { ctx.globalAlpha = Math.max(0, Math.min(1, a)); f(); ctx.globalAlpha = 1; };

    // ---- the pet: x is its middle, feet on row `ground`; the sheet faces right
    const left = kind === 'clean' && clean !== 'pond';           // cleaning: it waits on the left, out of the way
    const P = { x: left ? 12 : 80, ground: left ? 57 : 56, fr: 0, flip: !left, hop: 0 };
    const drawPet = () => {
      if (!sheet.complete || !sheet.naturalWidth) return;
      const x = Math.round(P.x), y = Math.round(P.ground - P.hop);
      ctx.fillStyle = 'rgba(60,36,20,.18)'; ctx.beginPath(); ctx.ellipse(x * K, P.ground * K, 9 * K, 2 * K, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(x * K, (y - 18) * K); if (P.flip) ctx.scale(-1, 1);
      ctx.drawImage(sheet, P.fr * 24, 0, 24, 18, -12 * K, 0, 24 * K, 18 * K); ctx.restore();
    };
    const pops: { name: string; x: number; y: number; t: number }[] = [];       // hearts, "+2", sparkles floating up
    const drops: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
    let kib: { x: number; y: number; vx: number; vy: number }[] = [];
    let movers: Mover[] = [];
    const move = (name: string, x: number, y: number, tx: number, ty: number, then = () => {}, dur = 0.42) => movers.push({ name, x, y, tx, ty, t: 0, dur, then });
    const at = (m: Mover) => { const e = 1 - (1 - m.t) ** 2; return [m.x + (m.tx - m.x) * e, m.y + (m.ty - m.y) * e - Math.sin(m.t * Math.PI) * 6] as const; };

    // ---- each scene's state
    let phase: 'play' | 'walk' | 'enjoy' | 'end' = 'play', ph = 0, to = P.x;
    let level = 0, pouring = false;                                                       // water
    let shakes = 0, lastDir = 0, swingY = 0, bagPose = 0, bagT = 0, bagY = 0;            // food
    const clumps = [{ x: 35, on: true }, { x: 45, on: true }, { x: 55, on: true }];         // litter
    const leaves = [{ x: 29, y: 45, c: 'c_leaf_o', on: true }, { x: 41, y: 47, c: 'c_leaf_b', on: true }, { x: 53, y: 44, c: 'c_leaf_g', on: true }];
    let binFull = 0, busy = false, step = 0, got = 0; const queued: { x: number; y: number }[] = [];
    const free = () => { busy = false; const q = queued.shift(); if (q) onTap(q.x, q.y); };
    const walkTo = (x: number) => { phase = 'walk'; ph = 0; to = x; };
    const cheer = (plus: string) => {
      phase = 'enjoy'; ph = 0;
      pops.push({ name: 'c_heart', x: P.x - 6, y: P.ground - 26, t: 0 }, { name: 'c_heart_pk', x: P.x + 1, y: P.ground - 30, t: -0.25 }, { name: plus, x: P.x + 6, y: P.ground - 24, t: -0.1 });
    };
    const sparkle = (x: number, y: number, d = 0) => pops.push({ name: 'c_sparkle', x, y, t: -d });

    const onTap = (x: number, y: number) => {
      if (phase !== 'play') return;
      if (busy) { if (queued.length < 3) queued.push({ x, y }); return; }
      if (kind === 'food') { shake(); return; }
      if (kind !== 'clean') return;
      if (clean === 'litter') {
        const c = clumps.find((q) => q.on && Math.abs(x - q.x - 2) < 7 && Math.abs(y - 43) < 8) ?? clumps.find((q) => q.on); if (!c) return;
        c.on = false; busy = true; tapRef.current();
        move('c_scoop', 30, 8, c.x - 4, 32, () => move('c_scoop_carry', c.x - 4, 32, 72, 18, () => { binFull = Math.min(3, binFull + 1); got++;
          if (!clumps.some((q) => q.on)) { lineRef.current(t('All clean!', '干干净净！')); sparkle(36, 44); sparkle(52, 42, 0.2); sparkle(64, 45, 0.4); walkTo(48); } else free(); }), 0.3);
      } else if (clean === 'pond') {
        const l = leaves.find((q) => q.on && Math.abs(x - q.x - 2) < 7 && Math.abs(y - q.y) < 7) ?? leaves.find((q) => q.on); if (!l) return;
        l.on = false; busy = true; tapRef.current();
        move('c_net', 32, 6, l.x - 3, l.y - 10, () => move('c_net_carry', l.x - 3, l.y - 10, 4, 22, () => { binFull = Math.min(3, binFull + 1); got++;
          if (!leaves.some((q) => q.on)) { lineRef.current(t('The water is clear again!', '水清亮啦！')); sparkle(30, 45); sparkle(46, 44, 0.2); walkTo(44); } else free(); }), 0.3);
      } else {   // pad or hay: throw the old one away, then put the fresh one in
        if (step === 0) {
          step = 1; busy = true; tapRef.current();
          move(clean === 'pad' ? 'c_pad_wad' : 'c_hay_clump', clean === 'pad' ? 40 : 38, clean === 'pad' ? 48 : 38, 77, 30, () => { binFull = 2; got = 1;
            lineRef.current(clean === 'pad' ? t('Now tap the new pad to lay it down.', '再点一下新尿垫，把它铺好。') : t('Now tap the fresh hay to put it in.', '再点一下新干草，放进窝里。')); free(); });
        } else if (step === 1) {
          step = 2; busy = true; tapRef.current();
          move(clean === 'pad' ? 'c_pad_roll' : 'c_hay_bundle', clean === 'pad' ? 33 : 31, 16, 38, clean === 'pad' ? 47 : 38, () => { step = 3; got = 2;
            lineRef.current(clean === 'pad' ? t('Fresh and dry!', '干干爽爽！') : t('Soft new hay!', '软软的新干草！')); sparkle(36, 46); sparkle(56, 45, 0.2); walkTo(clean === 'pad' ? 44 : 46); }, 0.5);
        }
      }
    };
    const shake = () => {   // one shake of the food bag: a handful of kibble falls into the bowl
      if (shakes >= 3) return; shakes++; bagPose = 1; bagT = 0.22; tapRef.current();
      for (let i = 0; i < 6; i++) kib.push({ x: 44 + Math.random() * 4, y: 27, vx: (Math.random() - 0.3) * 10, vy: -5 - Math.random() * 15 });
      if (shakes >= 3) setTimeout(() => { if (phase === 'play') { lineRef.current(t('Full! Here it comes.', '装满啦，它凑过来吃了。')); walkTo(57); } }, 650);
    };

    let raf = 0, last = performance.now(), tt = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; tt += dt; ph += dt;
      const inp = input.current;
      while (inp.taps.length) { const q = inp.taps.shift()!; onTap(q.x, q.y); }
      if (!careArt()) { raf = requestAnimationFrame(loop); return; }
      // ---- update
      if (kind === 'water' && phase === 'play') {
        const was = pouring; pouring = inp.down;
        if (pouring) {
          level += dt / 1.7; if (!was) tapRef.current();
          if (level > 1.1 && Math.random() < 0.5) drops.push({ x: 10 + Math.random() * 16, y: 45, vx: (Math.random() - 0.5) * 30, vy: -18 - Math.random() * 14, t: 0 });
        } else if (was && level > 0.1) {
          lineRef.current(level > 1.1 ? t('A little spilled. No problem!', '洒出来一点，没关系！') : level >= 0.78 ? t('Just right!', '刚刚好！') : t('A bit short. It drinks it all anyway.', '少了一点，它还是喝光了。'));
          walkTo(26);
        }
      }
      if (kind === 'food' && phase === 'play') {
        if (inp.down) {   // swinging the bag: up, then back down, a few pixels each way, is one shake
          const dy = inp.y - swingY;
          if (Math.abs(dy) > 3) { const dir = Math.sign(dy); if (dir !== lastDir) { if (lastDir === -1 && dir === 1) shake(); else { bagPose = -1; bagT = 0.2; } lastDir = dir; } swingY = inp.y; }
          bagY = Math.max(-5, Math.min(5, (inp.y - 20) / 3));
        } else { bagY *= 0.8; lastDir = 0; swingY = inp.y; }
        bagT -= dt; if (bagT <= 0) bagPose = 0;
      }
      kib = kib.filter((k) => { k.vy += 140 * dt; k.x += k.vx * dt + (49 - k.x) * dt * 2; k.y += k.vy * dt; return k.y < 46; });
      for (const m of movers) m.t = Math.min(1, m.t + dt / m.dur);
      const fin = movers.filter((m) => m.t >= 1); movers = movers.filter((m) => m.t < 1); fin.forEach((m) => m.then());
      if (phase === 'walk') {
        const d = to - P.x, v = 32 * dt; P.flip = d < 0;
        if (Math.abs(d) <= v) {
          P.x = to;
          if (kind === 'water' || kind === 'food') P.flip = true;
          if (kind === 'clean' && (clean === 'litter' || clean === 'hay')) P.ground = clean === 'hay' ? 47 : 46;   // hops in
          if (kind === 'clean' && clean === 'pond') P.ground = 50;
          cheer(kind === 'clean' ? 'c_plus3' : 'c_plus2');
        } else P.x += Math.sign(d) * v;
        P.fr = 2 + (Math.floor(tt * 8) % 4);
      } else if (phase === 'enjoy') {
        if (kind === 'water' || kind === 'food') { P.fr = 13 + (Math.floor(ph * 3) % 2); if (kind === 'water') level = Math.max(0.15, level - dt / 3); }
        else {
          P.fr = 0; P.hop = ph < 1.2 ? Math.abs(Math.sin(ph * 7)) * 3 : 0;
          if (ph > 0.4 && ph < 1.2) P.flip = Math.floor(ph * 5) % 2 === 0;   // turns round, happy
          if (clean === 'pond' && Math.random() < 0.35) drops.push({ x: P.x + (Math.random() - 0.5) * 16, y: 47, vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 20, t: 0 });
        }
        if (ph > 2.1) { phase = 'end'; doneRef.current(); }
      } else if (phase === 'play') P.fr = (tt % 3.2) < 0.15 ? 1 : 0;
      for (const p of pops) p.t += dt;
      for (const d of drops) { d.t += dt; d.vy += 120 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
      while (drops.length && drops[0].t > 0.7) drops.shift();

      // ---- draw
      ctx.clearRect(0, 0, cv.width, cv.height);
      draw(`c_room_${room}`, 0, 0);
      const pulse = 0.55 + 0.45 * Math.sin(tt * 5);
      let shown = '';
      const dots = (n: number, of: number) => { const k = `${n}/${of}`; if (k !== shown) { shown = k; progRef.current([n, of]); } };
      // the thing to tap next: a soft ring round it that pulses (it never covers the thing itself)
      const ring = (x: number, y: number, w: number, h: number) => alpha(pulse, () => { const c = '#fff1a0'; px(x - 2, y - 2, w + 4, 1, c); px(x - 2, y + h + 1, w + 4, 1, c); px(x - 2, y - 1, 1, h + 2, c); px(x + w + 1, y - 1, 1, h + 2, c); });
      if (kind === 'water' || kind === 'food') {
        draw('c_mat', 5, 47);   // one long mat; the bowls stand apart so it can reach each
        draw(`c_bowl_w${Math.min(6, Math.round((kind === 'water' ? level : 0.9) * 6))}`, 9, 44);
        draw(`c_bowl_f${kind === 'food' ? Math.min(6, shakes * 2) : 0}`, 40, 44);
        if (kind === 'water' && phase === 'play') {
          if (level >= 0.78 && level <= 1.1) draw('c_bowl_glow', 9, 44);
          if (pouring) {
            draw('c_jug_pour', 3, 19);
            for (let i = 0; i <= 12; i++) { const k = i / 12, sx = 18 + 0 * k, sy = 25 + 20 * k * k; px(sx, sy, 1, 1, (i + Math.floor(tt * 12)) % 3 ? '#4e94d2' : '#7ec4ee'); px(sx + 1, sy, 1, 1, '#7ec4ee'); }
            for (const [sx, sy] of [[15, 44], [21, 43], [18, 42]]) if (Math.random() < 0.6) px(sx, sy, 1, 1, '#d6f0fc');
            draw('c_hand_press', 24, 24);
          } else { draw('c_jug', 1, 24); alpha(pulse, () => draw('c_hand', 22, 20)); }
        }
        if (kind === 'food') {
          for (const k of kib) { px(k.x, k.y, 1, 1, '#c47c42'); px(k.x + 1, k.y, 1, 1, '#e2a866'); }
          if (phase === 'play') {
            draw(bagPose === 1 ? 'c_bag_down' : bagPose === -1 ? 'c_bag_up' : 'c_bag', 36, 9 + bagY);
            if (shakes < 3) alpha(pulse, () => { draw('c_up', 28, 10); draw('c_down', 28, 24); });
            dots(shakes, 3);
          }
        }
        drawPet();
      }
      if (kind === 'clean' && clean === 'litter') {
        draw('c_hook', 38, 8);
        draw('c_litter', 28, 41); for (const c of clumps) if (c.on) draw('c_clump', c.x, 42);
        draw(`c_bin${binFull}`, 75, 36);
        drawPet();
        const m = movers[0];
        if (m) { const [x, y] = at(m); draw(m.name, x, y); } else draw('c_scoop', 30, 8);
        if (phase === 'play') { const c = clumps.find((q) => q.on); if (c && !busy) ring(c.x, 42, 4, 3); dots(got, 3); }
      }
      if (kind === 'clean' && clean === 'pond') {
        draw('c_hook', 40, 6); draw(`c_bin${binFull}`, 1, 36);
        draw(phase === 'play' ? 'c_pond_dirty' : 'c_pond_clean', 22, 42);
        for (const l of leaves) if (l.on) draw(l.c, l.x, l.y);
        drawPet();
        const m = movers[0];
        if (m) { const [x, y] = at(m); draw(m.name, x, y); } else draw('c_net', 32, 6);
        if (phase === 'play') { const l = leaves.find((q) => q.on); if (l && !busy) ring(l.x, l.y, 5, 3); dots(got, 3); }
      }
      if (kind === 'clean' && (clean === 'pad' || clean === 'hay')) {
        draw('c_shelf', 30, 23); draw(`c_bin${binFull}`, 75, 36);
        if (clean === 'hay') { draw('c_tray', 28, 43); if (step === 0) draw('c_hay_old', 30, 39); }
        else if (step === 0) draw('c_pad_old', 28, 47);
        if (step >= 3) draw(clean === 'pad' ? 'c_pad_new' : 'c_hay_new', clean === 'pad' ? 28 : 30, clean === 'pad' ? 47 : 39);
        if (step <= 1 && !movers.some((q) => /roll|bundle/.test(q.name))) draw(clean === 'pad' ? 'c_pad_roll' : 'c_hay_bundle', clean === 'pad' ? 33 : 31, 16);
        drawPet();
        if (clean === 'hay' && step >= 3 && phase !== 'play') draw('c_hay_new', 30, 39);   // it burrows in: the hay covers its feet
        for (const m of movers) { const [x, y] = at(m); draw(m.name, x, y); }
        if (phase === 'play' && !busy) { if (step === 0) clean === 'pad' ? ring(28, 47, 31, 7) : ring(30, 39, 32, 6); else clean === 'pad' ? ring(33, 16, 14, 8) : ring(31, 16, 17, 7); }
        if (phase === 'play') dots(got, 2);
      }
      for (const d of drops) draw('c_drop', d.x, d.y);
      for (const p of pops) if (p.t >= 0 && p.t < 1.5) alpha(1 - p.t / 1.5, () => draw(p.name, p.x, p.y - p.t * 9));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pet, wear, kind, clean, place]);

  const where = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * FW, y: ((e.clientY - r.top) / r.height) * FH }; };
  const title = kind === 'water' ? t('Water', '喂水') : kind === 'food' ? t('Food', '喂粮') : cleanName(pet);
  return (
    <div className="care-game card" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      <button className="pc-close" aria-label={t('Close', '关闭')} onClick={cancel}>✕</button>
      <div className="cg-title">{title}{prog && <span className="cg-prog" aria-label={`${prog[0]}/${prog[1]}`}>{Array.from({ length: prog[1] }, (_, i) => <i key={i} className={i < prog[0] ? 'on' : ''} />)}</span>}</div>
      <canvas ref={ref} width={FW * K} height={FH * K} className="cg-canvas"
        onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); const p = where(e); Object.assign(input.current, { down: true, ...p }); input.current.taps.push(p); }}
        onPointerMove={(e) => { const p = where(e); input.current.x = p.x; input.current.y = p.y; }}
        onPointerUp={() => { input.current.down = false; }} onPointerCancel={() => { input.current.down = false; }} />
      <p className="cg-line" aria-live="polite">{line}</p>
    </div>
  );
}
