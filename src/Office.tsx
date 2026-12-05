import { petSprite } from './deskSlots';
import { useEffect, useMemo, useRef, useState } from 'react';
import { t } from './lang';
import { COWORKERS, Company, CoworkerId, HomeAct, Seat, BATH_TILES } from './data';
import type { PetCorner } from './Desk';
import { drawCare, careArt } from './careArt';
import { drawTvLoop } from './tvLoop';
import { officeClock } from './clock';
import { gEmit } from './Guide';

const A = `${import.meta.env.BASE_URL}assets/`;
const T = 16, S = 3;                        // tile size in map pixels, art scale
export type Tile = [number, number];
interface Grid { w: number; h: number; props?: Record<string, number[]>; walk: string[]; base: number[][]; wallE: Set<number>; wallS: Set<number> }   // base: ground row of the object covering a tile; wallE: thin wall on a tile's right edge
// The map file: one label per tile. '#' wall (fixed), 'S' solid, 'T' tall (walk behind it), '.' free floor.
export interface MapFile { w: number; h: number; labels: string[]; occ: string[]; front: string[]; edges?: [number, number][]; edgesY?: [number, number][]; view?: [number, number, number, number]; props?: Record<string, number[]> }   // view: map-px box the camera frames (a small flat inside the big canvas); edges: thin wall on a tile's right side; edgesY: on its bottom side
function derive(m: MapFile, labels: string[]): Grid {
  const walk = labels.map((r) => [...r].map((c) => (c === '.' || c === 'T' ? '1' : '0')).join(''));
  const base = labels.map((r, y) => [...r].map((c, x) => {
    if (m.front[y][x] === '1') return 99;
    if (m.occ[y][x] !== '1') return 0;
    if (c !== 'T') return y;
    // a tall tile belongs to the object standing below it: its ground row is the first solid tile down the column
    for (let yy = y + 1; yy < m.h && m.occ[yy][x] === '1'; yy++) if (labels[yy][x] !== 'T') return yy;
    return y;
  }));
  return { w: m.w, h: m.h, props: m.props, walk, base, wallE: new Set((m.edges ?? []).map(([x, y]) => y * m.w + x)), wallS: new Set((m.edgesY ?? []).map(([x, y]) => y * m.w + x)) };
}
const QUICK = typeof location !== 'undefined' && location.hash === '#npc-test';   // test aid: coworkers get up right away
const img = (src: string) => { const i = new Image(); i.src = A + src; return i; };
const giftImg = typeof Image !== 'undefined' ? img('ob/office_gift.png') : ({} as HTMLImageElement);

// Shortest paths from one tile to every tile it can reach. Moves go in 8 directions (a diagonal costs 1.41 and
// is only allowed when both tiles beside it are free, so nobody cuts through a corner). `blocked` holds tiles
// that are taken right now by someone else.
// Only straight steps: at a corner a walker stops on the tile, turns to face the new way, then walks on, so they never
// slide sideways or diagonally while facing another way.
const DIRS: [number, number, number][] = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]];
function routes(g: Grid, from: Tile, blocked: Set<number> = new Set()) {
  const n = g.w * g.h, dist = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  const free = (x: number, y: number) => x >= 0 && y >= 0 && x < g.w && y < g.h && g.walk[y][x] === '1' && !blocked.has(y * g.w + x);
  dist[from[1] * g.w + from[0]] = 0;
  for (;;) {
    let c = -1, best = Infinity;
    for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; c = i; }
    if (c < 0) break; done[c] = 1; const cx = c % g.w, cy = Math.floor(c / g.w);
    for (const [dx, dy, cost] of DIRS) {
      const x = cx + dx, y = cy + dy; if (!free(x, y) || (dx && dy && (!free(cx + dx, cy) || !free(cx, cy + dy)))) continue;
      // thin walls: a sideways step may not cross a blocked edge (checked on both rows for a diagonal)
      if (dx && (g.wallE.has(cy * g.w + Math.min(cx, x)) || g.wallE.has(y * g.w + Math.min(cx, x)))) continue;
      if (dy && (g.wallS.has(Math.min(cy, y) * g.w + cx) || g.wallS.has(Math.min(cy, y) * g.w + x))) continue;
      const k = y * g.w + x; if (dist[c] + cost < dist[k]) { dist[k] = dist[c] + cost; prev[k] = c; }
    }
  }
  const pathTo = (t: Tile): Tile[] | null => {
    let k = t[1] * g.w + t[0]; if (!isFinite(dist[k])) return null;
    const p: Tile[] = []; for (; k !== -1; k = prev[k]) p.push([k % g.w, Math.floor(k / g.w)]); return p.reverse();
  };
  // the reachable tile closest to a point in map pixels; between equally close tiles, the one with the shorter walk
  const nearest = (px: number, py: number): Tile => {
    let bt: Tile = from, bd = Infinity, bw = Infinity;
    for (let i = 0; i < n; i++) {
      if (!isFinite(dist[i])) continue; const x = i % g.w, y = Math.floor(i / g.w), d = Math.round(Math.hypot(x * T + 8 - px, y * T + 8 - py));
      if (d < bd || (d === bd && dist[i] < bw)) { bd = d; bw = dist[i]; bt = [x, y]; }
    }
    return bt;
  };
  return { pathTo, nearest };
}

// Anyone who walks: the player and coworkers who are up from their desks
interface Walker { x: number; y: number; cur: Tile; path: Tile[]; dir: number; moving: boolean }
const key2 = (t: Tile) => `${t[0]},${t[1]}`;
const centre = (t: Tile): [number, number] => [t[0] * T + 8, t[1] * T + 8];
const walker = (t: Tile): Walker => ({ x: t[0] * T + 8, y: t[1] * T + 8, cur: t, path: [], dir: 3, moving: false });
// Which way a walker faces, from the tile step they are taking. On a diagonal step they keep facing the way they
// already were if it fits, so they don't flip back and forth on a zig-zag path; otherwise they face sideways.
function stepFacing(w: Walker, sx: number, sy: number) {
  const h = sx > 0 ? 0 : sx < 0 ? 2 : -1, v = sy > 0 ? 3 : sy < 0 ? 1 : -1;
  if (h >= 0 && v >= 0) { if (w.dir !== h && w.dir !== v) w.dir = h; } else if (h >= 0) w.dir = h; else if (v >= 0) w.dir = v;
}
// Turn to face a point, but only when it is clearly in another direction (no flicker when it is close to diagonal).
function faceTo(w: Walker, x: number, y: number) {
  const dx = x - w.x, dy = y - w.y, ax = Math.abs(dx), ay = Math.abs(dy);
  const cur = w.dir === 0 || w.dir === 2 ? 'h' : 'v';
  if (ax < 1 && ay < 1) return;
  if (cur === 'h' ? ay > ax * 1.4 : ax <= ay * 1.4) w.dir = dy > 0 ? 3 : 1; else w.dir = dx > 0 ? 0 : 2;
}
// Move along the path. A walker only leaves a tile centre when the next tile is free; returns 'blocked' if it is not.
function advance(w: Walker, dt: number, speed: number, taken: (t: Tile) => boolean): 'moving' | 'arrived' | 'blocked' | 'idle' {
  if (!w.path.length) { w.moving = false; return 'idle'; }
  const [cx, cy] = centre(w.cur);
  if (Math.abs(w.x - cx) < 0.01 && Math.abs(w.y - cy) < 0.01 && taken(w.path[0])) { w.moving = false; return 'blocked'; }
  const [gx, gy] = centre(w.path[0]), dx = gx - w.x, dy = gy - w.y, d = Math.hypot(dx, dy), step = speed * dt;
  stepFacing(w, w.path[0][0] - w.cur[0], w.path[0][1] - w.cur[1]);
  w.moving = true;
  if (d <= step) { w.x = gx; w.y = gy; w.cur = w.path.shift()!; if (!w.path.length) { w.moving = false; return 'arrived'; } }
  else { w.x += (dx / d) * step; w.y += (dy / d) * step; }
  return 'moving';
}
// tiles a walker holds right now: where it stands and the tile it is stepping into
// a seated coworker takes only the chair's seat tile; the tile behind the chair stays as labelled, so people can pass behind
const seatTile = (id: CoworkerId): Tile => { const [sx, sy, cut] = COWORKERS[id].seat; return [Math.floor(sx / T), Math.floor((cut >= 32 ? sy + 20 : sy + cut - 4) / T)]; };
const seatTiles = (id: CoworkerId, g: Grid, into: Set<number>) => { const [x, y] = seatTile(id); into.add(y * g.w + x); };
const holds = (w: Walker, g: Grid, into: Set<number>) => { into.add(w.cur[1] * g.w + w.cur[0]); if (w.moving && w.path[0]) into.add(w.path[0][1] * g.w + w.path[0][0]); };

interface Npc extends Walker {
  id: CoworkerId; state: 'sit' | 'out' | 'idle' | 'back'; timer: number; alpha: number; home: Tile; wait: number; hold: boolean; sheet: HTMLImageElement; resume?: Tile | null;
  until: number; lastTrip: string;                      // schedule: back to the desk at this clock minute; the trip already taken
  glide: { fx: number; fy: number; tx: number; ty: number; t: number; sit: boolean } | null;   // getting up from / sitting down in the chair (two straight legs)
}

export interface OfficeProps {
  onCoworker: (id: CoworkerId | null, x?: number) => void; frozen: boolean; menu: CoworkerId | null; onPc: () => void;
  startAt?: Tile;      // where the player stands when the office opens (back from the desk: right beside it)
  goDesk?: number;     // bump to walk the player to their desk
  goBoss?: { n: number; id: CoworkerId; via?: string } | null;   // via: a place the two of you then walk to together (Rio: the kitchen)   // walk the player over to a coworker (the boss, for a one-to-one); onBoss fires on arrival
  onBoss?: (id: CoworkerId) => void;
  extras?: { fridge: boolean; surprise: boolean; game?: boolean; workoutDays?: number[]; monthDays?: number; firstDow?: number; deco?: string | null; doing?: string | null; pose?: Seat | null; towel?: boolean; steam?: boolean; dark?: boolean; food?: string | null; pet?: string | null; petWear?: string[]; petFollow?: boolean; petBedside?: boolean; petHeart?: number; petCorner?: PetCorner | null; lamps?: boolean[]; clothes?: HTMLCanvasElement | null; think?: string[] | null };   // a treat waiting in the fridge; the welcome gift still waiting
  onSpot?: (kind: 'food' | 'fridge' | 'surprise' | 'game') => void;
  onAct?: (key: HomeAct, id?: string, action?: string) => void; actLabel?: (key: HomeAct) => string;
  actMenu?: (id: string) => { id: string; label: string }[] | string; onTowelOff?: () => void; onPet?: (bubble?: boolean) => void;
  editing: boolean; labels: string[] | null; onLabels: (rows: string[], defaults: string[]) => void; co: Company;
  playerSheet: HTMLCanvasElement | null;
  tour: { zone: [number, number, number, number]; stop: number } | null;   // welcome tour: host and player walk to this zone; camera zooms in
  onTourArrive: (stop: number) => void;   // both have walked to the stop and stopped
  clockScale: number;                     // 1 = real time; 60 = Fast demo time
}

// tour camera: frame a stop above (or below) the dialog card, or follow a point while walking
const VIEW_W = 720 * 1536 / 1056, K = 720 / 352, OFF = (1280 - VIEW_W) / 2;
const clampCam = (z: number, cx: number, cy: number, sy: number) => ({ z,
  tx: Math.min(-OFF, Math.max(1280 - OFF - VIEW_W * z, VIEW_W / 2 - cx * z)), ty: Math.min(0, Math.max(720 - 720 * z, sy - cy * z)) });
function frame([zx, zy, zw, zh]: [number, number, number, number]) {
  const z = Math.min(2.1, 620 / (zw * K), 380 / (zh * K));
  return clampCam(z, (zx + zw / 2) * K, (zy + zh / 2) * K, zy + zh / 2 > 190 ? 470 : 250);
}
const follow = (mx: number, my: number) => clampCam(2.2, mx * K, my * K, 360);
const fitView = ([x, y, w, h]: [number, number, number, number]) => clampCam(Math.min(1260 / (w * K), 706 / (h * K)), (x + w / 2) * K, (y + h / 2) * K, 360);
const legCache = new WeakMap<object, [string, string]>();
function legCols(sh: CanvasImageSource): [string, string] {
  const hit = legCache.get(sh as object); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = 16; c.height = 32; const x = c.getContext('2d')!; x.drawImage(sh, 18 * 16, 0, 16, 32, 0, 0, 16, 32);
  const px = (a: number, b: number) => { const d = x.getImageData(a, b, 1, 1).data; return d[3] ? `rgb(${d[0]},${d[1]},${d[2]})` : null; };
  const out: [string, string] = [px(5, 28) ?? px(6, 28) ?? '#4a5a8a', px(5, 31) ?? px(4, 31) ?? '#2b2b33']; legCache.set(sh as object, out); return out;
}
const DRESS = 1.4;   // seconds to change out of the towel after the shower
// where the eyes are on the front-facing idle frame of a player sheet, with the skin colour next to them (for closed eyes)
const EYES = new WeakMap<CanvasImageSource, [number, number, string][]>();
function eyesOf(sheet: HTMLCanvasElement | HTMLImageElement): [number, number, string][] {
  const got = EYES.get(sheet); if (got) return got;
  const out: [number, number, string][] = [];
  try {
    const c = document.createElement('canvas'); c.width = 16; c.height = 32; const x = c.getContext('2d')!;
    x.drawImage(sheet, 18 * 16, 0, 16, 32, 0, 0, 16, 32); const d = x.getImageData(0, 0, 16, 32).data;
    const at = (px: number, py: number) => { const i = (py * 16 + px) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
    const skin = (() => { const v = at(8, 21); return `rgb(${v[0]},${v[1]},${v[2]})`; })();
    for (let py = 16; py < 23; py++) for (let px = 2; px < 14; px++) {
      const [r, g, b, a] = at(px, py), [r2, g2, b2] = at(px, py - 1);
      if (a > 0 && r + g + b < 200 && r2 + g2 + b2 > 300 && !out.some(([ox, oy]) => Math.abs(ox - px) < 2 && Math.abs(oy - py) < 3)) out.push([px, py, skin]);
    }
  } catch { /* tainted canvas: leave the eyes as they are */ }
  const res = out.slice(0, 2); if (res.length) EYES.set(sheet, res); return res;
}
export default function Office({ onCoworker, frozen, menu, editing, labels, onLabels, co, playerSheet, tour, onPc, onTourArrive, clockScale, startAt, goDesk, goBoss, onBoss, extras, onSpot, onAct, actLabel = () => '', actMenu, onTowelOff, onPet }: OfficeProps) {
  const poseRef = useRef<Seat | null>(null); const towelOffRef = useRef(onTowelOff); towelOffRef.current = onTowelOff; const dressRef = useRef<number | null>(null); const onPetRef = useRef(onPet); onPetRef.current = onPet;
  const bossRef = useRef<CoworkerId | null>(null), onBossRef = useRef(onBoss); onBossRef.current = onBoss;
  const viaRef = useRef<string | null>(null), withRef = useRef<{ id: CoworkerId; target: Tile; t: number } | null>(null);
  const extrasRef = useRef(extras); extrasRef.current = extras;
  const petRef = useRef<{ x: number; y: number; love: number; mode: string; timer: number; bub: null | number[] } | null>(null);
  // every place with a bubble: mini-games, the treat counter, the fridge, and the welcome gift while it's waiting
  type Spot = { name: string; at: [number, number]; stand: [number, number]; kind: 'game' | 'food' | 'fridge' | 'surprise' | 'act'; key?: HomeAct; id?: string; seat?: Seat };
  const allSpots = (): Spot[] => co.acts ? co.acts.map((a) => ({ ...a, kind: 'act' as const })) : [...co.games.map((g) => ({ ...g, kind: 'game' as const })), { ...co.food, kind: 'food' },
    { ...co.fridge, name: extrasRef.current?.fridge ? t('Something in the fridge!', '冰箱里有东西！') : t('The fridge', '冰箱'), kind: 'fridge' }, ...(extrasRef.current?.surprise ? [{ ...co.surprise, kind: 'surprise' as const }] : [])];
  const arriveRef = useRef(onTourArrive); arriveRef.current = onTourArrive; const scaleRef = useRef(clockScale); scaleRef.current = clockScale;
  const innerRef = useRef<HTMLDivElement>(null);
  const meetRef = useRef<((n: Npc) => void) | null>(null);
  const onPcRef = useRef(onPc); onPcRef.current = onPc;
  const sheetRef = useRef(playerSheet); sheetRef.current = playerSheet;
  const tourRef = useRef<{ zone: [number, number, number, number]; stop: number; pending: boolean; arrived?: boolean; age?: number } | null>(null);
  useEffect(() => { tourRef.current = tour ? { ...tour, pending: true, arrived: false, age: 0 } : tourRef.current ? { ...tourRef.current, stop: -1, pending: true } : null; }, [tour?.stop, tour?.zone[0]]);
  const ref = useRef<HTMLCanvasElement>(null);
  const [map, setMap] = useState<MapFile | null>(null);
  const onCoworkerRef = useRef(onCoworker); onCoworkerRef.current = onCoworker;
  const rows = useMemo(() => (!map ? null : labels && labels.length === map.h ? map.labels.map((r, y) => [...r].map((c, x) => (c === '#' || labels[y][x] === '#' ? c : labels[y][x])).join('')) : map.labels), [map, labels]);
  const grid = useMemo(() => (map && rows ? derive(map, rows) : null), [map, rows]);
  const gridRef = useRef(grid); gridRef.current = grid;
  const editRef = useRef(editing); editRef.current = editing; const rowsRef = useRef(rows); rowsRef.current = rows;
  const [bubble, setBubble] = useState<{ name: string; x: number; y: number; kind: Spot['kind']; key?: HomeAct; id?: string; seat?: Seat; seated?: boolean } | null>(null);
  const sitRef = useRef<string | null>(null);   // the seat the player clicked on: arriving in front of it sits them down
  // the bed: clicking it walks you to the floor nearest where you clicked, and asks there (it doesn't lie you straight down)
  const bedRef = useRef<{ id: string; tile: Tile } | null>(null);
  const hushRef = useRef<string | null>(null);   // "not now" on a spot's bubble: it stays shut until you walk off
  const me = useRef({ ...walker(startAt ?? co.start), goal: null as CoworkerId | null, target: null as Tile | null, wait: 0, stuck: 0, ghost: 0, follow: false, delay: 0, resume: null as Tile | null });
  const npcs = useRef<Npc[] | null>(null);
  const frozenRef = useRef(frozen); frozenRef.current = frozen;
  const menuRef = useRef(menu); menuRef.current = menu;

  useEffect(() => { fetch(A + `office_${co.id}.json`).then((r) => r.json()).then(setMap); }, [co.id]);
  const mapView = useRef<MapFile['view']>(undefined); mapView.current = map?.view;

  useEffect(() => {
    if (!grid) return;
    const g = grid, cv = ref.current!, ctx = cv.getContext('2d')!; ctx.imageSmoothingEnabled = false;
    const bgImg = img(`office_${co.id}.png`), overImg = img(`office_${co.id}_over.png`), fallback = img('player.png');
    const matImg = g.props?.mat ? img(`office_${co.id}_mat.png`) : null;   // home: the yoga mat, unrolled while you work out on it
    let bg: HTMLImageElement | HTMLCanvasElement = bgImg, over: HTMLImageElement | HTMLCanvasElement = overImg, giftGone = false, matP = 0;
    const ready = (i: HTMLImageElement | HTMLCanvasElement) => !(i instanceof HTMLImageElement) || i.complete;
    // the welcome gift sitting on a table in the map picture: once it's opened, paint the table top back over it
    const paintOut = (src: HTMLImageElement) => {
      const gm = co.giftInMap!, c = document.createElement('canvas'); c.width = src.naturalWidth; c.height = src.naturalHeight; const x = c.getContext('2d')!;
      x.drawImage(src, 0, 0);
      for (let r = gm.y0; r <= gm.y1; r++) { const sr = gm.src + (((r - gm.src) % 2) + 2) % 2; x.drawImage(src, gm.x0 * S, sr * S, (gm.x1 - gm.x0 + 1) * S, S, gm.x0 * S, r * S, (gm.x1 - gm.x0 + 1) * S, S); }
      return c;
    };
    // the over layer only says WHICH pixels stand in front of a walker; their colours come from the map picture itself,
    // so the redrawn piece always matches what is on screen (the over export had stale colours: grey glass desks)
    let overM: HTMLCanvasElement | null = null;
    const masked = () => {
      if (!overM && ready(over) && ready(bg)) {
        const c = document.createElement('canvas'); c.width = (bg as HTMLImageElement).naturalWidth || bg.width; c.height = (bg as HTMLImageElement).naturalHeight || bg.height; const x = c.getContext('2d')!;
        x.drawImage(over, 0, 0); x.globalCompositeOperation = 'source-in'; x.drawImage(bg, 0, 0); overM = c;
      }
      return overM;
    };
    const p = me.current;
    // at home: the pet you chose at onboarding has its own day (real time). It sleeps in its bed at night and over lunch,
    // and in between it wanders, comes to sit by you, naps or plays. Click it for a cuddle.
    const petId = extrasRef.current?.pet, wearSfx = petId ? petSprite(petId, extrasRef.current?.petWear ?? []).slice(petId.length) : '', petImg = petId ? img(`ob/pets/${petId}${wearSfx}.png`) : null, petPose = petId ? img(`ob/pets/${petId}_home${wearSfx}.png`) : null;   // wearing a scarf, hat or bow: its own sheets
    const petOpen = routes(g, co.start), petBed = co.petBed ?? null;
    const petTiles: Tile[] = []; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.walk[y][x] === '1' && petOpen.pathTo([x, y])) petTiles.push([x, y]);
    const pt0: Tile = petBed ? petOpen.nearest(petBed[0], petBed[1] + 12) : co.start;
    const pet = petImg && petBed ? { x: petBed[0], y: petBed[1], cur: pt0, path: [] as Tile[], mode: 'bed' as 'bed' | 'walk' | 'sit' | 'play' | 'nap', next: 'bed' as 'bed' | 'sit' | 'play' | 'nap', heart: 0, timer: 6 + Math.random() * 6, flip: false, glide: 0, love: 0, anim: null as null | { kind: 'stretch' | 'yawn'; t: number; then?: 'yawn' }, wasAsleep: true, bub: null as null | number[] } : null;
    petRef.current = pet;
    // coworkers start at their desks; "home" is the free tile right beside the chair, left or right of it on the same row,
    // where they stand up and sit down (never across the desk). Of the two, the one nearer the way out.
    const open = routes(g, co.start);
    const homeOf = (id: CoworkerId): Tile => {
      const [cx, cy] = seatTile(id); let best: Tile | null = null, bestLen = Infinity;
      for (const [x, e] of [[cx - 1, cx - 1], [cx + 1, cx]] as const) {   // e: the tile whose right edge lies between chair and side
        if (x < 0 || x >= g.w || g.walk[cy][x] !== '1' || g.wallE.has(cy * g.w + e)) continue;
        const pth = open.pathTo([x, cy]); if (pth && pth.length < bestLen) { best = [x, cy]; bestLen = pth.length; }
      }
      const [sx, sy] = COWORKERS[id].seat; return best ?? open.nearest(sx, sy + 56);
    };
    if (!npcs.current) npcs.current = co.people.map((id) => {
      const home = homeOf(id);
      return { ...walker(home), id, state: 'sit' as const, timer: 0, alpha: 0, home, wait: 0, hold: false, sheet: img(`npc/${id}.png`), until: 0, lastTrip: '', glide: null };
    });
    const list = npcs.current;
    (window as unknown as { office: unknown }).office = { p, list };   // lets the automated tests read positions
    const up = (n: Npc) => n.state !== 'sit';
    const takenBy = (skip: Walker | null) => { const s = new Set<number>(); for (const n of list) if (n !== skip) { if (up(n)) holds(n, g, s); else seatTiles(n.id, g, s); } if (p !== skip) holds(p, g, s); return s; };
    const key = (t: Tile) => t[1] * g.w + t[0];
    const trail = { route: [] as Tile[], idx: -1, spot: null as Tile | null };   // the guide's route the player is following on the tour
    const pathSet = (w: Walker) => { const k = new Set(w.path.map(key)); k.add(key(w.cur)); return k; };
    const isGuide = (n: Npc) => !!tourRef.current && n.id === co.host;
    // make room: a coworker steps off someone's route to the nearest free tile, then carries on where they were going
    // (they may walk along the other's route to get there, e.g. back out of a narrow way ahead of them, but never stop on it)
    const aside = (w: Walker, keep: Set<number>) => {
      const rt = routes(g, w.cur, takenBy(w)); let best: Tile[] | null = null;
      for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
        const t: Tile = [w.cur[0] + dx, w.cur[1] + dy]; if (keep.has(key(t))) continue;
        const pth = rt.pathTo(t); if (pth && pth.length > 1 && (!best || pth.length < best.length)) best = pth;
      }
      return best;
    };
    const playerAside = (keep: Set<number>) => {
      const best = aside(p, keep); if (!best) return false;
      p.resume = p.target; p.path = best.slice(1); p.follow = false; p.wait = 0.5; return true;
    };
    const stepAside = (w: Npc, keep: Set<number>) => {
      const best = aside(w, keep); if (!best) return false;
      w.resume = w.state === 'back' ? w.home : w.path.length ? w.path[w.path.length - 1] : null;
      w.path = best.slice(1); if (w.state === 'idle') w.state = 'out'; w.wait = 0; return true;
    };

    // the office clock: real time of day (Fast demo time runs it 60x)
    const clockNow = () => officeClock(QUICK ? 60 : scaleRef.current);   // shared with the desk computer
    const seatPoint = (n: Npc): [number, number] => { const [sx, sy] = COWORKERS[n.id].seat; return [sx, sy + 24]; };
    // get up: slide out of the chair to the tile beside the desk, walking, then follow the path
    const standUp = (n: Npc) => { const [fx, fy] = seatPoint(n), [tx, ty] = centre(n.home); Object.assign(n, walker(n.home), { x: fx, y: fy, alpha: 1, glide: { fx, fy, tx, ty, t: 0, sit: false } }); faceTo(n, tx, ty); };
    meetRef.current = (n: Npc) => { standUp(n); n.state = 'idle'; n.timer = 5; n.until = Infinity; n.hold = true; n.wait = 0; };
    // tour camera: follows the guide and the player while they walk; frames the stop once they are there
    const cam = { x: 0, y: 0, z: 1, on: false };
    let raf = 0, last = performance.now(), t = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      const clock = clockNow();

      // ---- the player: never steps onto a tile a coworker holds; walks around them or waits
      // tour: the player follows the guide's footsteps, staying a tile behind; never a shortcut of their own
      if (p.follow && trail.spot && !p.path.length && p.delay <= 0) {
        const hostN = list.find((n) => n.id === co.host), hp = trail.route;
        const hostIdx = hostN ? hp.length - 1 - hostN.path.length : hp.length - 1;     // where the guide is along the route
        if (trail.idx < 0) {                                       // step onto the start of the guide's route once they have left it
          if (hostIdx >= 1 || hp.length <= 1) {
            // step straight onto the guide's trail where it touches the player, so they never cut their own way round
            let j = -1; for (let q = Math.min(hostIdx - 1, hp.length - 1); q >= 0; q--) if (Math.abs(hp[q][0] - p.cur[0]) + Math.abs(hp[q][1] - p.cur[1]) <= 1) { j = q; break; }
            if (j >= 0) { trail.idx = j; if (hp[j][0] !== p.cur[0] || hp[j][1] !== p.cur[1]) p.path = [hp[j]]; }
            else if (!hp.slice(hostIdx).some((t) => Math.abs(t[0] - p.cur[0]) + Math.abs(t[1] - p.cur[1]) <= 1)) {   // (if the trail passes right by, wait for the guide to go by)
              const pth = routes(g, p.cur, takenBy(p)).pathTo(hp[0]); trail.idx = 0; if (pth && pth.length > 1) p.path = pth.slice(1);
            }
          }
        } else if (trail.idx < Math.min(hostIdx - 1, hp.length - 2)) { trail.idx += 1; p.path = [hp[trail.idx]]; }
        else if (hostN && !hostN.path.length && trail.idx >= hp.length - 2) {   // the guide has stopped: take the spot beside them
          const pth = routes(g, p.cur, takenBy(p)).pathTo(trail.spot); trail.spot = null; p.follow = false; if (pth && pth.length > 1) p.path = pth.slice(1);
        }
      }
      if (p.delay > 0) p.delay -= dt;
      else if (p.path.length) {
        // two people walking into each other (a narrow kitchen, a doorway): after a moment you turn sideways and slip
        // past them instead of both standing there
        if ((p.stuck ?? 0) > 1.4 && !p.ghost) { p.ghost = 0.9; p.stuck = 0; }
        if (p.ghost) p.ghost = Math.max(0, p.ghost - dt);
        // walking along with the boss: keep level with them instead of racing ahead
        const pace = () => { const w = withRef.current; if (!w) return 64; const b = list.find((n) => n.id === w.id); return b && p.path.length < b.path.length - 1 ? 28 : 50; };
        const taken = takenBy(p), r = advance(p, dt, pace() * (dressRef.current !== null ? 0.35 : 1),  (tl) => !p.ghost && taken.has(tl[1] * g.w + tl[0]));
        if (r === 'blocked') {
          p.wait -= dt; p.stuck = (p.stuck ?? 0) + dt;
          // a coworker standing still in the way: if they're on the very spot you're going to, they step aside after a
          // moment; if they're only in the way, you turn sideways and slip past them (they stay where they are)
          const blocker = p.stuck > 0.4 ? list.find((n) => up(n) && !n.moving && !n.hold && !isGuide(n) && !COWORKERS[n.id].pet && n.cur[0] === p.path[0][0] && n.cur[1] === p.path[0][1]) : undefined;
          const onGoal = !!blocker && !!p.target && blocker.cur[0] === p.target[0] && blocker.cur[1] === p.target[1];
          if (blocker && onGoal) { if (p.stuck > 0.8 && stepAside(blocker, pathSet(p))) p.stuck = 0; }
          else if (blocker && !p.ghost) { p.ghost = 0.9; p.stuck = 0; }
          if (p.wait <= 0 && p.target && !p.follow) {
            p.wait = 0.3; const rt = routes(g, p.cur, taken); const [tx, ty] = centre(p.target);
            // go round people in the way; settle for the nearest spot only when someone is standing on the target itself
            // someone standing on the target: keep going there (they step aside, or you squeeze in beside them after a moment)
            const onTarget = taken.has(p.target[1] * g.w + p.target[0]);
            const around = (() => { const seats = new Set<number>(); for (const n of list) if (!up(n)) seatTiles(n.id, g, seats); return routes(g, p.cur, seats).pathTo(p.target!); })();
            const path = rt.pathTo(p.target) ?? around ?? (onTarget ? rt.pathTo(rt.nearest(tx, ty)) : null); if (path) p.path = path.slice(1);
          }
        } else if (r === 'arrived' && p.resume) {          // stepped aside to let someone pass: now carry on
          const pth = routes(g, p.cur, takenBy(p)).pathTo(p.resume); p.target = p.resume; p.resume = null; if (pth) p.path = pth.slice(1);
        } else if (r === 'arrived' && p.follow && trail.spot) {   // one footstep done on the tour; the follow step picks the next
          p.stuck = 0;
        } else if (r === 'arrived') {
          if (p.target) gEmit('walked');
          p.target = null; p.stuck = 0; p.follow = false;
          if (trail.route.length && !trail.spot) { const h = list.find((n) => n.id === co.host); if (h) faceTo(p, h.x, h.y); }
          // walking up to your own desk sits you down at it (the close desk view)
          if (!tourRef.current && p.cur[0] === co.pc.stand[0] && p.cur[1] === co.pc.stand[1]) { p.dir = 1; onPcRef.current(); }
          if (p.goal) { const who = list.find((n) => n.id === p.goal)!; const gx = up(who) ? who.x : COWORKERS[who.id].seat[0], gy = up(who) ? who.y : COWORKERS[who.id].seat[1] + 24;
            faceTo(p, gx, gy); const id = p.goal; p.goal = null; if (bossRef.current === id) {
              bossRef.current = null; who.hold = false;
              const via = viaRef.current, place = via ? co.places[via] : null; viaRef.current = null;
              if (!place) onBossRef.current?.(id);
              else {   // "let's grab a coffee": the boss leads the way, you walk along beside them
                if (who.state === 'sit') standUp(who);
                const rtN = routes(g, who.cur, takenBy(who)), nt = rtN.nearest(place[0], place[1]), np = rtN.pathTo(nt);
                const avoid = new Set([nt[1] * g.w + nt[0]]); const rtP = routes(g, p.cur, avoid), pt = rtP.nearest(place[0] + 20, place[1]), pp = rtP.pathTo(pt);
                if (!np || !pp) onBossRef.current?.(id);
                else { who.state = 'out'; who.path = np.slice(1); who.until = Infinity; who.timer = Infinity; who.wait = 0; p.path = pp.slice(1); p.target = pt; p.delay = 0.5; withRef.current = { id, target: pt, t: 0 }; }
              }
            } else onCoworkerRef.current(id, gx); }
        }
      }

      // ---- walking somewhere together with the boss: once you're both there, face each other and start
      const wr = withRef.current;
      if (wr) {
        const who = list.find((n) => n.id === wr.id);
        wr.t += dt;
        if (who && ((!p.path.length && !who.path.length && p.delay <= 0) || wr.t > 30)) { faceTo(p, who.x, who.y); faceTo(who, p.x, p.y); who.state = 'idle'; who.timer = 6; withRef.current = null; onBossRef.current?.(wr.id); }
      }

      // ---- welcome tour: the host and the player walk to the next stop (the first stop: they are simply there)
      const tr = tourRef.current, host = list.find((n) => n.id === co.host);
      if (tr && tr.pending && host) {
        tr.pending = false;
        if (tr.stop < 0) { tourRef.current = null; host.state = 'idle'; host.timer = 0.5; host.until = Infinity; host.hold = false; }   // tour over: the host goes back to their desk
        else {
          const [zx, zy, zw, zh] = tr.zone, cx = zx + zw / 2, cy = zy + zh / 2, first = tr.stop === 0 && host.state === 'sit';
          const open = routes(g, first ? co.start : host.cur, new Set());
          const hostTile = open.nearest(cx - 10, cy);
          const avoid = new Set([hostTile[1] * g.w + hostTile[0]]); for (const n of list) if (n !== host) { if (up(n)) holds(n, g, avoid); else seatTiles(n.id, g, avoid); }
          const playerTile = routes(g, first ? co.start : p.cur, avoid).nearest(cx + 14, cy + 6);
          if (first) { Object.assign(host, walker(hostTile), { state: 'idle' as const, alpha: 1, timer: 1e9, until: Infinity, glide: null }); Object.assign(p, walker(playerTile), { target: null, goal: null }); p.dir = 2; }
          else {
            // plan through people standing about (they make room); only seated coworkers' chairs are off limits
            const seats = new Set<number>(); for (const n of list) if (!up(n)) seatTiles(n.id, g, seats);
            let hp = routes(g, host.cur, takenBy(host)).pathTo(hostTile) ?? routes(g, host.cur, seats).pathTo(hostTile);
            // the guide sets off the way that doesn't go through the player when that's only a few steps longer,
            // so the player can fall in behind them instead of shuffling out of the way first
            if (hp && hp.slice(1).some((t) => key(t) === key(p.cur))) {
              const round = new Set(takenBy(host)); round.add(key(p.cur));
              const alt = routes(g, host.cur, round).pathTo(hostTile); if (alt && alt.length <= hp.length + 4) hp = alt;
            }
            if (hp && hp.slice(1).some((t) => key(t) === key(p.cur))) {     // the player is standing on the guide's way: step aside first
              const best = aside(p, new Set(hp.map(key))); if (best) p.path = best.slice(1);
            }
            if (hp) {
              host.path = hp.slice(1); host.state = 'out'; host.timer = 1e9; host.resume = null;
              // the player follows behind the guide, tile by tile along the guide's own route, then steps to their spot beside them
              trail.route = hp; trail.idx = -1; trail.spot = hp.length >= 2 ? hp[hp.length - 2] : playerTile;   // stop right behind the guide, on their trail
              p.target = playerTile; p.goal = null; p.follow = true; p.delay = 0;
            }
          }
        }
      }

      // ---- coworkers: sit, now and then get up, walk somewhere, stand a while, walk back
      for (const n of list) {
        if (COWORKERS[n.id].pet) continue;                             // Bean stays on her bed
        if (tourRef.current && n.id === co.host) {                     // the tour guide: walks to each stop, then faces the player
          if (n.path.length) {
            const tk = takenBy(n), r = advance(n, dt, 64, (tl) => tk.has(key(tl)));
            if (r === 'blocked') { n.wait += dt; const o = list.find((x) => x !== n && up(x) && !x.moving && !x.hold && key(x.cur) === key(n.path[0]));
              if (n.wait > 0.5 && o && stepAside(o, pathSet(n))) n.wait = 0;
              else if (n.wait > 0.8) {                                   // e.g. the player is in the way: go round, or have the player make room
                const dest = n.path[n.path.length - 1], pth = routes(g, n.cur, tk).pathTo(dest);
                if (pth) { n.path = pth.slice(1); n.wait = 0; }
                else if (key(p.cur) === key(n.path[0]) && !p.moving && !p.follow && playerAside(pathSet(n))) n.wait = 0;
              }
            } else n.wait = 0;
          }
          else if (n.resume) { const pth = routes(g, n.cur, takenBy(n)).pathTo(n.resume); n.resume = null; if (pth) n.path = pth.slice(1); }
          else { n.moving = false; n.state = 'idle'; n.timer = 1e9; faceTo(n, p.x, p.y); }
          n.alpha = 1; continue;
        }
        n.hold = menuRef.current === n.id || p.goal === n.id;          // wait for the player who is coming to talk
        if (n.glide) {                                                 // getting up or sitting down
          const gl = n.glide; gl.t = Math.min(1, gl.t + dt / 0.6);
          // getting up: straight down out of the chair, turn, then sideways to the tile; sitting down is the reverse
          const vFirst = !gl.sit, a = Math.min(1, gl.t * 2), b = Math.max(0, gl.t * 2 - 1);
          if (vFirst) { n.x = gl.fx + (gl.tx - gl.fx) * b; n.y = gl.fy + (gl.ty - gl.fy) * a; }
          else { n.x = gl.fx + (gl.tx - gl.fx) * a; n.y = gl.fy + (gl.ty - gl.fy) * b; }
          const legV = vFirst ? gl.t < 0.5 : gl.t >= 0.5;
          if (legV && Math.abs(gl.ty - gl.fy) > 1) n.dir = gl.ty > gl.fy ? 3 : 1; else if (Math.abs(gl.tx - gl.fx) > 1) n.dir = gl.tx > gl.fx ? 0 : 2;
          if (gl.sit && gl.t >= 0.5) n.dir = 1;        // turns to face the desk as they sit
          n.moving = gl.t < 1;
          if (gl.t >= 1) { n.glide = null; n.moving = false; if (gl.sit) { n.state = 'sit'; n.alpha = 0; } }
          continue;
        }
        if (n.state === 'sit') {
          // the schedule: is it time for one of this coworker's trips?
          const day = Math.floor(clock / 1440), mins = ((clock % 1440) + 1440) % 1440, hour = Math.floor(mins / 60), mh = mins % 60;
          const trip = (COWORKERS[n.id].schedule ?? []).find((e) => (e.h === undefined || e.h === hour) && mh >= e.m && mh < e.m + e.stay);
          const id = trip ? `${day}-${hour}-${trip.m}-${trip.to}` : '';
          if (trip && id !== n.lastTrip && !n.hold && !takenBy(n).has(key(n.home))) {
            const place = co.places[trip.to], rt = routes(g, n.home, takenBy(n)), path = place ? rt.pathTo(rt.nearest(place[0], place[1])) : null;
            n.lastTrip = id;
            if (path && path.length > 1) {
              standUp(n); n.state = 'out'; n.path = path.slice(1); n.wait = 0; n.timer = Infinity;
              n.until = day * 1440 + hour * 60 + trip.m + trip.stay;     // walk back when the trip's time is up
            }
          }
          continue;
        }
        n.alpha = 1;
        if (n.hold) {                                                  // finish the current step, then stand and face the player
          const [hx, hy] = centre(n.cur);
          if (n.moving && n.path[0] && (Math.abs(n.x - hx) > 0.01 || Math.abs(n.y - hy) > 0.01)) { const rest = n.path.slice(1); n.path = [n.path[0]]; advance(n, dt, 40, () => false); n.path = [...n.path, ...rest]; if (n.path.length === rest.length) n.moving = false; }
          else { n.moving = false; faceTo(n, p.x, p.y); }
          continue;
        }
        if (n.state === 'idle') { n.timer -= dt; if (n.timer <= 0 || clock >= n.until) { const path = routes(g, n.cur, takenBy(n)).pathTo(n.home); if (path) { n.path = path.slice(1); n.state = 'back'; n.wait = 0; } else n.timer = 2; } if (n.state === 'idle') continue; }
        const taken = takenBy(n), r = advance(n, dt, withRef.current?.id === n.id ? 50 : 40, (tl) => taken.has(tl[1] * g.w + tl[0]));
        if (r === 'blocked') {
          n.wait += dt;
          const nx = key(n.path[0]), o = list.find((x) => x !== n && up(x) && !COWORKERS[x.id].pet && (key(x.cur) === nx || (x.moving && x.path[0] && key(x.path[0]) === key(n.cur))));
          if (n.wait > 0.6 && o && !o.moving) {
            // the other one makes room (unless they are the tour guide or waiting to talk); otherwise this one does
            if ((!isGuide(o) && !o.hold && stepAside(o, pathSet(n))) || stepAside(n, pathSet(o))) { n.wait = 0; continue; }
          }
          if (n.wait > 0.5) {                                          // look for a way around; give up after a while
            const dest = n.state === 'back' ? n.home : n.path[n.path.length - 1], path = routes(g, n.cur, taken).pathTo(dest);
            if (path) { n.path = path.slice(1); n.wait = 0; }
            else if (n.wait > 3) { if (n.state === 'out') { n.path = []; n.state = 'idle'; n.dir = 3; } n.wait = 0.5; }
          }
        } else { n.wait = 0; if (r === 'arrived' || r === 'idle') {
          if (n.resume) { const pth = routes(g, n.cur, takenBy(n)).pathTo(n.resume); n.resume = null; if (pth && pth.length > 1) { n.path = pth.slice(1); continue; } }
          if (n.state === 'back' && (n.cur[0] !== n.home[0] || n.cur[1] !== n.home[1])) { const pth = routes(g, n.cur, takenBy(n)).pathTo(n.home); if (pth && pth.length > 1) { n.path = pth.slice(1); continue; } }
          if (n.state === 'out') { n.state = 'idle'; n.dir = 3; if (!isFinite(n.until)) n.timer = 4; }   // stay until the trip's time is up
          else if (n.state === 'back' && n.cur[0] === n.home[0] && n.cur[1] === n.home[1]) {        // sit back down: slide into the chair
            const [tx, ty] = seatPoint(n); n.glide = { fx: n.x, fy: n.y, tx, ty, t: 0, sit: true }; faceTo(n, tx, ty);
          }
        } }
      }

      // a mini-game bubble shows only while the player stands at its spot
      if (p.moving || p.path.length) hushRef.current = null;
      const bed = bedRef.current && bedRef.current.tile[0] === p.cur[0] && bedRef.current.tile[1] === p.cur[1] ? allSpots().find((s) => s.id === bedRef.current!.id) : undefined;
      const spot0 = !p.moving && !tourRef.current && !extrasRef.current?.doing && !extrasRef.current?.pose?.lie && !extrasRef.current?.pose?.mode ? bed ?? allSpots().find((s) => (s.stand[0] === p.cur[0] && s.stand[1] === p.cur[1]) || ('also' in s && (s as { also?: [number, number][] }).also?.some(([x, y]) => x === p.cur[0] && y === p.cur[1]))) : undefined;
      const spot = spot0 && hushRef.current === spot0.id ? undefined : spot0;
      const seated = !!poseRef.current;
      setBubble((b) => (spot ? (b && b.name === spot.name && b.id === spot.id && b.seated === seated ? b : { name: spot.name, x: spot.at[0], y: spot.at[1], kind: spot.kind, key: spot.key, id: spot.id, seat: spot.seat, seated }) : b ? null : b));
      // at home: you sit down (or lie on the bed) when you clicked that seat and arrive in front of it; just walking up to
      // it offers a button instead. Walking off stands you up.
      if (p.path.length || p.moving) poseRef.current = null;
      else {
        const here = (a: { stand: [number, number]; also?: [number, number][] }) => (a.stand[0] === p.cur[0] && a.stand[1] === p.cur[1]) || !!a.also?.some(([x, y]) => x === p.cur[0] && y === p.cur[1]);
        const st = co.acts?.find((a) => a.seat && a.id === sitRef.current && here(a)); if (st && !poseRef.current) poseRef.current = st.seat!;
      }
      // out of the bathroom, the towel comes off: back into your own clothes
      // out of the bathroom in a towel: the moment you step through its door you slow down and change back into your clothes
      if (extrasRef.current?.towel && dressRef.current === null) {
        const [bx0, by0, bx1, by1] = BATH_TILES, tx = Math.floor(p.x / T), ty = Math.floor(p.y / T);
        if (tx < bx0 || tx > bx1 || ty < by0 || ty > by1) dressRef.current = t;
      }
      if (dressRef.current !== null && t - dressRef.current >= DRESS) { dressRef.current = null; towelOffRef.current?.(); }

      // ---- welcome tour: tell the screen when both have arrived (then the dialog appears), and move the camera
      const trA = tourRef.current, hostA = list.find((n) => n.id === co.host);
      if (trA && trA.stop >= 0 && !trA.pending && hostA) {
        trA.age = (trA.age ?? 0) + dt;
        if (!trA.arrived && trA.age > 0.6 && !hostA.path.length && !hostA.glide && !p.follow && !p.path.length && !p.moving) { trA.arrived = true; arriveRef.current(trA.stop); }
      }
      if (innerRef.current) {
        let tz = 1, tx = 0, ty = 0;
        if (mapView.current) ({ z: tz, tx, ty } = fitView(mapView.current));
        if (trA && trA.stop >= 0 && hostA) {
          if (trA.arrived) ({ z: tz, tx, ty } = frame(trA.zone));
          else ({ z: tz, tx, ty } = follow((hostA.x + p.x) / 2, (hostA.y + p.y) / 2));
        }
        if (!cam.on) { cam.x = tx; cam.y = ty; cam.z = tz; cam.on = true; }
        const k = 1 - Math.exp(-dt * (trA && !trA.arrived ? 4 : 2.6));
        cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.z += (tz - cam.z) * k;
        innerRef.current.style.transform = Math.abs(cam.z - 1) < 0.002 && Math.abs(cam.x) < 0.5 && Math.abs(cam.y) < 0.5 ? '' : `translate(${cam.x}px, ${cam.y}px) scale(${cam.z})`;
      }

      // ---- draw
      if (co.giftInMap && !giftGone && !extrasRef.current?.surprise && bgImg.complete && overImg.complete) { bg = paintOut(bgImg); over = paintOut(overImg); overM = null; giftGone = true; }
      else if (giftGone && extrasRef.current?.surprise) { bg = bgImg; over = overImg; overM = null; giftGone = false; }   // a new gift (replayed onboarding)
      ctx.globalAlpha = 1; ctx.drawImage(bg, 0, 0);
      const wk = co.acts?.find((a) => a.key === 'workout');
      // the pet's things at home, on the floor: bowls (full or empty), its bed (hay for bunnies and hamsters, old or fresh),
      // the litter box, pee pad or pond in the bathroom (clean or not)
      const pc = extrasRef.current?.petCorner, ps = co.petSpots;
      if (pc && ps && extrasRef.current?.pet) {
        drawCare(ctx, `td_bowl_w${pc.water ? 0 : 1}`, ps.bowls[0], ps.bowls[1], S); drawCare(ctx, `td_bowl_f${pc.food ? 0 : 1}`, ps.bowls[0] + 11, ps.bowls[1], S);
        drawCare(ctx, pc.clean === 'hay' ? `td_hay${pc.dirty ? 0 : 1}` : 'td_bed', ps.bed[0], ps.bed[1], S);
        if (pc.clean !== 'hay') drawCare(ctx, `td_${pc.clean}${pc.dirty ? 0 : 1}`, ps.clean[0], ps.clean[1], S);
      }
      if (g.props?.tv) { const [tx0, ty0, tw0, th0] = g.props.tv as unknown as number[]; drawTvLoop(ctx, tx0 * S, ty0 * S, tw0 * S, th0 * S, t); ctx.imageSmoothingEnabled = false; }
      // the yoga mat: walk up beside it and it unrolls itself (rolls back up when you leave); out flat while you work out
      if (matImg?.complete && wk && g.props?.mat) {
        const want = (p.cur[0] === wk.stand[0] && p.cur[1] === wk.stand[1] && !p.path.length && !p.moving) || extrasRef.current?.pose?.mode === 'workout' ? 1 : 0;
        matP = want ? Math.min(1, matP + dt / 0.9) : Math.max(0, matP - dt / 0.7);
        if (matP > 0) {
          const [mx0, my0] = g.props.mat, mw = matImg.width, mh = matImg.height, e = matP < 1 ? 1 - (1 - matP) ** 2 : 1, h = Math.round(mh * e / S) * S;
          // the rolled-up mat standing in the corner is gone (laid down): floor from just below covers it
          if (ready(bg)) ctx.drawImage(bg, (mx0 - 1) * S, (my0 + 22) * S, mw + 2 * S, 22 * S, (mx0 - 1) * S, (my0 - 2) * S, mw + 2 * S, 22 * S);
          if (h > 0) ctx.drawImage(matImg, 0, 0, mw, h, mx0 * S, my0 * S, mw, h);
          if (e < 1) {   // the roll, getting thinner as it unrolls
            const rh = Math.max(2, Math.round(9 * (1 - e) + 3)) * S, ry = my0 * S + h - rh / 2;
            ctx.fillStyle = '#5b4c9c'; ctx.beginPath(); ctx.roundRect(mx0 * S - 3, ry, mw + 6, rh, rh / 2); ctx.fill();
            ctx.fillStyle = '#9b8ce0'; ctx.beginPath(); ctx.roundRect(mx0 * S, ry + 3, mw, rh - 6, Math.max(1, rh / 2 - 3)); ctx.fill();
            ctx.fillStyle = '#b8acf0'; ctx.fillRect(mx0 * S + 3, ry + 4, mw - 6, Math.max(2, rh / 4));
          }
        }
      }
      if (co.acts && extrasRef.current?.workoutDays) {   // the workout calendar on the bedroom wall: this month, a tick for every day you worked out
        const ex2 = extrasRef.current, cx = 166 * S, cy = 64 * S, n = ex2.monthDays ?? 31, f = ex2.firstDow ?? 0, done = new Set(ex2.workoutDays);
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(cx + 3, cy + 3, 16 * S, 20 * S);
        ctx.fillStyle = '#fffdf6'; ctx.fillRect(cx, cy, 16 * S, 20 * S); ctx.strokeStyle = '#5b4a3a'; ctx.lineWidth = 3; ctx.strokeRect(cx + 1.5, cy + 1.5, 16 * S - 3, 20 * S - 3);
        ctx.fillStyle = '#e36f6f'; ctx.fillRect(cx + 3, cy + 3, 16 * S - 6, 4 * S);   // red header band
        ctx.fillStyle = '#5b4a3a'; ctx.fillRect(cx + 7 * S, cy - 2 * S, 2 * S, 3 * S);   // the nail and string
        for (let d = 1; d <= n; d++) { const k = d - 1 + f, gx = cx + 3 + 3 + (k % 7) * 5.4, gy = cy + 4 * S + 6 + Math.floor(k / 7) * 7;
          if (done.has(d)) { ctx.fillStyle = '#3fa66b'; ctx.fillRect(gx, gy, 4, 5); } else { ctx.fillStyle = '#d8cbb8'; ctx.fillRect(gx + 1, gy + 2, 2, 2); } }
      }
      if (editRef.current && rowsRef.current) {     // label editor: colour every tile by its label
        const col: Record<string, string> = { '#': 'rgba(40,30,40,.55)', S: 'rgba(230,50,50,.45)', T: 'rgba(255,210,0,.6)', '.': 'rgba(60,200,90,.35)' };
        rowsRef.current.forEach((r, y) => [...r].forEach((c, x) => { ctx.fillStyle = col[c]; ctx.fillRect(x * 48 + 2, y * 48 + 2, 44, 44); }));
        ctx.fillStyle = '#2a1f2a'; g.wallE.forEach((k) => ctx.fillRect(((k % g.w) + 1) * 48 - 4, Math.floor(k / g.w) * 48, 8, 48));   // thin walls
        g.wallS.forEach((k) => ctx.fillRect((k % g.w) * 48, (Math.floor(k / g.w) + 1) * 48 - 4, 48, 8));
        raf = requestAnimationFrame(tick); return;
      }
      if (!tourRef.current) {                       // your computer: the screen glows softly so you can find it
        const [gx, gy] = co.pc.at, a = 0.25 + 0.2 * Math.sin(t * 2.4);
        ctx.fillStyle = `rgba(150,210,255,${a})`; ctx.beginPath(); ctx.ellipse(gx * S, gy * S - 8, 34, 26, 0, 0, 7); ctx.fill();
      }
      if (extrasRef.current?.surprise) {   // the welcome gift on a table (in the map picture, or drawn here): two little twinkles beside it
        const [gx, gy] = co.surprise.at;
        if (!co.giftInMap && giftImg.complete) ctx.drawImage(giftImg, Math.round(gx - giftImg.width / 2) * S, (gy - giftImg.height) * S, giftImg.width * S, giftImg.height * S);
        for (let i = 0; i < 2; i++) { const a = 0.5 + 0.5 * Math.sin(t * 4 + i * 2.5), sx = gx * S + (i ? 26 : -24), sy = gy * S - (i ? 46 : 30);
          ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff6c8'; ctx.translate(sx, sy); ctx.rotate(t * (i ? -1 : 1));
          ctx.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? 3 : 9, an = (k * Math.PI) / 4; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.fill(); ctx.restore(); }
      }
      if (extrasRef.current?.fridge) {           // something in the fridge: a little twinkle on the door
        const [fx, fy] = co.fridge.at, a = 0.5 + 0.5 * Math.sin(t * 4);
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff6c8'; ctx.translate(fx * S + 14, fy * S + 10); ctx.rotate(t);
        ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 4 : 11, an = (i * Math.PI) / 4; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.fill(); ctx.restore();
      }
      if (p.target && !tourRef.current) {           // click marker and the dotted path (not on the tour)
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.strokeStyle = '#c9962e'; ctx.lineWidth = 3;
        for (const [px, py] of p.path) { ctx.beginPath(); ctx.arc(px * T * S + 24, py * T * S + 24, 6, 0, 7); ctx.fill(); ctx.stroke(); }
        const [mx, my] = p.target; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(mx * T * S + 24, my * T * S + 24, 22, 10, 0, 0, 7); ctx.stroke();
      }
      // everyone is drawn back to front; after each walker, objects standing in front of them are drawn again on top
      // two people on (nearly) the same spot, passing in a narrow gap or sharing a counter: each leans to one side so they
      // stand or pass side by side instead of on top of each other (drawing only; where they really are doesn't change)
      const side = new Map<Walker, [number, number]>();
      if (!co.acts) { const ups: Walker[] = [p, ...list.filter((n) => up(n) && !COWORKERS[n.id].pet)];
        for (let i = 0; i < ups.length; i++) for (let j = i + 1; j < ups.length; j++) { const a = ups[i], b = ups[j], dx = b.x - a.x, dy = b.y - a.y;
          if (Math.abs(dx) >= 11 || Math.abs(dy) >= 11) continue;
          const along = a.moving ? (a.dir === 0 || a.dir === 2 ? 'x' : 'y') : b.moving ? (b.dir === 0 || b.dir === 2 ? 'x' : 'y') : 'y';   // dir 0 right, 2 left
          const k = (1 - Math.max(Math.abs(dx), Math.abs(dy)) / 11), sg = (along === 'x' ? dy : dx) >= 0 ? 1 : -1;
          const o: [number, number] = along === 'x' ? [0, 5 * k * sg] : [6 * k * sg, 0];
          const oa = side.get(a) ?? [0, 0], ob = side.get(b) ?? [0, 0]; side.set(a, [oa[0] - o[0], oa[1] - o[1]]); side.set(b, [ob[0] + o[0], ob[1] + o[1]]); } }
      const drawWalker = (w: Walker, sh: CanvasImageSource, alpha: number) => {
        const [ox, oy] = side.get(w) ?? [0, 0];
        const frame = w.dir * 6 + (Math.floor(t * (w.moving ? 10 : 4)) % 6), px = Math.round((w.x + ox - 8) * S), py = Math.round((w.y + oy + 8 - 32) * S);
        ctx.globalAlpha = alpha; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(px + 24, py + 94, 18, 6, 0, 0, 7); ctx.fill();
        ctx.drawImage(sh, frame * 16, w.moving ? 32 : 0, 16, 32, px, py, 48, 96); ctx.globalAlpha = 1;
        const feet = Math.floor(w.y / T);
        const om = masked();
        if (om) for (let cy = feet - 2; cy <= feet + 1; cy++) for (let cx = Math.floor((w.x - 8) / T); cx <= Math.floor((w.x + 7) / T); cx++) {
          if (cy < 0 || cx < 0 || cy >= g.h || cx >= g.w || g.base[cy][cx] <= feet) continue;
          ctx.drawImage(om, cx * T * S, cy * T * S, T * S, T * S, cx * T * S, cy * T * S, T * S, T * S);
        }
      };
      if (tourRef.current && tourRef.current.stop >= 0 && tourRef.current.arrived) {          // highlight the stop once they are there
        const [zx, zy, zw, zh] = tourRef.current.zone; ctx.fillStyle = 'rgba(255,236,150,.16)'; ctx.fillRect(zx * S, zy * S, zw * S, zh * S);
        ctx.strokeStyle = 'rgba(242,193,78,.95)'; ctx.lineWidth = 6; ctx.strokeRect(zx * S + 3, zy * S + 3, zw * S - 6, zh * S - 6);
      }
      const sheet = sheetRef.current ?? fallback;
      const pose = extrasRef.current?.pose ?? poseRef.current, ex = extrasRef.current;
      const drawPlayer = () => {
        if (!pose && dressRef.current !== null && ex?.clothes) {                 // changing: the towel fades into your clothes, with a little sparkle
          const k = Math.min(1, (t - dressRef.current) / DRESS);
          drawWalker(p, sheet, 1 - k); drawWalker(p, ex.clothes, k);
          ctx.fillStyle = '#fff6c8';
          for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + t * 4, rr = 14 + Math.sin(t * 6 + i) * 3, sz = 3 + (i % 2) * 2;
            ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9; ctx.fillRect((p.x + Math.cos(a) * rr * 0.7) * S - sz / 2, (p.y - 12 + Math.sin(a) * rr) * S - sz / 2, sz, sz); }
          ctx.globalAlpha = 1; return;
        }
        if (!pose) { drawWalker(p, sheet, 1); return; }
        const f = pose.dir * 6 + (Math.floor(t * 3) % 6), px = Math.round((pose.x - 8) * S), py = Math.round((pose.y - 24) * S);
        if (pose.mode === 'toilet') {
          // on the loo, facing out: the top half as usual, the thighs hidden (they point at you), shins and shoes in front
          // of the bowl. Every few seconds a push: a little shake and a bead of sweat.
          const fr = 18 * 16, push = t % 3.2 > 2, j = push ? (Math.floor(t * 18) % 2 ? S : -S) : 0;
          // (the sprite: a big head on rows 10-24, the body 24-28, the legs 28-32: cut only below the body)
          ctx.drawImage(sheet, fr, 0, 16, 28, px + j, py + 2 * S, 48, 28 * S);
          ctx.drawImage(sheet, fr, 29, 16, 3, px, py + 30 * S, 48, 3 * S);
          if (push) { const k = (t % 3.2 - 2) / 1.2; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#8fd0ff';
            for (const sx0 of [-7, 8]) { const dx = (pose.x + sx0) * S, dy = (pose.y - 10 + k * 6) * S; ctx.fillRect(dx, dy, S, 2 * S); ctx.fillRect(dx - S / 2, dy + S, 2 * S, S); }
            ctx.globalAlpha = 1; }
          return;
        }
        if (pose.mode === 'workout') {
          // on the mat, round and round: squats, then jumping on the spot, then a side stretch (four seconds each),
          // counting the reps overhead, with a drop of sweat now and then
          const fr = 18 * 16, ph = Math.floor(t / 4) % 3, u = (t % 4) / 4, n = Math.floor(u * 4) + 1;
          ctx.fillStyle = 'rgba(40,30,60,.18)'; ctx.beginPath(); ctx.ellipse(pose.x * S, (pose.y + 8) * S, 8 * S, 2.5 * S, 0, 0, 7); ctx.fill();
          // (the sprite: a big head on rows 10-24, the body 24-28, the legs 28-32. Only ever cut below the body, and move
          // the pieces in whole pixels: cutting through the head or turning it tears the face apart)
          let headY = pose.y - 14;
          if (ph === 0) {            // squats: head and body sink, the legs fold (twice round in four seconds)
            const d = Math.round(((1 - Math.cos(u * Math.PI * 4)) / 2) * 3);
            ctx.drawImage(sheet, fr, 0, 16, 27, px, py + d * S, 48, 27 * S);
            ctx.drawImage(sheet, fr, 27, 16, 5, px, py + (27 + d) * S, 48, (5 - d) * S);
            headY += d;
          } else if (ph === 1) {     // jumping on the spot, legs going
            const hop = Math.round(Math.abs(Math.sin(u * Math.PI * 4)) * 6);
            ctx.drawImage(sheet, (18 + (Math.floor(t * 8) % 6)) * 16, 0, 16, 32, px, py - hop * S, 48, 32 * S);
            headY -= hop;
          } else {                   // a side stretch: the top half leans one way, then the other; the legs stay planted.
            // Moved in whole pixels, never turned (turning pixel art at this size tears the face apart): the chest goes
            // a little way over, the head a little further and dips a touch
            const l = Math.round(Math.sin(u * Math.PI * 2) * 2), dip = Math.abs(l) > 1 ? 1 : 0;
            ctx.drawImage(sheet, fr, 27, 16, 5, px, py + 27 * S, 48, 5 * S);
            ctx.drawImage(sheet, fr, 24, 16, 3, px + Math.round(l / 2) * S, py + 24 * S, 48, 3 * S);
            ctx.drawImage(sheet, fr, 0, 16, 24, px + l * S, py + dip * S, 48, 24 * S);
            headY += dip;
          }
          ctx.font = '700 22px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.globalAlpha = 1 - (u * 4 % 1) * 0.6; ctx.lineWidth = 5; ctx.strokeStyle = '#3b2e2a'; ctx.fillStyle = '#fff3b0';
          ctx.strokeText(String(n), (pose.x + 12) * S, (headY - 2 - (u * 4 % 1) * 4) * S); ctx.fillText(String(n), (pose.x + 12) * S, (headY - 2 - (u * 4 % 1) * 4) * S);
          if (u > 0.5) { const k = (u - 0.5) * 2; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#8fd0ff'; const dx = (pose.x - 7) * S, dy = (headY + 6 + k * 8) * S; ctx.fillRect(dx, dy, S, 2 * S); ctx.fillRect(dx - S / 2, dy + S, 2 * S, S); }
          ctx.globalAlpha = 1;
          return;
        }
        if (pose.lie) {
          // in bed, on your back: the whole head on the pillow (top of the head towards the headboard), face showing;
          // the quilt pulled up to the chin, the body a soft bump under it
          const hx = pose.x - 2, hy = pose.y, br = ex?.dark ? Math.sin(t * 1.3) * 0.6 : 0;
          ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.beginPath(); ctx.ellipse((pose.x + 21) * S, (hy + 1) * S, 22 * S, (10 + br * 0.3) * S, 0, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.ellipse((pose.x + 20) * S, (hy - 3 - br * 0.4) * S, 18 * S, 4.5 * S, 0, 0, 7); ctx.fill();
          ctx.save(); ctx.translate(hx * S, hy * S); ctx.rotate(-Math.PI / 2);
          ctx.drawImage(sheet, 18 * 16, 8, 16, 15, -24, -24, 48, 45);   // the head only (stops above the collar)
          if (ex?.dark) {                                                       // asleep: eyes closed
            const ey = eyesOf(sheet);
            for (const [ex0, ey0, skin] of ey) { ctx.fillStyle = skin; ctx.fillRect((ex0 - 8) * 3 - 1, (ey0 - 16) * 3, 5, 7); }
            ctx.fillStyle = '#3a2e33'; for (const [ex0, ey0] of ey) ctx.fillRect((ex0 - 8) * 3 - 2, (ey0 - 16) * 3 + 4, 7, 2);
          }
          ctx.restore();
          // the quilt comes right up to the chin: nothing else shows
        } else if (pose.dir === 0 || pose.dir === 2) {                           // side-on on a chair: body, then lap and shins
          // head and the whole body down to the hips (sprite rows 0-28), then the thighs forward along the seat and the shins down
          ctx.drawImage(sheet, f * 16, 0, 16, 29, px, py + 6, 48, 87);
          const fwd = pose.dir === 0 ? 1 : -1, [pc, sc] = legCols(sheet);
          const lap = [px + 24 + (fwd > 0 ? -3 : -21), py + 84, 24, 9], shin = [px + 24 + fwd * 18 - 4, py + 87, 9, 14];
          ctx.fillStyle = '#2a2234'; for (const [a, b, w, h] of [lap, shin]) ctx.fillRect(a - 2, b - 2, w + 4, h + 4);
          ctx.fillStyle = pc; ctx.fillRect(lap[0], lap[1], lap[2], lap[3]); ctx.fillRect(shin[0], shin[1], shin[2], shin[3] - 5);
          ctx.fillStyle = sc; ctx.fillRect(shin[0] + (fwd > 0 ? 0 : -3), shin[1] + shin[3] - 5, shin[2] + 3, 5);
        } else ctx.drawImage(sheet, f * 16, 0, 16, 32, px, py, 48, 96);
        if (pose.cover && !pose.lie && ready(bg)) { const [cx, cy, cw, ch] = pose.cover; ctx.drawImage(bg, cx * S, cy * S, cw * S, ch * S, cx * S, cy * S, cw * S, ch * S); }
      };
      const order: { y: number; draw: () => void }[] = [{ y: pose ? pose.y + 6 : p.y, draw: drawPlayer }];
      for (const n of list) {
        const [sx, sy, cut] = COWORKERS[n.id].seat; const seated = n.state === 'sit' && !n.glide ? 1 : 0;
        if (COWORKERS[n.id].pet) { order.push({ y: sy + 16, draw: () => ctx.drawImage(n.sheet, (Math.floor(t * 1.2) % 2) * 16, 0, 16, 20, (sx - 8) * S, sy * S, 48, 60) }); continue; }
        if (seated > 0.01) order.push({ y: sy + 20, draw: () => {
          ctx.globalAlpha = seated; const f = Math.floor(t * 4 + sx) % 6;
          // the sitting row of the sheet (lap, shins and shoes), sat 2 px lower than standing; a table in front may hide the legs
          if (n.sheet.naturalHeight >= 96) { const show = COWORKERS[n.id].seat[3] ?? 32; ctx.drawImage(n.sheet, f * 16, 64, 16, show, (sx - 8) * S, (sy + 2) * S, 48, show * S); }
          else ctx.drawImage(n.sheet, (18 + f) * 16, 0, 16, cut, (sx - 8) * S, sy * S, 48, cut * S);
          ctx.globalAlpha = 1;
          // a full-height sitter (reception) has the counter drawn back over the legs
          const om = masked(); if (cut >= 32 && om) { const ry = Math.floor((sy + 32) / T) * T * S; ctx.drawImage(om, (sx - 16) * S, ry, 96, 96, (sx - 16) * S, ry, 96, 96); }
        } });
        if (!seated) order.push({ y: n.y, draw: () => drawWalker(n, n.sheet, 1) });
      }
      if (pet && petImg && petPose && petBed) {
        // the pet's day: asleep in its bed 21:00-7:00 and over lunch (and whenever you are asleep); otherwise it rests in
        // the bed, wanders, comes to sit beside you or plays. Getting up from a sleep it stretches, then yawns.
        const hr = new Date().getHours(), sleepy = hr >= 21 || hr < 7 || (hr >= 13 && hr < 14) || !!ex?.dark;
        // affection: past tier 4 it follows you about at home; at tier 5 it sleeps on the floor by your bed while you sleep.
        // A care action (water, food...) pops hearts over it.
        if ((ex?.petHeart ?? 0) !== pet.heart) { pet.heart = ex?.petHeart ?? 0; pet.love = 1.6; }
        const bedAct = ex?.petBedside && ex?.dark ? co.acts?.find((a) => a.id === 'bed') : undefined, bedSide: Tile | null = bedAct ? petOpen.nearest(...centre(bedAct.stand as Tile)) : null;
        const goTo = (to: Tile, then: 'bed' | 'sit' | 'play' | 'nap') => { const pth = routes(g, pet.cur, new Set()).pathTo(to); if (pth && pth.length > 1) { pet.path = pth.slice(1); pet.mode = 'walk'; pet.next = then; } else { pet.mode = then === 'bed' ? 'walk' : then; pet.next = then; if (then === 'bed') pet.path = []; } pet.timer = 8 + Math.random() * 10; };
        if (pet.anim) { pet.anim.t += dt; if (pet.anim.t > (pet.anim.kind === 'stretch' ? 1.8 : 1.5)) pet.anim = pet.anim.then ? { kind: pet.anim.then, t: 0 } : null; }
        else if (pet.mode === 'walk') {
          if (pet.path.length) {
            const [tx, ty] = centre(pet.path[0]), dx = tx - pet.x, dy = ty - pet.y, d = Math.hypot(dx, dy), v = 30 * dt;
            if (Math.abs(dx) > 0.3) pet.flip = dx < 0;
            if (d <= v) { pet.x = tx; pet.y = ty; pet.cur = pet.path.shift()!; } else { pet.x += (dx / d) * v; pet.y += (dy / d) * v; }
          } else if (pet.next === 'bed') {                                          // hop into the bed
            const dx = petBed[0] - pet.x, dy = petBed[1] - pet.y, d = Math.hypot(dx, dy), v = 26 * dt;
            if (d <= v) { pet.x = petBed[0]; pet.y = petBed[1]; pet.mode = 'bed'; } else { pet.x += (dx / d) * v; pet.y += (dy / d) * v; pet.flip = dx < 0; }
          } else { pet.mode = pet.next; if (pet.mode === 'sit' && Math.random() < 0.3) pet.anim = { kind: 'yawn', t: -1.5 - Math.random() * 3 }; }
        } else {
          pet.timer -= dt;
          const far = Math.abs(pet.cur[0] - p.cur[0]) + Math.abs(pet.cur[1] - p.cur[1]);
          if (!sleepy && ex?.petFollow && far > 2 && pet.timer > 0.8) pet.timer = 0.8;            // you walked off: it trots after you
          if (bedSide) { if (pet.mode !== 'nap') goTo(bedSide, 'nap'); }
          else if (sleepy && pet.mode !== 'bed') goTo(pt0, 'bed');
          else if (!sleepy && pet.timer <= 0 && ex?.petFollow && far > 1) {
            const near = petTiles.filter((q) => { const d = Math.abs(q[0] - p.cur[0]) + Math.abs(q[1] - p.cur[1]); return d >= 1 && d <= 2; });
            goTo(near.length ? near[Math.floor(Math.random() * near.length)] : pt0, 'sit'); pet.timer = 2 + Math.random() * 3;
          }
          else if (!sleepy && pet.timer <= 0) {
            const r = Math.random();
            if (r < 0.4) goTo(petTiles[Math.floor(Math.random() * petTiles.length)], Math.random() < 0.5 ? 'sit' : 'play');
            else if (r < 0.7) { const nb = petTiles.filter((q) => Math.abs(q[0] - p.cur[0]) + Math.abs(q[1] - p.cur[1]) === 1); goTo(nb.length ? nb[Math.floor(Math.random() * nb.length)] : pt0, 'sit'); }
            else goTo(pt0, 'bed');
          }
        }
        if (pet.anim && pet.anim.t < 0) { /* waiting a moment before a yawn */ }
        if (pet.mode === 'sit' && !pet.path.length && !pet.anim) pet.flip = p.x < pet.x;
        pet.love = Math.max(0, pet.love - dt);
        const pcx = ex?.petCorner, needy = !!pcx && (pcx.water || pcx.food || pcx.dirty);   // wanting something keeps it awake (by day)
        const onBed = pet.mode === 'bed', asleep = (onBed && (sleepy || (!needy && Math.floor(t / 20) % 3 !== 2))) || (pet.mode === 'nap' && !pet.path.length);
        if (pet.wasAsleep && !asleep && !pet.anim) pet.anim = { kind: 'stretch', t: 0, then: 'yawn' };   // waking up
        pet.wasAsleep = asleep;
        order.push({ y: onBed ? petBed[1] + 4 : pet.y + 2, draw: () => {
          // side-on sheet (tools/pet_home.py), 24x18 cells drawn at 2 canvas px a pixel: 0-1 stand/blink, 2-5 move,
          // 6 lying awake, 7-8 asleep, 9-10 stretch, 11-12 yawn
          const W = 48, H = 36, play = pet.mode === 'play' && !pet.anim, hop = play ? Math.abs(Math.sin(t * 6)) * 4 : 0;
          const src = petPose;
          let fr = Math.floor(t * 0.5) % 6 === 0 && (t * 0.5) % 1 < 0.15 ? 1 : 0;     // stand, with a blink now and then
          if (pet.anim && pet.anim.t >= 0) fr = pet.anim.kind === 'stretch' ? 9 + (pet.anim.t < 0.9 ? 0 : 1) : 11 + (pet.anim.t > 0.35 && pet.anim.t < 1.15 ? 1 : 0);
          else if (pet.mode === 'walk') fr = 2 + (Math.floor(t * (/bunny|frog/.test(petId ?? '') ? 6 : /hamster/.test(petId ?? '') ? 11 : 8)) % 4);
          else if (asleep) fr = 7 + (Math.floor(t * 0.7) % 2);
          else if (onBed) fr = 6;
          const px = pet.x * S, py = (pet.y + 4 - hop) * S - H;
          ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(px, (pet.y + 3) * S, 17, 4, 0, 0, 7); ctx.fill();
          ctx.save(); ctx.translate(px, py); if (pet.flip) ctx.scale(-1, 1); ctx.drawImage(src, fr * 24, 0, 24, 18, -W / 2, 0, W, H); ctx.restore();
          if (asleep) { ctx.fillStyle = ex?.dark ? '#dfe6ff' : '#5a4a7a'; ctx.font = '700 18px "Pixelify Sans", monospace'; for (let i = 0; i < 2; i++) { const k = (t * 0.4 + i / 2) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); ctx.fillText('z', px + 10 + k * 10, py + 30 - k * 18); } ctx.globalAlpha = 1; }
          if (play) { ctx.font = '20px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#5a4a7a'; ctx.fillText('♪', px + 20, py - 2 - Math.sin(t * 3) * 4); }
          if (pet.love > 0) { ctx.font = '22px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) { const k = (1.6 - pet.love + i * 0.25) % 1.6 / 1.6; ctx.globalAlpha = 1 - k; ctx.fillText('❤️', px + (i - 1) * 16, py - 4 - k * 36); } ctx.globalAlpha = 1; }
          // it needs something (and is awake): a little bubble over it; tapping the bubble goes straight to it
          const pc = ex?.petCorner, need = pc ? (pc.water ? 'water' : pc.food ? 'food' : pc.dirty ? pc.clean : null) : null;
          pet.bub = null;
          if (need && !asleep && pet.love <= 0 && careArt()) { const bob = Math.round(Math.sin(t * 3) * 2), bx = Math.round(px / 2 - 14), by = Math.round(py / 2 - 27 + bob);
            ctx.save(); ctx.scale(2, 2); drawCare(ctx, `bub_${need}`, bx, by, 1); ctx.restore(); pet.bub = [bx * 2 / S, by * 2 / S, (bx + 29) * 2 / S, (by + 28) * 2 / S]; }
        } });
      }
      order.sort((a, b) => a.y - b.y).forEach((o) => o.draw());
      for (const s of co.games) {                 // play markers, on top of desks and people so they're always findable
        const x = s.at[0] * S, y = s.at[1] * S - 40 + Math.sin(t * 3) * 3;
        ctx.fillStyle = 'rgba(255,236,150,.55)'; ctx.beginPath(); ctx.arc(x, y, 24, 0, 7); ctx.fill();
        ctx.fillStyle = '#f2c14e'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 5, y - 8); ctx.lineTo(x - 5, y + 8); ctx.lineTo(x + 9, y); ctx.fill();
      }
      if (ex?.food) {                                                          // the meal on the little table
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#9a9a9a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(300 * S, 266 * S, 22, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.font = '30px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ex.food, 300 * S, 262 * S);
      }
      if (ex?.steam) {
        // in the shower: the glass mists over and a thick cloud of steam hides everything from the shoulders to the knees,
        // so only the wet hair and the feet show; lighter puffs keep rising off it
        const pz = ex.pose ?? { x: p.x, y: p.y }, cx = pz.x, cy = pz.y;
        ctx.fillStyle = 'rgba(236,244,250,.35)'; ctx.fillRect((cx - 13) * S, (cy - 20) * S, 26 * S, 30 * S);
        const blob = (x: number, y: number, r: number, al: number) => { ctx.globalAlpha = al; ctx.beginPath(); ctx.arc(x * S, y * S, r * S, 0, 7); ctx.fill(); };
        ctx.fillStyle = '#f4f7fa';
        for (let i = 0; i < 9; i++) { const a = t * 0.9 + i * 0.7; blob(cx - 6.5 + (i % 3) * 6.5 + Math.sin(a) * 0.8, cy + 2 + Math.floor(i / 3) * 3.6 + Math.cos(a * 1.3) * 0.5, 4.6 + Math.sin(a * 0.7) * 0.4, 0.97); }
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 6; i++) { const a = t * 1.1 + i; blob(cx - 5 + (i % 3) * 5 + Math.sin(a) * 1.2, cy + 3 + Math.floor(i / 3) * 4, 3.2, 0.9); }
        for (let i = 0; i < 8; i++) { const k = (t * 0.35 + i / 8) % 1; blob(cx - 9 + (i % 5) * 4.5 + Math.sin(t * 1.7 + i) * 2, cy - 6 - k * 26, 2.5 + k * 4.5, Math.sin(k * Math.PI) * 0.55); }
        ctx.globalAlpha = 1;
      }
      if (co.lamps && !ex?.dark) {
        // lamps that are switched on light up the room around them: a broad, soft warm glow (the main effect), a narrow
        // faint beam under the shade and a small pool on the floor. The room itself is never darkened. Strongest at night.
        const now = new Date(), h = now.getHours() + now.getMinutes() / 60;
        const k = h >= 18.5 || h < 6 ? 1 : h >= 17 ? 0.35 + 0.65 * (h - 17) / 1.5 : h < 8 ? 0.35 + 0.65 * (8 - h) / 2 : 0.35;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        co.lamps.forEach((L, i) => {
          if (ex?.lamps && !ex.lamps[i]) return;
          const x = L.x * S, y = L.y * S, fy = L.to * S, r = L.r * S, fl = 1 + Math.sin(t * 1.7 + L.x) * 0.025, my = (y + fy) / 2;
          const halo = ctx.createRadialGradient(x, my, 0, x, my, r * 3.2);
          halo.addColorStop(0, `rgba(255,190,110,${0.2 * k * fl})`); halo.addColorStop(0.45, `rgba(255,180,100,${0.09 * k * fl})`); halo.addColorStop(1, 'rgba(255,170,90,0)');
          ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, my, r * 3.2, 0, 7); ctx.fill();
          const bw = r * 0.55, cone = ctx.createLinearGradient(0, y, 0, fy);
          cone.addColorStop(0, `rgba(255,214,150,${0.16 * k})`); cone.addColorStop(1, `rgba(255,204,140,${0.03 * k})`);
          ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(x - 2 * S, y); ctx.lineTo(x + 2 * S, y); ctx.lineTo(x + bw, fy); ctx.lineTo(x - bw, fy); ctx.closePath(); ctx.fill();
          const pool = ctx.createRadialGradient(x, fy, 0, x, fy, r * 0.9);
          pool.addColorStop(0, `rgba(255,206,140,${0.18 * k})`); pool.addColorStop(1, 'rgba(255,206,140,0)');
          ctx.fillStyle = pool; ctx.beginPath(); ctx.ellipse(x, fy, r * 0.9, r * 0.38, 0, 0, 7); ctx.fill();
          const bulb = ctx.createRadialGradient(x, y - 2 * S, 0, x, y - 2 * S, 7 * S);
          bulb.addColorStop(0, `rgba(255,232,170,${0.42 * k})`); bulb.addColorStop(1, 'rgba(255,232,170,0)');
          ctx.fillStyle = bulb; ctx.beginPath(); ctx.arc(x, y - 2 * S, 7 * S, 0, 7); ctx.fill();
        });
        ctx.restore();
      }
      if (ex?.dark) {                                                          // lights out: the room in moonlight
        ctx.fillStyle = 'rgba(16,14,44,.58)'; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.fillStyle = 'rgba(200,210,255,.10)'; ctx.beginPath(); ctx.moveTo(134 * S, 96 * S); ctx.lineTo(160 * S, 96 * S); ctx.lineTo(190 * S, 150 * S); ctx.lineTo(140 * S, 150 * S); ctx.closePath(); ctx.fill();
        const pz = ex.pose ?? poseRef.current;
        if (pz) { ctx.fillStyle = '#dfe6ff'; ctx.font = '700 26px "Pixelify Sans", monospace'; for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); ctx.fillText('z', (pz.x - 6 + k * 14 + i * 2) * S, (pz.y - 12 - k * 22) * S); } ctx.globalAlpha = 1; }
      }
      const think = extrasRef.current?.think, tp = extrasRef.current?.pose;
      if (think?.length && tp) {
        // a thought cloud over your head, its words changing every couple of seconds; little puffs lead up to it
        const line = think[Math.floor(t / 2.2) % think.length], cx = (tp.x + 10) * S, cy = (tp.y - 33) * S + Math.sin(t * 2) * 3;
        ctx.font = '700 24px "Pixelify Sans", "PingFang SC", "Noto Sans SC", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const w = Math.max(90, ctx.measureText(line).width + 40), h = 50;
        const blob = (grow: number) => { ctx.beginPath(); ctx.roundRect(cx - w / 2 - grow, cy - h / 2 - grow, w + grow * 2, h + grow * 2, h / 2 + grow);
          for (const [ox, oy, r] of [[-w * 0.25, -h * 0.45, 18], [w * 0.05, -h * 0.55, 22], [w * 0.3, -h * 0.4, 16]]) { ctx.moveTo(cx + ox + r + grow, cy + oy); ctx.arc(cx + ox, cy + oy, r + grow, 0, 7); }
          ctx.fill(); };
        ctx.fillStyle = '#3b2e2a'; blob(4); ctx.fillStyle = '#fff'; blob(0);
        for (const [ox, oy, r] of [[-5, 30, 6], [-9, 42, 4]]) { ctx.fillStyle = '#3b2e2a'; ctx.beginPath(); ctx.arc(cx + ox * S / 3 * 2, cy + oy, r + 3, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + ox * S / 3 * 2, cy + oy, r, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#3b2e2a'; ctx.fillText(line, cx, cy + 2);
      }
      const doing = extrasRef.current?.doing;
      if (doing && !p.moving) {
        const pz = extrasRef.current?.pose ?? poseRef.current, bx = (pz ? pz.x : p.x) * S, by = ((pz ? pz.y - (pz.lie ? 14 : 22) : p.y) - 30) * S + Math.sin(t * 3) * 4;
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#3b2e2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(bx - 30, by - 58, 60, 52, 14); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx - 8, by - 8); ctx.lineTo(bx, by + 6); ctx.lineTo(bx + 8, by - 8); ctx.fill(); ctx.stroke(); ctx.fillRect(bx - 9, by - 10, 18, 4);
        ctx.font = '30px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(doing, bx, by - 31);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [grid]);   // onCoworker goes through a ref: a new handler from the parent mustn't restart the loop (and the TV's clock)

  // the "My desk" button: walk over to your own desk
  useEffect(() => {
    if (!goDesk || !grid || !npcs.current || frozenRef.current) return;
    const p = me.current, t = new Set<number>();
    for (const n of npcs.current) { if (n.state !== 'sit') holds(n, grid, t); else seatTiles(n.id, grid, t); }
    if (p.cur[0] === co.pc.stand[0] && p.cur[1] === co.pc.stand[1] && !p.moving) { onPcRef.current(); return; }
    const path = routes(grid, p.cur, t).pathTo(co.pc.stand); if (!path) return;
    const rest = path.slice(1), mid = Math.abs(p.x - centre(p.cur)[0]) > 0.01 || Math.abs(p.y - centre(p.cur)[1]) > 0.01;
    p.path = mid ? [p.cur, ...rest] : rest; p.target = co.pc.stand; p.goal = null; p.wait = 0; p.stuck = 0; onCoworker(null);
  }, [goDesk]);

  // walk over to the boss (for the one-to-one): like clicking them, but arriving opens the meeting instead of the menu
  useEffect(() => {
    if (!goBoss) return; let tries = 0, timer = 0;
    const go = () => {
      const grid = gridRef.current;
      if (!grid || !npcs.current || frozenRef.current) { if (tries++ < 25) timer = window.setTimeout(go, 200); else onBossRef.current?.(goBoss.id); return; }
      const p = me.current, who = npcs.current.find((n) => n.id === goBoss.id); if (!who) { onBossRef.current?.(goBoss.id); return; }
      const t = new Set<number>(); for (const n of npcs.current) { if (n.state !== 'sit') holds(n, grid, t); else seatTiles(n.id, grid, t); }
      const rt = routes(grid, p.cur, t);
      const target = who.state !== 'sit' ? rt.nearest(who.x, who.y) : rt.nearest(COWORKERS[who.id].spot[0], COWORKERS[who.id].spot[1] + 22);
      const path = rt.pathTo(target); if (!path || path.length < 2) { onBossRef.current?.(goBoss.id); return; }
      const rest = path.slice(1), mid = Math.abs(p.x - centre(p.cur)[0]) > 0.01 || Math.abs(p.y - centre(p.cur)[1]) > 0.01;
      p.path = mid ? [p.cur, ...rest] : rest; p.goal = who.id; p.target = target; p.wait = 0; p.stuck = 0; who.hold = true; bossRef.current = who.id; viaRef.current = goBoss.via ?? null; onCoworker(null);
    };
    go(); return () => clearTimeout(timer);
  }, [goBoss?.n]);

  const click = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!grid || !map || !rows) return;
    const r = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * grid.w * T, my = ((e.clientY - r.top) / r.height) * grid.h * T;
    if (editing) {                                  // click a tile to cycle free -> solid -> tall
      const x = Math.floor(mx / T), y = Math.floor(my / T), c = rows[y]?.[x]; if (!c || c === '#') return;
      const next = c === '.' ? 'S' : c === 'S' ? 'T' : '.';
      onLabels(rows.map((row, yy) => (yy === y ? row.slice(0, x) + next + row.slice(x + 1) : row)), map.labels); return;
    }
    if (frozenRef.current || !npcs.current) return;
    const pt = petRef.current; if (pt?.bub && mx >= pt.bub[0] && mx <= pt.bub[2] && my >= pt.bub[1] && my <= pt.bub[3]) { onPetRef.current?.(true); return; }
    if (pt && Math.abs(mx - pt.x) < 10 && my > pt.y - 14 && my < pt.y + 6) { pt.love = 1.6; if (pt.mode !== 'walk') pt.timer = Math.max(pt.timer, 4); onPetRef.current?.(); return; }
    const p = me.current, list = npcs.current;
    onCoworker(null);
    const takenNow = () => { const t = new Set<number>(); for (const n of list) { if (n.state !== 'sit') holds(n, grid, t); else seatTiles(n.id, grid, t); } return t; };
    let rt = routes(grid, p.cur, takenNow());
    const marker = co.games.find((s) => Math.hypot(mx - s.at[0], my - (s.at[1] - 13)) < 9);   // the play marker itself wins over whoever sits under it
    // clicking a coworker (at their desk or walking about) walks to the closest free spot next to them
    const who = marker ? undefined : list.find((n) => n.state !== 'sit' ? Math.abs(mx - n.x) < 10 && my > n.y - 26 && my < n.y + 10 : (() => { const [sx, sy] = COWORKERS[n.id].seat; return Math.abs(mx - sx) < 11 && my > sy - 4 && my < sy + 62; })());
    if (who && who.state === 'sit' && !COWORKERS[who.id].pet) {
      // a seated coworker the player can't stand beside (their desk is closed in) gets up and comes to meet the player
      const seat = new Set<number>(); seatTiles(who.id, grid, seat); let beside = false;
      seat.forEach((k) => { const x = k % grid.w, y = Math.floor(k / grid.w);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (!seat.has(ny * grid.w + nx) && rt.pathTo([nx, ny])) beside = true; } });
      const homeFree = !takenNow().has(who.home[1] * grid.w + who.home[0]) && !(p.cur[0] === who.home[0] && p.cur[1] === who.home[1]);
      if (!beside && homeFree) { meetRef.current?.(who); rt = routes(grid, p.cur, takenNow()); }
    }
    let target: Tile;
    const [dx0, dy0, dx1, dy1] = co.pc.desk, pcClick = !who && !marker && mx >= dx0 && mx < dx1 && my >= dy0 && my < dy1;
    if (pcClick) { if (key2(p.cur) === key2(co.pc.stand) && !p.moving) { onPc(); return; } target = co.pc.stand; }
    else if (who) target = who.state !== 'sit' ? rt.nearest(who.x, who.y) : rt.nearest(COWORKERS[who.id].spot[0], COWORKERS[who.id].spot[1] + 22);
    else {
      // at home a click on a seat itself (one of the three sofa places, a chair, the bed) picks that seat; otherwise the nearest spot under the click
      const seatHit = co.acts?.filter((a) => a.seat && Math.abs(mx - a.seat.x) < (a.seat.lie ? 22 : 9) && my > a.seat.y - (a.seat.lie ? 22 : 18) && my < a.seat.y + 8)
        .sort((a, b) => Math.abs(mx - a.seat!.x) - Math.abs(mx - b.seat!.x))[0];
      const near = allSpots().filter((s) => Math.abs(mx - s.at[0]) < 16 && Math.abs(my - (s.at[1] - 13)) < 22).sort((a, b) => Math.hypot(mx - a.at[0], my - a.at[1] + 13) - Math.hypot(mx - b.at[0], my - b.at[1] + 13))[0];
      // a click on the yoga mat itself (rolled up or not) means the mat: you go and stand beside it
      const mr = grid.props?.mat, onMat = mr && co.acts && mx >= mr[0] - 2 && mx < mr[0] + 18 && my >= mr[1] - 4 && my < mr[1] + 58 ? allSpots().find((s) => s.key === 'workout') : undefined;
      const spot = marker ?? (seatHit ? allSpots().find((s) => s.id === seatHit.id) : undefined) ?? onMat ?? near;
      const tile: Tile = [Math.floor(mx / T), Math.floor(my / T)];
      // somebody standing on a spot's stand, or in the only way to where you clicked, doesn't send you somewhere else:
      // people on their feet make room (or you squeeze past them), so route past them; only seats and furniture block
      if (!(spot ? rt.pathTo(spot.stand) : rt.pathTo(tile))) { const seats = new Set<number>(); for (const n of list) if (n.state === 'sit') seatTiles(n.id, grid, seats); const rt2 = routes(grid, p.cur, seats); if (rt2.pathTo(spot ? spot.stand : tile)) rt = rt2; }
      target = spot && rt.pathTo(spot.stand) ? spot.stand : rt.pathTo(tile) ? tile : rt.nearest(mx, my);
      sitRef.current = seatHit && !seatHit.seat!.lie && spot && (spot as unknown as { id: string }).id === seatHit.id ? seatHit.id : null;   // only a click on the seat itself sits you down
      // the bed: walk to the spot of floor nearest the click (straight-line), stand there, and the bubble asks whether to sleep
      bedRef.current = null;
      if (seatHit?.seat!.lie) { target = rt.nearest(mx, my); bedRef.current = { id: seatHit.id, tile: target }; }
    }
    const path = rt.pathTo(target); if (!path) return;
    if (path.length > 1) poseRef.current = null;
    // finish the current step first, then follow the new path
    const rest = path.slice(1), mid = Math.abs(p.x - centre(p.cur)[0]) > 0.01 || Math.abs(p.y - centre(p.cur)[1]) > 0.01;
    p.path = mid ? [p.cur, ...rest] : rest; p.goal = who ? who.id : null; p.target = target; p.wait = 0; p.stuck = 0;
    if (who) who.hold = true;
    if (!p.path.length && who) { p.goal = null; p.target = null; onCoworker(who.id, who.state !== 'sit' ? who.x : COWORKERS[who.id].seat[0]); }
  };

  // a bubble near the top of the view opens below its spot; near a side it leans inwards, so it never runs off screen
  const vw = map?.view, below = !!(bubble && vw && co.acts && bubble.y < vw[1] + 56);
  const edge = bubble && vw && co.acts ? (bubble.x > vw[0] + vw[2] - 60 ? 'r' : bubble.x < vw[0] + 60 ? 'l' : null) : null;
  return (
    <div className="office"><div className="office-inner" ref={innerRef}>
      <canvas ref={ref} width={1536} height={1056} onClick={click} />
      {extras?.deco && <div className={`deco deco-${extras.deco}`} aria-hidden>{extras.deco === 'winter' && <span className="snow">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.7) % 9}s`, animationDuration: `${8 + (i % 5)}s` }} />)}</span>}</div>}
      {bubble && (
        <div data-kind={bubble.kind} className={`${(bubble.kind === 'game' && !extras?.game) || (bubble.kind === 'fridge' && !extras?.fridge) ? 'spot-bubble' : 'spot-bubble act'}${below ? ' below' : ''}${edge ? ` edge-${edge}` : ''}`} style={{ left: `${(bubble.x / 512) * 100}%`, top: `${((below ? bubble.y + 30 : bubble.y - (bubble.kind === 'surprise' ? 18 : 22)) / 352) * 100}%` }}>
          <b>{bubble.name}</b>
          {bubble.kind === 'game' && (extras?.game ? <button className="bubble-btn" onClick={() => onSpot?.('game')}>{t('Lend a hand', '来帮忙')}</button> : <span>{t('Finish one work order to unlock', '完成一张工作单就能玩')}</span>)}
          {bubble.kind === 'food' && <button className="bubble-btn" onClick={() => onSpot?.('food')}>{t('See the menu', '看看菜单')}</button>}
          {bubble.kind === 'fridge' && (extras?.fridge ? <button className="bubble-btn" onClick={() => onSpot?.('fridge')}>{t('Take a look', '看一看')}</button> : <span>{t("Just milk and someone's lunch today.", '今天只有牛奶和某人的午饭。')}</span>)}
          {bubble.kind === 'surprise' && <button className="bubble-btn" onClick={() => onSpot?.('surprise')}>{t('Open it', '打开')}</button>}
          {bubble.kind === 'act' && bubble.key && bubble.seat && !bubble.seated && !bubble.seat.lie && (
            <div className="bubble-btns"><button className="bubble-btn" onClick={() => { sitRef.current = bubble.id ?? null; poseRef.current = bubble.seat!; }}>{bubble.seat.lie ? t('Lie down', '躺下') : t('Sit down', '坐下')}</button></div>)}
          {bubble.kind === 'act' && bubble.key && !(bubble.seat && !bubble.seated && !bubble.seat.lie) && (() => {
            const m = actMenu && bubble.id ? actMenu(bubble.id) : [{ id: bubble.key, label: actLabel(bubble.key) }];
            if (typeof m === 'string') return <span>{m}</span>;
            return <div className="bubble-btns">{m.map((a) => <button key={a.id} className="bubble-btn" onClick={() => onAct?.(bubble.key!, bubble.id, a.id)}>{a.label}</button>)}
              {bubble.seat?.lie && <button className="bubble-btn ghost" onClick={() => { hushRef.current = bubble.id ?? null; setBubble(null); }}>{t('Not now', '先不了')}</button>}</div>;
          })()}
        </div>
      )}
    </div></div>
  );
}
