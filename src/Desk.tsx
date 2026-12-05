import { DEV } from './data';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ZH, t } from './lang';
import { DIR_COL } from './look';
import { Host } from './Onboarding';
import { Save } from './state';
import { play } from './sfx';
import { ALL_TREATS, treatsToday } from './treats';
import { knownItem, SWAP_KINDS, setMonLift, ITEMS, SLOTS, STARTER, bbId, deskable, fits, freeSlot, item, slot, loadSurfaces, riserLift, findSpot, clash, feetOf, spotAt, spotUnder, foot, drawAt, hasProfile, setProfile, getProfile, isFree, surfGlow, freeKinds, defaultFits, setScene, homeable, HOME_LAMP_SPOT, WEARABLE, WEAR_NAMES, wearKey, petSprite, toggleWear } from './deskSlots';
import { allFits, allTunes, fitsOverride, groupOf, onTune, ownTune, setFits, setTune, tuneOf } from './deskTune';
import { loadItems } from './BlindBox';
import PetCard from './PetCard';
import type { Profile, Scene } from './deskSlots';
import { careUpdate, tierOf, TOYS, wanted, cleanKind, Need } from './pet';
import { drawCare } from './careArt';

const A = `${import.meta.env.BASE_URL}assets/`;
const tap = () => play('ui_tap', 0.4);
const W = 1280, H = 832;
export const PLANT = [0, 2, 5, 10, 20];   // focus days for each of the plant's five stages
const TUT = [
  t('Click one of your things', '点一下桌上的东西'),
  t('Move it, or put it in the backpack', '移个位置，或者收进背包'),
  t('Or just drag it to a glowing spot', '也可以直接拖到发光的位置'),
  t('Your backpack: drag things back out', '背包：再把东西拖回桌上'),
];
const CHAR_K = 6, CHAR_ROW0 = 9, CHAR_ROWS = 19, CHAR_TOP = 378;   // size; the rows of the 16x32 frame drawn (top of the hair to the shoulders); where the hair starts
type Place = Record<string, string | null>;

// ---------------- drawing the desk: back wall and desk, the things on it, the character in the chair, the chair ----------------
// where a hanging picture's string ties on: the top of its frame, found from its own pixels (cached per picture)
const hangCache = new Map<string, { top: number; row: number; l: number; r: number }>();
function hangPoints(atlas: HTMLImageElement, src: [number, number, number, number]) {
  const key = src.join(','); const hit = hangCache.get(key); if (hit) return hit;
  const [sx, sy, w, h] = src, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!;
  x.drawImage(atlas, sx, sy, w, h, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, on = (i: number, j: number) => d[(j * w + i) * 4 + 3] > 0;
  let top = 0; while (top < h - 1 && ![...Array(w).keys()].some((i) => on(i, top))) top++;
  const row = Math.min(h - 1, top + Math.max(2, Math.round(h * 0.12)));
  let l = 0, r = w - 1; while (l < w - 1 && !on(l, row)) l++; while (r > 0 && !on(r, row)) r--;
  const out = { top, row, l, r }; hangCache.set(key, out); return out;
}
type Pics = { hback: HTMLImageElement; hfront: HTMLImageElement; laptop: HTMLImageElement; back: HTMLImageElement; front: HTMLImageElement; mon: HTMLImageElement; backNoMon: HTMLImageElement; pet: HTMLImageElement; atlas: HTMLImageElement; items: Record<string, HTMLImageElement>; treats: Record<string, HTMLImageElement> };
function usePics(pet: string): Pics {
  const ref = useRef<Pics | null>(null);
  if (!ref.current) {
    const ld = (p: string) => { const i = new Image(); i.src = A + p; return i; };
    ref.current = { hback: ld('ob/home/back.png'), hfront: ld('ob/home/front.png'), laptop: ld('ob/home/laptop.png'), back: ld('ob/starter/back.png'), front: ld('ob/starter/front.png'), mon: ld('ob/starter/monitor.png'), backNoMon: ld('ob/starter/back_nomon.png'), pet: ld(`ob/pets/${pet}.png`), atlas: ld('blind/items.png'), items: Object.fromEntries(ITEMS.map((i) => [i.id, ld(`ob/starter/${i.id}.png`)])),
      treats: Object.fromEntries(ALL_TREATS.map((t) => [t.key, ld(`ob/treats/${t.key}.png`)])) };
  }
  if (!ref.current.pet.src.endsWith(`${pet}.png`)) ref.current.pet.src = `${A}ob/pets/${pet}.png`;
  return ref.current;
}
const isLamp = (id: string) => id === 'lamp' || id === 'home_lamp' || id.startsWith('bb:lamp:');
const BEAM_LAMPS = new Set(['lamp', 'home_lamp']);   // lamps that shine down (a shade over a bulb); the rest glow all round
// read a thing's outline from its picture: per column, the lowest drawn pixel (see deskSlots Profile)
const profCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
// spots that are set places (not free on a surface): you drop a thing onto one of them
const SET_SPOT: string[] = ['wall', 'pet', 'riser', 'mouse', 'monitor'];
/** the pet's things beside the office desk: which is empty or needs cleaning */
export type PetCorner = { clean: 'litter' | 'pad' | 'hay' | 'pond'; water: boolean; food: boolean; dirty: boolean };
const CORNER = [936, 592];   // canvas px of the corner layer's top-left: the floor right of the desk, along the right wall (an 80x50 art px layer at 4x)
export const cornerOf = (pet: string, c: Parameters<typeof wanted>[0]): PetCorner => { const n = wanted(c); return { clean: cleanKind(pet), water: n.includes('water'), food: n.includes('food'), dirty: n.includes('clean') }; };
function readProfile(pics: Pics, id: string) {
  const it = item(id); let im: HTMLImageElement | undefined, r: number[];
  if (it.src) { im = pics.atlas; r = it.src; } else { im = pics.items[id]; r = it.box; }
  if (!im?.complete || !im.naturalWidth || !profCanvas) return;
  const [sx, sy, w, h] = r; profCanvas.width = w; profCanvas.height = h;
  const c = profCanvas.getContext('2d', { willReadFrequently: true })!; c.clearRect(0, 0, w, h); c.drawImage(im, sx, sy, w, h, 0, 0, w, h);
  const d = c.getImageData(0, 0, w, h).data, pts: [number, number][] = []; let low = 0;
  // a trailing plant stands on its pot: its vines hang down over the edge and may cover what's below, so only the pot
  // (the pixels that aren't leaf green) counts as its bottom
  const trail = /^bb:trailing:/.test(id), leaf = (i: number) => d[i + 1] > d[i] + 8 && d[i + 1] >= d[i + 2];
  let potLow = h;
  if (trail) { for (let y = h - 1; y >= 0; y--) { let n = 0; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] > 40 && !leaf(i)) n++; } if (n >= 3) { potLow = y + 1; break; } } }
  for (let x = 0; x < w; x++) { for (let y = potLow - 1; y >= 0; y--) { const i = (y * w + x) * 4; if (d[i + 3] > 40 && !(trail && leaf(i))) { pts.push([(x + 0.5) / w, (y + 1) / h]); low = Math.max(low, y + 1); break; } } }
  // a lamp's lit part: the brightest fifth of its pixels (the shade, the globe, the glowing wax); where and what colour
  let glow: Profile['glow'];
  if (isLamp(id)) {
    const px: [number, number, number, number, number, number][] = [];
    for (let y = 0; y < h * 0.62; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] > 200 /* top part only: the light, not the base */) px.push([x, y, d[i], d[i + 1], d[i + 2], d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11]); }
    px.sort((a, b) => b[5] - a[5]);
    // a desk lamp's bulb is its warm, yellow pixels (the shade itself is dark); for the rest, the brightest fifth
    const warm = BEAM_LAMPS.has(id) ? px.filter((p) => p[2] > 180 && p[3] > 140 && p[4] < 150 && p[2] - p[4] > 60) : [];
    const top = warm.length >= 2 ? warm : px.slice(0, Math.max(4, Math.round(px.length / 5)));
    if (top.length) { const m = (k: number) => top.reduce((s, p) => s + p[k], 0) / top.length, sx = Math.sqrt(top.reduce((s, p) => s + (p[0] - m(0)) ** 2 + (p[1] - m(1)) ** 2, 0) / top.length);
      glow = { u: (m(0) + 0.5) / w, v: (m(1) + 0.5) / h, r: Math.max(sx * 2, w * 0.35) / w, c: [m(2), m(3), m(4)].map((v) => Math.round(v * 0.5 + 255 * 0.5)) as [number, number, number] }; }
  }
  if (pts.length) setProfile(id, { pts, pad: 1 - low / h, glow });
}
function drawDesk(x: CanvasRenderingContext2D, pics: Pics, place: Place, sheet: HTMLCanvasElement | null, t: number, opts: { scene?: Scene; pcGlow?: boolean; lifted?: string | null; walk?: boolean; treats?: string[]; preview?: { id: string; sl: string; bad?: boolean } | null; glow?: HTMLCanvasElement | null; care?: PetCorner | null } = {}) {
  // start every frame from a clean slate: a mirror or flat-lay left switched on (say a frame cut short while pictures
  // load) would otherwise build up and slide the whole desk off to one side
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  x.clearRect(0, 0, W, H);
  const home = opts.scene === 'home'; setScene(home ? 'home' : 'office');
  // a riser under the monitor lifts it: the desk is drawn without the monitor, then the riser, then the monitor on top
  const rz = home ? null : riserLift(place);
  if (home) { if (pics.hback.complete) x.drawImage(pics.hback, 0, 0); }
  else if (rz ? pics.backNoMon.complete : pics.back.complete) x.drawImage(rz ? pics.backNoMon : pics.back, 0, 0);
  setMonLift(rz && opts.lifted !== rz.id ? rz.lift : 0);   // what's stuck on the monitor goes up with it
  // the pet's corner on the floor to the right of the desk: its bowls and its litter box (pee pad, hay, pond)
  if (!home && opts.care) { const c = opts.care, ox = CORNER[0] / 4, oy = CORNER[1] / 4;
    drawCare(x, `iso_${c.clean}${c.dirty ? 0 : 1}`, ox, oy, 4); drawCare(x, `iso_bowls${c.water ? 0 : 1}${c.food ? 0 : 1}`, ox, oy, 4); }
  if (opts.glow) { x.globalAlpha = 0.7 + 0.3 * Math.sin(t * 4) ** 2; x.drawImage(opts.glow, 0, 0); x.globalAlpha = 1; }   // dragging: a pulsing ring round every surface it may stand on
  const ents: [string, string | null, boolean][] = Object.entries(place).map(([id, sl]) => [id, sl, false]);
  if (opts.preview) ents.push([opts.preview.id, opts.preview.sl, true]);   // where it would land if let go here
  for (const [id] of ents) if (!hasProfile(id)) readProfile(pics, id);   // each thing's outline, once its picture is in
  // the cloud keycap takes the mouse's place: the desk's own mouse is painted over (it sits on plain desk)
  if (!home && ents.some(([id, sl, g]) => sl === 'mouse' && (g || opts.lifted !== id))) { x.fillStyle = '#e2c79c'; x.fillRect(690, 402, 38, 24); }
  const on = ents.filter(([, sl]) => sl && sl !== 'riser').map(([id, sl, ghost]) => { const tu = tuneOf(id, sl!); return { it: item(id), tu, ghost, at: drawAt(id, sl!), lean: slot(sl!).lean ?? 0, right: groupOf(sl!).endsWith('-r'), kind: slot(sl!).kind }; })
    // drawn back to front; the top shelf is all behind the monitor, and what's stuck on the monitor goes right after it
    .map((e) => ({ ...e, z: e.kind === 'monitor' ? 388.5 : e.kind === 'upper' ? Math.min(e.at[1], 388) : e.at[1] })).sort((a, b) => a.z - b.z);
  // the monitor stands in the desk's corner: things on the top shelf behind it are drawn first, then it goes over them
  let monDone = false; const mon = () => { if (monDone) return; monDone = true; if (home) { if (pics.laptop.complete) x.drawImage(pics.laptop, 552, 256);
    // the laptop's screen breathes a soft light while it can be clicked: drawn here, under the character's head
    if (opts.pcGlow) { x.save(); const a = 0.35 + 0.35 * Math.sin(t * 2.8) ** 2; x.strokeStyle = `rgba(170,220,255,${a})`; x.lineWidth = 6; x.shadowColor = 'rgba(150,210,255,0.9)'; x.shadowBlur = 18;
      x.beginPath(); x.roundRect(566, 250, 152, 112, 8); x.stroke(); x.restore(); }
    return; } x.save(); x.globalAlpha = 1; x.filter = 'none';
    if (rz) { const it = item(rz.id), tu = tuneOf(rz.id, 'riser'), [ax, ay] = drawAt(rz.id, 'riser'), bw = it.box[2] * tu.k, bh = it.box[3] * tu.k;   // the riser, then the monitor on it
      if (it.src && pics.atlas.complete) { if (tu.flip) { x.translate(ax * 2, 0); x.scale(-1, 1); } x.globalAlpha = opts.lifted === rz.id ? 0.25 : 1; x.drawImage(pics.atlas, it.src[0], it.src[1], it.src[2], it.src[3], ax - bw / 2, ay - bh, bw, bh); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; } }
    if (pics.mon.complete) x.drawImage(pics.mon, 584, 292 - (rz && opts.lifted !== rz.id ? rz.lift : 0)); x.restore(); };
  for (const { it, at, lean, tu, right, ghost, z } of on) {
    if (z > 388) mon();
    const [bx, by] = it.box, bw = Math.round(it.box[2] * tu.k), bh = Math.round(it.box[3] * tu.k);
    // turned the other way: mirror it about its own middle
    if (tu.flip) { x.save(); x.translate(at[0] * 2, 0); x.scale(-1, 1); }
    const bad = ghost && opts.preview?.bad;   // can't go here: faded and reddish
    x.globalAlpha = bad ? 0.45 : ghost ? 0.95 : opts.lifted === it.id ? (opts.preview ? 0 : 0.25) : 1;
    x.filter = bad ? 'sepia(1) saturate(6) hue-rotate(-40deg)' : 'none';
    if (it.src) {   // from a blind pack or the shop; a picture on the wall slants with the wall (2:1, like the shelves)
      if (!pics.atlas.complete) { if (tu.flip) x.restore(); continue; }   // not loaded yet: undo the mirror before moving on
      if (lean) {
        // hung on the wall: the picture keeps its own look (upright), on a string from a little nail; the string is
        // tied to the frame itself (found from the picture's own pixels), tipped a touch towards the wall's slope
        const top = at[1] - bh, hp = hangPoints(pics.atlas, it.src), k = bw / it.src[2], a = 0;   // hangs straight (it used to tip a little with the wall, which looked crooked)
        const y0 = top + hp.top * k, nailY = y0 - 16, ax = at[0] - bw / 2 + hp.l * k, bx2 = at[0] - bw / 2 + hp.r * k, ay = top + hp.row * k;
        x.save(); x.translate(at[0], top); x.rotate(a); x.drawImage(pics.atlas, it.src[0], it.src[1], it.src[2], it.src[3], -bw / 2, 0, bw, bh); x.restore();
        const rot = (px: number, py: number): [number, number] => { const dx = px - at[0], dy = py - top; return [at[0] + dx * Math.cos(a) - dy * Math.sin(a), top + dx * Math.sin(a) + dy * Math.cos(a)]; };
        const [l1, l2] = rot(ax + 2, ay), [r1, r2] = rot(bx2 - 2, ay);
        x.strokeStyle = '#5a4434'; x.lineWidth = 2; x.beginPath(); x.moveTo(l1, l2); x.lineTo(at[0], nailY); x.lineTo(r1, r2); x.stroke();
        x.fillStyle = '#4a3a30'; x.fillRect(at[0] - 3, nailY - 3, 6, 6); x.fillStyle = '#c9b8a0'; x.fillRect(at[0] - 2, nailY - 2, 2, 2);
      }
      else if (tu.flat) {
        // lying flat on the desk: the picture laid onto the desk top, which runs along the left or right wall (2:1 slopes).
        // Its width goes along the wall and its height across it, centred on the spot. (Mirroring swaps the slope too.)
        const r = right !== tu.flip;
        x.save(); x.translate(at[0], at[1] - bh / 4); x.transform(r ? 0.9 : 0.9, r ? 0.45 : -0.45, r ? -0.9 : 0.9, 0.45, 0, 0);
        x.drawImage(pics.atlas, it.src[0], it.src[1], it.src[2], it.src[3], -bw / 2, -bh / 2, bw, bh); x.restore();
      }
      else x.drawImage(pics.atlas, it.src[0], it.src[1], it.src[2], it.src[3], at[0] - bw / 2, at[1] - bh, bw, bh);
      if (tu.flip) x.restore();
      continue;
    }
    const im = pics.items[it.id]; if (!im?.complete) { if (tu.flip) x.restore(); continue; }
    x.drawImage(im, bx, by, it.box[2], it.box[3], at[0] - bw / 2, at[1] - bh, bw, bh);
    if (tu.flip) x.restore();
  }
  x.globalAlpha = 1; x.filter = 'none'; mon();
  // lamps: a soft light round the lit part and a small warm pool on the surface below, like the lamps at home
  x.save(); x.globalCompositeOperation = 'lighter';
  for (const { it, at, tu, ghost } of on) {
    const g = getProfile(it.id)?.glow; if (!g || ghost || opts.lifted === it.id) continue;
    const bw = it.box[2] * tu.k, bh = it.box[3] * tu.k, gx = at[0] + (tu.flip ? 0.5 - g.u : g.u - 0.5) * bw, gy = at[1] - bh + g.v * bh, r = g.r * bw * 2.2, [cr, cg, cb] = g.c;
    const fy = at[1] - (getProfile(it.id)?.pad ?? 0) * bh;   // its visible bottom: the surface it stands on
    if (BEAM_LAMPS.has(it.id)) {
      // a desk lamp: a soft beam from the bulb straight down, widening, and a warm pool where it lands
      const top = gy + bh * 0.03, w0 = bw * 0.2, w1 = bw * 0.7, beam = x.createLinearGradient(0, top, 0, fy);
      beam.addColorStop(0, `rgba(${cr},${cg},${cb},0.30)`); beam.addColorStop(1, `rgba(${cr},${cg},${cb},0.06)`);
      x.fillStyle = beam; x.beginPath(); x.moveTo(gx - w0 / 2, top); x.lineTo(gx + w0 / 2, top); x.lineTo(gx + w1 / 2, fy); x.lineTo(gx - w1 / 2, fy); x.closePath(); x.fill();
      const bulb = x.createRadialGradient(gx, gy, 0, gx, gy, bw * 0.22);
      bulb.addColorStop(0, `rgba(${cr},${cg},${cb},0.35)`); bulb.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      x.fillStyle = bulb; x.fillRect(gx - bw, gy - bw, bw * 2, bw * 2);
      const pr = w1 * 0.75; x.save(); x.translate(gx, fy); x.scale(1, 0.4);
      const pool = x.createRadialGradient(0, 0, 0, 0, 0, pr); pool.addColorStop(0, `rgba(${cr},${cg},${cb},0.32)`); pool.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      x.fillStyle = pool; x.fillRect(-pr, -pr, pr * 2, pr * 2); x.restore();
      continue;
    }
    // a round lamp (globe, lava, mushroom): a soft halo all round the lit part, and a faint pool below
    const halo = x.createRadialGradient(gx, gy, 0, gx, gy, r);
    halo.addColorStop(0, `rgba(${cr},${cg},${cb},0.30)`); halo.addColorStop(0.45, `rgba(${cr},${cg},${cb},0.12)`); halo.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    x.fillStyle = halo; x.fillRect(gx - r, gy - r, r * 2, r * 2);
    const pr = bw * 0.95;
    x.save(); x.translate(at[0], fy); x.scale(1, 0.42);
    const pool = x.createRadialGradient(0, 0, 0, 0, 0, pr);
    pool.addColorStop(0, `rgba(${cr},${cg},${cb},0.22)`); pool.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    x.fillStyle = pool; x.fillRect(-pr, -pr, pr * 2, pr * 2); x.restore();
  }
  x.restore();
  // today's treats sit in free spots on the desk (at most two are shown)
  const used = new Set(Object.values(place).filter(Boolean));
  const free = ['desk-l2', 'desk-r2', 'desk-l1', 'desk-r3', 'desk-l3', 'desk-r1'].filter((id) => !used.has(id));
  (opts.treats ?? []).slice(-2).forEach((k, i) => { const im = pics.treats[k], sl = free[i]; if (!im?.complete || !sl) return; const [ax, ay] = slot(sl).at; x.drawImage(im, ax - im.width * 2, ay - im.height * 4, im.width * 4, im.height * 4); });
  if (pics.pet.complete) x.drawImage(pics.pet, (Math.floor(t * 2) % 2) * 16, 0, 16, 20, home ? 940 : 116 * 4, home ? 478 : 167 * 4, 64, 80);   // at home it sits on the end of the desk
  // the character from behind, sitting in the chair: drawn a bit bigger, and only the head and shoulders show above the
  // chair back (the rest of the body is left out, so no legs poke out under or beside the chair)
  // (at home the camera is closer, so the character is drawn bigger)
  const ck = home ? 7 : CHAR_K, ctop = home ? 359 : CHAR_TOP;
  if (sheet) x.drawImage(sheet, (DIR_COL.back + (opts.walk ? Math.floor(t * 4) % 6 : 0)) * 16, CHAR_ROW0, 16, CHAR_ROWS, 640 - 8 * ck, ctop, 16 * ck, CHAR_ROWS * ck);
  const fr = home ? pics.hfront : pics.front; if (fr.complete) x.drawImage(fr, 0, 0);
}

// a desk item cut from its picture, at any size (for the storage drawer and the one being dragged)
function ItemPic({ id, k, style }: { id: string; k: number; style?: React.CSSProperties }) {
  const it = item(id), [bx, by, bw, bh] = it.box;
  if (it.src) { const q = (it.sk ?? 2) * k; return <span className="item-pic" style={{ width: bw * k, height: bh * k, backgroundImage: `url(${A}blind/items.png)`, backgroundSize: `${768 * q}px ${768 * q}px`, backgroundPosition: `-${it.src[0] * q}px -${it.src[1] * q}px`, ...style }} />; }
  return <span className="item-pic" style={{ width: bw * k, height: bh * k, backgroundImage: `url(${A}ob/starter/${id}.png)`, backgroundSize: `${W * k}px ${H * k}px`, backgroundPosition: `-${bx * k}px -${by * k}px`, ...style }} />;
}

// the close view during a work order: the same desk, as the player has set it up
export function WorkScene({ sheet, pet, place, treats = [], care = null }: { sheet: HTMLCanvasElement | null; pet: string; place: Place; treats?: string[]; care?: PetCorner | null }) {
  const ref = useRef<HTMLCanvasElement>(null); const pics = usePics(pet);
  const placeRef = useRef({ place, treats, care }); placeRef.current = { place, treats, care };
  useEffect(() => {
    const cv = ref.current!, x = cv.getContext('2d')!; x.imageSmoothingEnabled = false; let raf = 0; const t0 = performance.now();
    const draw = (now: number) => { drawDesk(x, pics, placeRef.current.place, sheet, (now - t0) / 1000, { walk: true, treats: placeRef.current.treats, care: placeRef.current.care }); raf = requestAnimationFrame(draw); };
    raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
  }, [sheet]);
  return <canvas ref={ref} className="work-scene" width={W} height={H} />;
}

// ---------------- the player's own desk, seen from behind the chair ----------------
// mode 'gifts': first day, the starter things are still wrapped. 'desk': sat at the desk in free time.
// 'still': just the picture, behind another screen.
interface Held { id: string; from: string | null; px: number; py: number; ox: number; oy: number; sx: number; sy: number; dragging: boolean; cand?: string | null; show?: string | null }
export default function DeskView({ s, sheet, up, mode, openPc, leave, where = 'office', typing }: {
  s: Save; sheet: HTMLCanvasElement | null; up: (p: Partial<Save>) => void; mode: 'gifts' | 'desk' | 'still'; openPc?: () => void; leave?: () => void;
  where?: Scene; typing?: boolean;   // the home desk under the bedroom window; typing: the character works (a home focus)
}) {
  // each thing sits at home or at the office: the other desk's map is where it's taken from when it's set out here
  const home = where === 'home', key = home ? 'placeHome' : 'place', okey = home ? 'place' : 'placeHome';
  const place = (home ? s.placeHome : s.place) ?? {}, other = (home ? s.place : s.placeHome) ?? {};
  setScene(where);
  const ref = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLDivElement>(null);
  const pics = usePics(petSprite(s.pet, s.petWear));
  const wears = WEARABLE.filter((w) => (s.pack[w] ?? 0) > 0);   // pet accessories you've got (from blind packs)
  const [open, setOpen] = useState<string | null>(null);         // the gift being unwrapped
  const [held, setHeld] = useState<Held | null>(null); const candRef = useRef<string | null>(null);            // an item picked up (being dragged)
  const [placing, setPlacing] = useState<{ id: string; from: string | null } | null>(null);   // "Move": choose a spot by clicking
  const [menuFor, setMenuFor] = useState<string | null>(null);   // the little menu over a clicked item
  const [drawer, setDrawer] = useState(false);
  const [tuning, setTuning] = useState<{ id: string; sl: string } | null>(null);
  const [petOpen, setPetOpen] = useState<false | true | Need>(false); const [hearts, setHearts] = useState(0);   // the pet's card; hearts popping over it   // the size/facing adjuster is open for this thing in this spot
  const [, retune] = useState(0); useEffect(() => onTune(() => retune((n) => n + 1)), []);
  // first day, once every gift is open: a short hands-on tutorial. 0 click an item, 1 move it or bag it, 2 drag one,
  // 3 the backpack, 4 done
  const [tut, setTut] = useState(0);
  // things from blind packs and the shop live in the backpack too (also the ones bought before they did)
  const [, setReady] = useState(0);
  useEffect(() => {
    const toy = Object.entries(place).find(([id, sl]) => sl && slot(sl).kind === 'pet' && TOYS.some((x) => bbId(x) === id) && !s.petToysSeen.includes(id));
    if (!toy) return;
    const u = careUpdate(s, 'toy', toy[0]); if (!u) return;
    up(u); play('heart_pop', 0.4); setHearts((n) => n + 1);
    if (tierOf(u.petLove) > tierOf(s.petLove)) setTimeout(() => setPetOpen(true), 900);
  }, [place]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { loadItems().then(() => { setReady((n) => n + 1); const miss = Object.keys(s.pack).filter((k) => s.pack[k] > 0 && deskable(k) && !s.desk.includes(bbId(k)));
    // anything sitting somewhere it no longer fits (a picture that was on a shelf) moves to a spot it does fit, or back into the backpack
    setScene(where); const pl = { ...place }; let moved = false;
    for (const [id, sl] of Object.entries(pl)) if (sl && !fits(id, sl)) { pl[id] = null; pl[id] = freeSlot(id, pl); moved = true; }
    // the first time at the home desk, its lamp is already standing there
    const lamp = home && !s.desk.includes('home_lamp'); if (lamp) pl.home_lamp = HOME_LAMP_SPOT;
    if (miss.length || moved || lamp) up({ desk: [...s.desk, ...miss.map(bbId), ...(lamp ? ['home_lamp'] : [])], [key]: pl }); }).catch(() => {}); }, []);
  const step = (from: number) => setTut((t) => (t === from ? from + 1 : t));
  const live = mode !== 'still';
  useEffect(() => { loadSurfaces(A + (home ? 'ob/home/surfaces.png' : 'ob/starter/surfaces.png'), where); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const glow = useMemo(() => (held?.dragging && freeKinds(held.id) ? surfGlow(held.id) : null), [held?.id, held?.dragging]);   // eslint-disable-line react-hooks/exhaustive-deps
  const need = wanted(s.petCare), care = cornerOf(s.pet, s.petCare);
  const st = useRef({ place, held, sheet, glow, mode, typing, treats: home ? [] : treatsToday(s.treats).have, care }); st.current = { place, held, sheet, glow, mode, typing, treats: home ? [] : treatsToday(s.treats).have, care };
  useEffect(() => {
    const cv = ref.current!, x = cv.getContext('2d')!; x.imageSmoothingEnabled = false; let raf = 0; const t0 = performance.now();
    const draw = (now: number) => { const { place, held, sheet, treats, glow, mode, typing, care } = st.current; drawDesk(x, pics, place, sheet, (now - t0) / 1000, { care, scene: where, pcGlow: home && mode === 'desk', walk: typing, lifted: held?.dragging ? held.id : null, treats, glow, preview: held?.dragging && held.show ? { id: held.id, sl: held.show, bad: !held.cand } : null }); raf = requestAnimationFrame(draw); };
    raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
  }, []);

  const stuckRef = useRef(false);   // pressed on a sticker on the monitor: pick it up, don't open the computer
  const toDesk = (cx: number, cy: number) => { const r = stage.current!.getBoundingClientRect(); return [((cx - r.left) / r.width) * W, ((cy - r.top) / r.height) * H] as const; };
  const used = new Set(Object.values(place).filter(Boolean) as string[]);
  const openSlots = (id: string, from: string | null) => { const others = feetOf(id, place); return SLOTS.filter((sl) => fits(id, sl.id) && (sl.id === from || SWAP_KINDS.includes(sl.kind) || (!used.has(sl.id) && !clash(id, sl.id, place, others)))); };
  // the spot a dragged thing would land on: anywhere its foot fits on a surface (desk, its top shelf, wall shelves)
  // free things (desk, its top shelf, wall shelves) follow the pointer exactly: drawn where they are, red where they can't go
  // (or, a hair off a surface's edge, the nearest spot that fits — what letting go would do)
  const candFor = (id: string, ax: number, ay: number) => (freeKinds(id) ? findSpot(id, ax, ay, { ...place, [id]: null }) : null);
  // a riser or the keycap swaps with the one already there (that one goes back to the backpack)
  const putAt = (id: string, sl: string | null) => { const was = sl && SWAP_KINDS.includes(slot(sl).kind) ? Object.keys(place).find((k) => k !== id && place[k] === sl) : undefined;
    up({ [key]: { ...place, ...(was ? { [was]: null } : {}), [id]: sl }, ...(sl && other[id] ? { [okey]: { ...other, [id]: null } } : {}) }); play(sl ? 'coin' : 'ui_tap', sl ? 0.25 : 0.4); };

  // pick up an item on the desk (or from the storage drawer) and drag it to an open spot
  const hitItem = (dx: number, dy: number) => {
    const on = Object.entries(place).filter(([, sl]) => sl).map(([id, sl]) => ({ id, sl: sl!, at: drawAt(id, sl!) })).sort((a, b) => b.at[1] - a.at[1]);
    return on.find(({ id, at, sl }) => { const tu = tuneOf(id, sl), bw = item(id).box[2] * tu.k, bh = item(id).box[3] * tu.k, cx = at[0], cy = at[1] + (tu.flat ? bh / 2 : 0); return dx > cx - bw / 2 - 6 && dx < cx + bw / 2 + 6 && dy > cy - bh - 6 && dy < cy + 4; });
  };
  const down = (e: React.PointerEvent) => {
    if (!live || open) return;
    const [dx, dy] = toDesk(e.clientX, e.clientY), hit = hitItem(dx, dy);
    if (!hit) { setMenuFor(null); setPlacing(null); return; }
    setMenuFor(null); setPlacing(null);
    const f0 = foot(hit.id, hit.sl);
    setHeld({ id: hit.id, from: place[hit.id], px: dx, py: dy, ox: f0.x - dx, oy: f0.y - dy, sx: e.clientX, sy: e.clientY, dragging: false });
  };
  const fromDrawer = (id: string, e: React.PointerEvent) => {
    e.stopPropagation(); const [dx, dy] = toDesk(e.clientX, e.clientY), [, , , bh] = item(id).box;
    setMenuFor(null); setPlacing(null); setHeld({ id, from: null, px: dx, py: dy, ox: 0, oy: bh * tuneOf(id, 'desk-l@0,0').k * 0.45, sx: e.clientX, sy: e.clientY, dragging: false });
  };
  useEffect(() => {
    if (!held) return;
    if (!held.dragging) candRef.current = null;
    const move = (e: PointerEvent) => {
      const [dx, dy] = toDesk(e.clientX, e.clientY);
      setHeld((h) => { if (!h) return h; const fx = dx + h.ox, fy = dy + h.oy, cand = candFor(h.id, fx, fy); candRef.current = cand;
        return { ...h, px: dx, py: dy, dragging: h.dragging || Math.hypot(e.clientX - h.sx, e.clientY - h.sy) > 6, cand, show: freeKinds(h.id) ? cand ?? spotUnder(fx, fy) : null }; });
    };
    const upH = (e: PointerEvent) => {
      const h = held; setHeld(null);
      if (!h.dragging) {                                   // a click, not a drag
        if (h.from) { setMenuFor(h.id); step(0); } else { setDrawer(false); setPlacing({ id: h.id, from: null }); }
        tap(); return;
      }
      if ((document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest('.desk-storage')) { putAt(h.id, null); step(2); return; }   // dropped on the backpack
      const [dx, dy] = toDesk(e.clientX, e.clientY), ax = dx + h.ox, ay = dy + h.oy, cand = candRef.current ?? (freeKinds(h.id) ? findSpot(h.id, ax, ay, { ...place, [h.id]: null }) : null);   // right where it was shown, or just beside it
      if (cand) { putAt(h.id, cand); if (!h.from) setDrawer(false); step(2); return; }
      let best: string | null = null, bd = 80;
      for (const sl of openSlots(h.id, h.from).filter((x) => SET_SPOT.includes(x.kind))) {   // walls and beside the pet keep their set spots
        const d = Math.hypot(sl.at[0] - ax, sl.at[1] - ay); if (d < bd) { bd = d; best = sl.id; } }
      if (best && best !== h.from) { putAt(h.id, best); if (!h.from) setDrawer(false); step(2); }
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', upH, { once: true });
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', upH); };
  }, [held?.id, held?.dragging, place]);

  const showFor = held?.dragging ? held : placing;
  const marks = showFor ? openSlots(showFor.id, showFor.from).filter((x) => !held?.dragging || SET_SPOT.includes(x.kind)) : [];
  const stored = s.desk.filter((d) => !place[d] && !other[d] && knownItem(d) && (!home || homeable(d)));   // only things it can show: no empty cards
  const left = STARTER.filter((g) => !s.desk.includes(g.id));
  const all = left.length === 0;
  const pct = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });
  const line = all ? t("That's how your desk works. One more thing: there's a little surprise waiting for you somewhere in the office. Have a look around!", '工位就是这么用的。还有一件事：办公室某个地方有个小惊喜在等你，去找找看吧！')

    : s.desk.length === 0 ? (ZH ? `欢迎来到你的工位，${s.name || '小柏'}！我们给你准备了几样东西，点一个礼物拆开看看。` : `Welcome to your desk, ${s.name || 'Juniper'}! We left a few things to get you started. Click a gift to open it.`)
    : ZH ? `还有 ${left.length} 个没拆。` : `${left.length} more to open.`;

  return (
    <div className={`gift-room${live ? '' : ' still'}`}>
      <div className="gift-stage" ref={stage} onPointerDown={down}>
        <canvas ref={ref} width={W} height={H} />
        {/* the plant in the corner: grows on days you finish an order, never shrinks */}
        {mode === 'desk' && !home && (() => { const st = PLANT.reduce((a, d, i) => (s.plantDays >= d ? i : a), 0), next = PLANT[st + 1]; return (
          <div className="desk-plant" style={{ ...pct(206, 760), ['--st' as string]: st }} onPointerDown={(e) => e.stopPropagation()}>
            <i style={{ backgroundPosition: `${st * 25}% 0` }} />
            <span className="desk-plant-tip">{ZH ? `你的绿植 · 一起专注了 ${s.plantDays} 天` : `Your plant · ${s.plantDays} focus day${s.plantDays === 1 ? '' : 's'} together`}<br /><small>{next ? (ZH ? `再专注 ${next - s.plantDays} 天，它会再长大一点` : `${next - s.plantDays} more day${next - s.plantDays > 1 ? 's' : ''} and it grows again`) : t('In full bloom. Thank you for looking after it.', '开花啦。谢谢你一直照顾它。')}</small></span>
          </div>); })()}
        {/* your pet: tap it for its card (affection and today's care) */}
        {mode === 'desk' && <button className="pet-hot" style={{ ...(home ? pct(972, 560) : pct(496, 750)), width: `${(70 / W) * 100}%`, height: `${(86 / H) * 100}%` }}
          onPointerDown={(e) => e.stopPropagation()} onClick={() => { tap(); setPetOpen(true); }} aria-label={t('Your pet', '你的宠物')} />}
        {hearts > 0 && <span key={hearts} className="pet-hearts" style={home ? pct(972, 474) : pct(496, 662)}><i>❤️</i><i>❤️</i><i>❤️</i></span>}
        {/* it needs something: a little bubble over it; tap it to go and do that */}
        {mode === 'desk' && need.length > 0 && !petOpen && <button className="pet-bubble" style={home ? pct(972, 470) : pct(496, 662)} onPointerDown={(e) => e.stopPropagation()}
          onClick={() => { tap(); setPetOpen(need[0]); }} aria-label={need[0] === 'water' ? t('It is thirsty', '它口渴了') : need[0] === 'food' ? t('It is hungry', '它饿了') : t('Time to clean up', '该清理了')}>
          <img src={`${A}pet/bub_${need[0] === 'clean' ? cleanKind(s.pet) : need[0]}.png`} alt="" /></button>}
        {/* your computer: click it to use it */}
        {mode === 'desk' && home && <button className="pc-hot quiet" style={{ ...pct(572, 256), width: `${(140 / W) * 100}%`, height: `${(100 / H) * 100}%` }}
          onPointerDown={(e) => e.stopPropagation()} onClick={() => { tap(); openPc?.(); }} aria-label={t('Use the computer', '用电脑')}><span>{t('Computer', '电脑')}</span></button>}
        {mode === 'desk' && !home && <button className="pc-hot" style={{ ...pct(585, 288 - (riserLift(place)?.lift ?? 0)), width: `${(110 / W) * 100}%`, height: `${(98 / H) * 100}%` }}
          onPointerDown={(e) => { e.stopPropagation(); const [dx, dy] = toDesk(e.clientX, e.clientY), h = hitItem(dx, dy); if (h && slot(h.sl).kind === 'monitor') { stuckRef.current = true; down(e); } else stuckRef.current = false; }} onClick={() => { if (stuckRef.current) return; tap(); openPc?.(); }} aria-label={t('Use the computer', '用电脑')}><span>{t('Tasklet', '任务夹')}</span>{(() => { const c = s.chat.filter((m) => m.from !== 'me' && m.id > s.chatSeen).length, n = s.notes.length + c; return n > 0 && <i className="pc-mailflag"><b>{c ? '💬' : '✉'}</b>{n}</i>; })()}</button>}
        {/* spots an item can go: shown while one is picked up */}
        {marks.map((sl) => (
          <button key={sl.id} className={`slot-mark${sl.id === showFor!.from ? ' here' : ''}`} style={pct(sl.at[0], sl.at[1])} aria-label={t('Put it here', '放在这里')}
            onPointerDown={(e) => e.stopPropagation()} onClick={() => { if (placing) { putAt(placing.id, sl.id); setPlacing(null); step(1); } }} />))}
        {mode === 'gifts' && left.map((g) => { const at = slot(g.home).at; return (
          <button key={g.id} className="gift-mini" aria-label={t('Open the gift', '拆开礼物')} style={pct(at[0], at[1])}
            onPointerDown={(e) => e.stopPropagation()} onClick={() => { tap(); setOpen(g.id); }}><MiniBox /></button>); })}
        {menuFor && place[menuFor] && (() => { const at = slot(place[menuFor]!).at, [, , , bh] = item(menuFor).box; return (
          <div className="item-menu card" style={pct(at[0], at[1] - bh)} onPointerDown={(e) => e.stopPropagation()}>
            <b>{item(menuFor).name}</b>
            <button className="opt" onClick={() => { tap(); setPlacing({ id: menuFor, from: place[menuFor] }); setMenuFor(null); }}><b>{t('Move', '移动')}</b><span>{t('Pick a new spot (or just drag it)', '选一个新位置（或者直接拖）')}</span></button>
            <button className="opt" onClick={() => { putAt(menuFor, null); setMenuFor(null); step(1); }}><b>{t('Put in backpack', '放进背包')}</b><span>{t('Take it off the desk for now', '先从桌上拿下来')}</span></button>
            {mode === 'desk' && DEV && <button className="opt" onClick={() => { tap(); setTuning({ id: menuFor, sl: place[menuFor]! }); setMenuFor(null); }}><b>{t('Adjust (test)', '调节（测试）')}</b><span>{t('Size, which way it faces, a nudge', '大小、朝向、微调位置')}</span></button>}
          </div>); })()}
        {mode === 'gifts' && all && (tut === 0 || tut === 2) && !held && !menuFor && !placing && Object.entries(place).filter(([, sl]) => sl).map(([id, sl]) => {
          const at = slot(sl!).at, [, , bw, bh] = item(id).box; return <span key={id} className="tut-ring" style={{ ...pct(at[0], at[1] - bh / 2), width: `${((bw + 30) / W) * 100}%`, height: `${((bh + 30) / H) * 100}%` }} />; })}
        {held?.dragging && !freeKinds(held.id) && (() => { const [, , bw, bh] = item(held.id).box, k = 100 / W; return (
          <span className={`item-ghost${freeKinds(held.id) ? ' nope' : ''}`} style={{ ...pct(held.px + held.ox - bw / 2, held.py + held.oy - bh), width: `${bw * k}%`, height: `${(bh / H) * 100}%` }}>
            <ItemPicFill id={held.id} /></span>); })()}
      </div>
      {petOpen && mode === 'desk' && <div className="pet-shade" onPointerDown={(e) => e.stopPropagation()} onClick={() => setPetOpen(false)}>
        <PetCard s={s} up={up} tap={tap} place={home ? 'home' : 'office'} start={typeof petOpen === 'string' ? petOpen : null} close={() => setPetOpen(false)} heart={() => { play('heart_pop', 0.4); setHearts((n) => n + 1); }} /></div>}
      {tuning && place[tuning.id] && <TunePanel id={tuning.id} sl={place[tuning.id]!} pool={s.desk} close={() => setTuning(null)}
        put={(id, sl) => { const pl = { ...place }; for (const [k, v] of Object.entries(pl)) if (v === sl) pl[k] = null; pl[id] = sl; up({ [key]: pl }); setTuning({ id, sl }); }}
        refit={() => { const pl = { ...place }; if (pl[tuning.id] && !fits(tuning.id, pl[tuning.id]!)) { pl[tuning.id] = null; pl[tuning.id] = freeSlot(tuning.id, pl); up({ [key]: pl }); } }} />}

      {live && s.desk.length > 0 && (
        <div className={`desk-storage card${mode === 'gifts' && all && tut === 3 ? ' tut-glow' : ''}${drawer ? ' open' : ''}${held?.dragging && held.from ? ' drop' : ''}`} onPointerDown={(e) => e.stopPropagation()}>
          <button className="linkish" onClick={() => { tap(); setDrawer(!drawer); }}>🎒 {t('Backpack', '背包')} · {stored.length}</button>
          {(drawer || (held?.dragging && held.from)) && (
            <div className="drawer">
              {held?.dragging && held.from && <div className="sub">{t('Drop here to put it in your backpack', '放到这里就会收进背包')}</div>}
              {!held?.dragging && !stored.length && <div className="sub">{t('Your backpack is empty. Click a thing on your desk and choose Put in backpack.', '背包是空的。点一下桌上的东西，选“放进背包”。')}</div>}
              {!held?.dragging && wears.length > 0 && <div className="pet-wear">
                <div className="sub">{t('For your pet', '给宠物戴的')}</div>
                {wears.map((w) => (
                  <button key={w} className={`drawer-item${s.petWear.includes(w) ? ' on' : ''}`} onClick={() => { tap(); up({ petWear: toggleWear(s.petWear, w) }); }}>
                    <span className="wear-pic" style={{ backgroundImage: `url(${A}ob/pets/${s.pet}_${wearKey(w)}.png)` }} />
                    <span>{WEAR_NAMES[w]}</span><small>{s.petWear.includes(w) ? t('Wearing · take off', '戴着呢 · 摘下') : t('Put it on', '给宠物戴上')}</small></button>))}
              </div>}
              {!held?.dragging && stored.map((id) => (
                <button key={id} className="drawer-item" onPointerDown={(e) => fromDrawer(id, e)} title={ZH ? `${item(id).name}：拖到桌上，或者点一下再选位置` : `${item(id).name}: drag it onto your desk, or click it and pick a spot`}>
                  <ItemPic id={id} k={Math.min(52 / item(id).box[2], 52 / item(id).box[3])} /><span>{item(id).name}</span></button>))}
            </div>)}
        </div>)}

      {placing && <div className="card place-tip">{ZH ? `点一个发光的位置，把${item(placing.id).name}放过去。` : `Click a glowing spot to put the ${item(placing.id).name.toLowerCase()} there.`} <button className="linkish" onClick={() => setPlacing(null)}>{t('Cancel', '取消')}</button></div>}

      {mode === 'gifts' && (
        <div className="card gift-card">
          <div className="between"><span className="chip on small">{t('Your desk', '你的工位')}</span><span className="sub">{ZH ? `已拆 ${STARTER.length - left.length} / ${STARTER.length}` : `${STARTER.length - left.length} of ${STARTER.length} opened`}</span></div>
          {(!all || tut >= TUT.length) && <Host co={s.company} line={line} size={56} />}
          {all && tut < TUT.length && <>
            <Host co={s.company} line={TUT[tut]} size={56} />
            <div className="between foot"><div className="steps">{TUT.map((_, i) => <i key={i} className={i <= tut ? 'on' : ''} />)}</div>
              <div className="row"><button className="linkish" onClick={() => { tap(); setTut(TUT.length); }}>{t('Skip', '跳过')}</button>
                <button className="btn ghost" onClick={() => { tap(); setTut(tut + 1); }}>{tut === TUT.length - 1 ? t('Got it', '知道啦') : t('Next', '下一步')}</button></div></div>
          </>}
          {all && tut >= TUT.length && <div className="between foot"><span /><button className="btn primary" onClick={() => { tap(); up({ phase: 'free', surprise: s.surprise === 'opened' ? 'opened' : 'waiting', guide: 0 }); }}>{t('Head into the office →', '去办公室转转 →')}</button></div>}
        </div>)}
      {mode === 'desk' && !placing && (
        <div className="desk-bar">
          <button className="btn ghost" onClick={() => { tap(); leave?.(); }}>{home ? t('← Stand up', '← 站起来') : t('← Back to the office', '← 回到办公室')}</button>
          <span className="card desk-hint">{home ? t('Click the laptop for the shop, blind packs or some focus time. Drag things to set out your desk.', '点笔记本打开网店、盲包，或者开始专注。拖动东西来布置书桌。') : t('Click the computer for your work orders. Drag things to rearrange your desk.', '点电脑看工作单。拖动东西来重新布置工位。')}</span>
        </div>)}

      {open && <Unwrap key={open} id={open} done={(toDesk) => { play('coin', 0.5); up({ desk: [...s.desk, open], place: { ...place, [open]: toDesk ? freeSlot(open, place) : null } }); setOpen(null); }} close={() => setOpen(null)} />}
    </div>
  );
}
// the dragged item fills its box
function ItemPicFill({ id }: { id: string }) {
  const it = item(id), [bx, by, bw, bh] = it.box;
  if (it.src) return <span className="item-pic fill" style={{ backgroundImage: `url(${A}blind/items.png)`, backgroundSize: `${(768 / it.src[2]) * 100}% ${(768 / it.src[3]) * 100}%`, backgroundPosition: `${(it.src[0] / (768 - it.src[2])) * 100}% ${(it.src[1] / (768 - it.src[3])) * 100}%` }} />;
  return <span className="item-pic fill" style={{ backgroundImage: `url(${A}ob/starter/${id}.png)`, backgroundSize: `${(W / bw) * 100}% ${(H / bh) * 100}%`, backgroundPosition: `${(bx / (W - bw)) * 100}% ${(by / (H - bh)) * 100}%` }} />;
}

// a small wrapped box sitting where the item will go
function MiniBox() {
  return (
    <svg viewBox="0 0 40 40" width="100%" height="100%">
      <rect x="6" y="18" width="28" height="20" rx="1.5" fill="var(--gift)" stroke="#3a2a2a" strokeWidth="2" />
      <rect x="4" y="12" width="32" height="8" rx="1.5" fill="var(--gift-lid)" stroke="#3a2a2a" strokeWidth="2" />
      <rect x="18" y="12" width="4" height="26" fill={RIB} />
      <path d="M20 13 C16 5 8 6 10 11 C11 14 17 14 20 13 Z M20 13 C24 5 32 6 30 11 C29 14 23 14 20 13 Z" fill={RIB} stroke="#3a2a2a" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="20" cy="13" r="2.4" fill={RIB_D} stroke="#3a2a2a" strokeWidth="1.4" />
    </svg>
  );
}

// ---------------- the big gift: pull one tail of the bow, the knot slips, the lid lifts off by itself ----------------
const RIB = '#f5c94e', RIB_D = '#d9a62e', RIB_L = '#fff0b3', INK = '#3a2a2a';
type Pt = { x: number; y: number };
const K: Pt = { x: 150, y: 104 }, REST: Pt = { x: 184, y: 160 }, PULL = 90;
// a ribbon band along a gentle curve, with a V cut at its end
function band(p0: Pt, c: Pt, p1: Pt, w0: number, w1: number) {
  const L: Pt[] = [], R: Pt[] = [], N = 18;
  let tx = 0, ty = 0;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const x = u * u * p0.x + 2 * u * t * c.x + t * t * p1.x, y = u * u * p0.y + 2 * u * t * c.y + t * t * p1.y;
    tx = 2 * u * (c.x - p0.x) + 2 * t * (p1.x - c.x); ty = 2 * u * (c.y - p0.y) + 2 * t * (p1.y - c.y);
    const l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l, w = (w0 + (w1 - w0) * t) / 2;
    L.push({ x: x + nx * w, y: y + ny * w }); R.push({ x: x - nx * w, y: y - ny * w });
  }
  const l = Math.hypot(tx, ty) || 1, notch = { x: p1.x - (tx / l) * 7, y: p1.y - (ty / l) * 7 };
  const f = (p: Pt) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  return `M${L.map(f).join(' L')} L${f(notch)} L${R.slice().reverse().map(f).join(' L')} Z`;
}
// one loop of the bow, on side s (-1 left, 1 right)
const loop = (s: number) => `M${K.x} ${K.y} C${K.x + s * 10} ${K.y - 34} ${K.x + s * 58} ${K.y - 44} ${K.x + s * 62} ${K.y - 16} C${K.x + s * 64} ${K.y + 6} ${K.x + s * 28} ${K.y + 12} ${K.x} ${K.y} Z`;
const fold = (s: number) => `M${K.x} ${K.y} C${K.x + s * 10} ${K.y - 14} ${K.x + s * 30} ${K.y - 18} ${K.x + s * 36} ${K.y - 6} C${K.x + s * 30} ${K.y + 3} ${K.x + s * 14} ${K.y + 4} ${K.x} ${K.y} Z`;
const shine = (s: number) => `M${K.x + s * 16} ${K.y - 24} Q${K.x + s * 38} ${K.y - 38} ${K.x + s * 54} ${K.y - 26}`;

type Stage = 'tied' | 'untie' | 'open' | 'reveal';
export function Unwrap({ id, done, close }: { id: string; done: (toDesk: boolean) => void; close: () => void }) {
  const it = item(id);
  const svg = useRef<SVGSVGElement>(null);
  const [end, setEnd] = useState<Pt>(REST);
  const [stage, setStage] = useState<Stage>('tied');
  const target = useRef<Pt | null>(null), endRef = useRef(REST), stageRef = useRef<Stage>('tied');
  stageRef.current = stage;
  // the tail end eases towards the pointer every frame (and springs home when let go), so it moves smoothly
  useEffect(() => {
    let raf = 0, vx = 0, vy = 0;
    const step = () => {
      const e = endRef.current;
      if (stageRef.current === 'tied') {
        if (target.current) { const t = target.current; vx = (t.x - e.x) * 0.4; vy = (t.y - e.y) * 0.4; }
        else { vx = vx * 0.72 + (REST.x - e.x) * 0.16; vy = vy * 0.72 + (REST.y - e.y) * 0.16; }   // a little springy wobble back home
        const n = { x: e.x + vx, y: e.y + vy }; endRef.current = n;
        if (Math.abs(n.x - e.x) > 0.05 || Math.abs(n.y - e.y) > 0.05) setEnd(n);
        if (Math.hypot(n.x - REST.x, n.y - REST.y) > PULL) { target.current = null; untie(); }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, []);
  const toSvg = (cx: number, cy: number): Pt => { const p = svg.current!.createSVGPoint(); p.x = cx; p.y = cy; const q = p.matrixTransform(svg.current!.getScreenCTM()!.inverse()); return { x: q.x, y: q.y }; };
  const move = (e: React.PointerEvent) => {
    if (!target.current || stage !== 'tied') return;
    let p = toSvg(e.clientX, e.clientY); const dx = p.x - K.x, dy = p.y - K.y, d = Math.hypot(dx, dy), max = 170;
    if (d > max) p = { x: K.x + (dx / d) * max, y: K.y + (dy / d) * max };
    target.current = p;
  };
  // a tap anywhere on the box works too: the tail pulls itself out along the ribbon until the knot slips
  const autoPull = () => { if (stageRef.current !== 'tied' || target.current) return; const dx = REST.x - K.x, dy = REST.y - K.y, d = Math.hypot(dx, dy) || 1; target.current = { x: K.x + (dx / d) * 170, y: K.y + (dy / d) * 170 }; };
  const untie = () => {
    if (stageRef.current !== 'tied') return;
    setStage('untie'); stageRef.current = 'untie'; play('ui_tap', 0.6);
    setTimeout(() => { setStage('open'); play('heart_pop', 0.5); }, 520);
    setTimeout(() => { setStage('reveal'); play('heart_level', 0.45); }, 1000);
  };
  const k = Math.min(1, Math.hypot(end.x - REST.x, end.y - REST.y) / PULL);   // how close the knot is to slipping
  const loopS = 1 - k * 0.6;                                                  // the right loop is drawn through as its tail is pulled
  // the pulled tail: hangs with a soft sag that straightens as it's pulled tight
  const sag = 22 * (1 - k);
  const tailC = { x: (K.x + end.x) / 2 + 6, y: (K.y + end.y) / 2 + sag };
  const rightTail = band({ x: K.x + 4, y: K.y + 4 }, tailC, end, 15, 13);
  const leftTail = band({ x: K.x - 4, y: K.y + 4 }, { x: K.x - 18, y: K.y + 30 }, { x: K.x - 34, y: K.y + 58 }, 15, 13);
  const [, , bw, bh] = it.box, sc = Math.min(96 / bw, 110 / bh);
  return (
    <div className="gift-modal" onPointerMove={move} onPointerUp={() => { target.current = null; }} onPointerCancel={() => { target.current = null; }}>
      <div className={`gift-big ${stage}`} onClick={autoPull}>
        <svg ref={svg} viewBox="0 0 300 300" className="gift-svg">
          <ellipse cx="150" cy="268" rx="96" ry="10" fill="rgba(0,0,0,.18)" />
          {/* a puff when the box vanishes */}
          <g className="gift-poof">{[[-60, -20], [55, -30], [-40, 40], [50, 35], [0, -55], [0, 55]].map(([dx, dy], k) => <circle key={k} cx={150 + dx * 0.4} cy={190 + dy * 0.4} r="20" fill="#fffaf0" stroke="rgba(120,90,70,.25)" strokeWidth="2" style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px` }} />)}</g>
          <g className="gift-body">
            <rect x="70" y="140" width="160" height="122" rx="4" fill="var(--gift)" stroke={INK} strokeWidth="4" />
            <rect x="196" y="144" width="30" height="114" rx="2" fill="rgba(0,0,0,.08)" />
            <rect x="76" y="146" width="14" height="110" rx="3" fill="rgba(255,255,255,.28)" />
            <g className="gift-band"><rect x="139" y="140" width="22" height="122" fill={RIB} stroke={INK} strokeWidth="3" /><rect x="153" y="142" width="6" height="118" fill={RIB_D} /></g>
          </g>
          <g className="gift-lid">
            <rect x="60" y="112" width="180" height="32" rx="4" fill="var(--gift-lid)" stroke={INK} strokeWidth="4" />
            <rect x="66" y="117" width="168" height="6" rx="3" fill="rgba(255,255,255,.35)" />
            <g className="gift-band"><rect x="139" y="112" width="22" height="32" fill={RIB} stroke={INK} strokeWidth="3" /><rect x="153" y="114" width="6" height="28" fill={RIB_D} /></g>
          </g>
          <g className="gift-bow">
            <g className="bow-tails">
              <path d={leftTail} fill={RIB} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
              <path d={rightTail} fill={RIB} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            </g>
            <g className="bow-loops">
              <path d={loop(-1)} fill={RIB} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
              <path d={fold(-1)} fill={RIB_D} />
              <path d={shine(-1)} fill="none" stroke={RIB_L} strokeWidth="3" strokeLinecap="round" />
              <g transform={`translate(${K.x} ${K.y}) scale(${loopS} ${0.75 + loopS * 0.25}) translate(${-K.x} ${-K.y})`}>
                <path d={loop(1)} fill={RIB} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
                <path d={fold(1)} fill={RIB_D} />
                <path d={shine(1)} fill="none" stroke={RIB_L} strokeWidth="3" strokeLinecap="round" />
              </g>
            </g>
            <g className="bow-knot"><rect x={K.x - 12} y={K.y - 11} width="24" height="22" rx="8" fill={RIB} stroke={INK} strokeWidth="3.5" /><path d={`M${K.x - 5} ${K.y - 6} Q${K.x} ${K.y} ${K.x - 4} ${K.y + 6}`} fill="none" stroke={RIB_D} strokeWidth="3" strokeLinecap="round" /></g>
            {stage === 'tied' && <>
              <circle cx={end.x} cy={end.y} r="9" className="tail-hint" />
              <circle cx={end.x} cy={end.y} r="30" fill="transparent" style={{ cursor: target.current ? 'grabbing' : 'grab', touchAction: 'none' }}
                onPointerDown={(e) => { target.current = toSvg(e.clientX, e.clientY); (e.target as Element).setPointerCapture?.(e.pointerId); }}
                onPointerMove={move} onPointerUp={() => { target.current = null; }} />
            </>}
          </g>
          <g className="gift-item"><svg x={150 - (bw * sc) / 2} y={165 - (bh * sc) / 2} width={bw * sc} height={bh * sc} viewBox={it.box.join(' ')}><image href={`${A}ob/starter/${id}.png`} width={W} height={H} style={{ imageRendering: 'pixelated' }} /></svg></g>
          {/* sparkles circling round it */}
          {stage === 'reveal' && <g className="gift-orbit">{[0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = (k / 8) * Math.PI * 2, rx = 92, ry = 78; return (
            <path key={k} className="spark" d={`M${150 + Math.cos(a) * rx} ${165 + Math.sin(a) * ry - 8} l3.5 7 l7 3.5 l-7 3.5 l-3.5 7 l-3.5 -7 l-7 -3.5 l7 -3.5 Z`} fill={k % 2 ? '#fff3b0' : '#ffffff'} style={{ animationDelay: `${k * 0.15}s` }} />); })}</g>}
        </svg>
        {stage === 'tied' && <button className="gift-tip pix" onClick={autoPull}>{t('Pull the ribbon, or tap', '拉开丝带，或点一下')} <span>↘</span></button>}
        {stage === 'reveal' && (
          <div className="card gift-reveal">
            <div className="pix h1">{it.name}</div>
            <div className="sub">{it.line}</div>
            <div className="row gift-choice">
              <button className="btn primary" onClick={() => { tap(); done(true); }}>{t('Put it on my desk', '放在我的桌上')}</button>
              <button className="btn ghost" onClick={() => { tap(); done(false); }}>🎒 {t('Put it in my backpack', '放进我的背包')}</button>
            </div>
          </div>)}
      </div>
      {stage === 'tied' && <button className="linkish gift-later" onClick={() => { tap(); close(); }}>{t('Not yet', '先不拆')}</button>}
    </div>
  );
}

// ---------------- testing: where each thing may go, and its size / facing / position in one spot, one side or everywhere
const KINDS = [['desk', t('Desk', '桌面')], ['upper', t('Desk top shelf', '桌子上层')], ['shelf', t('Wall shelf', '墙架')], ['wall', t('Wall', '墙上')], ['pet', t('By the pet', '宠物旁边')], ['riser', t('Under the monitor', '显示器下面')], ['mouse', t('In place of the mouse', '替换鼠标')], ['monitor', t('On the monitor', '贴在显示器上')]] as const;
const KIND_NAME: Record<string, string> = Object.fromEntries(KINDS);
const sideName = (sl: string) => (groupOf(sl).endsWith('-l') ? t('left ', '左边') : t('right ', '右边'));
/** "Left desk 2", "右边墙架 1" */
export const spotName = (sl: string) => { if (slot(sl).kind === 'riser' || slot(sl).kind === 'mouse') return KIND_NAME[slot(sl).kind]; if (slot(sl).kind === 'monitor') return `${KIND_NAME.monitor} ${SLOTS.filter((x) => x.kind === 'monitor').findIndex((x) => x.id === sl) + 1}`; if (isFree(sl)) return `${sideName(sl)}${KIND_NAME[slot(sl).kind]}${t(' · placed freely', ' · 自由摆放')}`; const sp = slot(sl), same = SLOTS.filter((x) => groupOf(x.id) === groupOf(sl)); return `${sideName(sl)}${KIND_NAME[sp.kind]} ${same.indexOf(sp) + 1}`; };
function TunePanel({ id, sl, pool, close, refit, put }: { id: string; sl: string; pool: string[]; close: () => void; refit: () => void; put: (id: string, sl: string) => void }) {
  const grp = groupOf(sl);
  const [scope, setScope] = useState<'here' | 'side' | 'all'>(ownTune(id, sl) ? 'here' : ownTune(id, grp) ? 'side' : ownTune(id, '*') ? 'all' : 'side');
  const [copied, setCopied] = useState(false);
  const target = scope === 'here' ? sl : scope === 'side' ? grp : '*';
  const cur = tuneOf(id, sl), kinds = item(id).fits as string[];
  const set = (p: { k?: number; flip?: boolean; dx?: number; dy?: number; flat?: boolean }) => setTune(id, target, p);
  const nudge = (dx: number, dy: number) => set({ dx: cur.dx + dx, dy: cur.dy + dy });
  const toggleKind = (k: string) => {
    const next = kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k];
    if (!next.length) return;                         // it has to be allowed somewhere
    const same = next.length === defaultFits(id).length && next.every((x) => (defaultFits(id) as string[]).includes(x));
    setFits(id, same && !fitsOverride(id) ? null : next); refit();
  };
  const copy = () => { const txt = JSON.stringify({ tunes: allTunes(), fits: allFits() }, null, 1); void navigator.clipboard?.writeText(txt).then(() => setCopied(true), () => setCopied(false)); };
  const kind = slot(sl).kind;
  return (
    <div className="tune-panel card" onPointerDown={(e) => e.stopPropagation()}>
      <div className="tune-head"><b>{item(id).name || id}</b><span>{spotName(sl)}</span><button className="linkish" onClick={close}>✕</button></div>
      {/* pick any thing you own for this spot, or move this thing to any spot it fits (whatever is there goes to the backpack) */}
      <div className="tune-pick">
        <label>{t('Thing', '物品')}<select value={id} onChange={(e) => put(e.target.value, sl)}>
          {[...new Set([id, ...pool])].filter((p) => p === id || fits(p, sl)).map((p) => ({ p, n: item(p).name || p })).sort((a, b) => a.n.localeCompare(b.n)).map(({ p, n }) => <option key={p} value={p}>{n}</option>)}
        </select></label>
        <label>{t('Spot', '位置')}<select value={sl} onChange={(e) => put(id, e.target.value)}>
          {isFree(sl) && <option value={sl}>{spotName(sl)}</option>}{SLOTS.filter((x) => x.id === sl || fits(id, x.id)).map((x) => <option key={x.id} value={x.id}>{spotName(x.id)}</option>)}
        </select></label>
      </div>
      <div className="tune-sec">{t('Can go on', '能放在哪里')}</div>
      <div className="tune-kinds">{KINDS.map(([k, name]) => (
        <label key={k} className={kinds.includes(k) ? 'on' : ''}><input type="checkbox" checked={kinds.includes(k)} onChange={() => toggleKind(k)} />{name}</label>))}</div>
      <div className="tune-sec">{t('Adjust for', '调节范围')}</div>
      <div className="tune-scope">
        <button className={scope === 'here' ? 'on' : ''} onClick={() => setScope('here')}>{t('This spot', '只这个位置')}</button>
        <button className={scope === 'side' ? 'on' : ''} onClick={() => setScope('side')}>{ZH ? `${sideName(sl)}${KIND_NAME[kind]}` : `${groupOf(sl).endsWith('-l') ? 'Left' : 'Right'} ${KIND_NAME[kind].toLowerCase()}`}</button>
        <button className={scope === 'all' ? 'on' : ''} onClick={() => setScope('all')}>{t('Everywhere', '所有位置')}</button>
      </div>
      <label className="tune-row">{t('Size', '大小')}<input type="range" min={0.4} max={2.5} step={0.05} value={cur.k} onChange={(e) => set({ k: +e.target.value })} /><code>×{cur.k.toFixed(2)}</code></label>
      <div className="tune-row">{t('Facing', '朝向')}<button className="btn ghost small" onClick={() => set({ flip: !cur.flip })}>⇋ {cur.flip ? t('Mirrored', '已翻转') : t('As drawn', '原方向')}</button></div>
      {kind !== 'wall' && <div className="tune-row">{t('Lying', '摆法')}<button className="btn ghost small" onClick={() => set({ flat: !cur.flat })}>{cur.flat ? t('▭ Flat on the surface', '▭ 平放') : t('▯ Standing up', '▯ 立着')}</button></div>}
      <div className="tune-row">{t('Nudge', '微调')}
        <span className="tune-pad"><button onClick={() => nudge(0, -2)}>↑</button><button onClick={() => nudge(-2, 0)}>←</button><button onClick={() => nudge(2, 0)}>→</button><button onClick={() => nudge(0, 2)}>↓</button></span>
        <code>{cur.dx}, {cur.dy}</code></div>
      <div className="tune-foot">
        <button className="btn ghost small" onClick={() => setTune(id, target, null)}>{t('Reset', '重置')}</button>
        <button className="btn small" onClick={copy}>{copied ? t('Copied!', '已复制！') : t('Copy all adjustments', '复制全部调节')}</button>
      </div>
      <small>{t('Narrower settings win: this spot, then this side, then everywhere. Saved in this browser; copy all and send it to me to make it permanent.', '范围越小越优先：这个位置 > 这一侧 > 所有位置。会自动存在这个浏览器里，点「复制全部调节」发给我就能写进游戏。')}</small>
    </div>
  );
}
