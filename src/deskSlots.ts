import { t } from './lang';
import { fitsOverride, groupOf, tuneOf } from './deskTune';
import { TOYS } from './pet';
// ---------------- where things can go on the player's desk ----------------
// All numbers are in the desk picture's own pixels (1280 x 832, public/assets/ob/starter/back.png).
// A slot's [x, y] is where the bottom-middle of an item stands. Each slot has a kind: what sort of place it is.
// Each item lists the kinds of slot it may go in, so a mug can be kept off the wall shelves, say.
// To add a slot or let an item go somewhere new, edit the lists below.

export type SlotKind = 'desk' | 'upper' | 'shelf' | 'wall' | 'pet' | 'riser' | 'mouse' | 'monitor';   // mouse: in the mouse's place (replacing it)   // monitor: stuck on the monitor's frame   // riser: under the monitor, lifting it   // pet: on the floor beside your pet, for its toys   // upper: the top of the desk's raised back

export interface Slot { id: string; kind: SlotKind; at: [number, number]; lean?: -1 | 1 }   // lean: which wall a hanging picture is on (it slants with the wall)
const OFFICE_SLOTS: Slot[] = [
  // desk top, left arm (front to back), then the right arm. Spots are evenly spaced along each arm, halfway between the front edge and the raised back shelf.
  { id: 'desk-l1', kind: 'desk', at: [388, 528] },
  { id: 'desk-l2', kind: 'desk', at: [454, 495] },
  { id: 'desk-l3', kind: 'desk', at: [524, 464] },
  { id: 'desk-r1', kind: 'desk', at: [772, 460] },
  { id: 'desk-r2', kind: 'desk', at: [832, 498] },
  { id: 'desk-r3', kind: 'desk', at: [904, 528] },
  // the top of the desk's raised back (the hutch along both walls), three spots on each side
  { id: 'upper-l1', kind: 'upper', at: [300, 440] },
  { id: 'upper-l2', kind: 'upper', at: [400, 390] },
  { id: 'upper-l3', kind: 'upper', at: [500, 340] },
  { id: 'upper-r1', kind: 'upper', at: [780, 340] },
  { id: 'upper-r2', kind: 'upper', at: [880, 390] },
  { id: 'upper-r3', kind: 'upper', at: [980, 440] },
  // on the floor either side of the pet, for its toys
  { id: 'pet-l1', kind: 'pet', at: [410, 752] },
  { id: 'pet-r1', kind: 'pet', at: [585, 752] },
  // under the monitor: a riser (monitor stand) goes here and lifts the monitor
  { id: 'riser', kind: 'riser', at: [640, 393] },
  { id: 'mouse', kind: 'mouse', at: [708, 424] },
  // stuck on the monitor's frame: its corners (they move up with the monitor when a riser lifts it)
  { id: 'mon-l1', kind: 'monitor', at: [595, 363] },
  { id: 'mon-r1', kind: 'monitor', at: [685, 363] },
  { id: 'mon-l2', kind: 'monitor', at: [597, 309] },
  { id: 'mon-r2', kind: 'monitor', at: [683, 309] },
  // the four wall shelves, two spots each
  { id: 'shelf-lt1', kind: 'shelf', at: [288, 268] },
  { id: 'shelf-lt2', kind: 'shelf', at: [384, 220] },
  { id: 'shelf-lb1', kind: 'shelf', at: [288, 348] },
  { id: 'shelf-lb2', kind: 'shelf', at: [384, 300] },
  { id: 'shelf-rt1', kind: 'shelf', at: [896, 220] },
  { id: 'shelf-rt2', kind: 'shelf', at: [992, 268] },
  { id: 'shelf-rb1', kind: 'shelf', at: [896, 300] },
  { id: 'shelf-rb2', kind: 'shelf', at: [992, 348] },
  // pictures and boards hang on the walls, clear of the shelves: above the desk either side of the corner, and under
  // each window. They slant with their wall (left wall rises to the right, right wall falls to the right).
  { id: 'wall-l1', kind: 'wall', at: [548, 222], lean: -1 },
  { id: 'wall-r1', kind: 'wall', at: [732, 222], lean: 1 },
  { id: 'wall-l2', kind: 'wall', at: [150, 452], lean: -1 },
  { id: 'wall-r2', kind: 'wall', at: [1130, 452], lean: 1 },
];
// the home desk (public/assets/ob/home, drawn by tools/draw_home_corner.py): a corner of the bedroom at the same angle
// as the office desk, so things look the same on both. Things stand freely on the desk, the windowsill (kind 'upper',
// right wall) and the shelf over the pinboard (left wall); pictures go on the pinboard and beyond the window; the pet sits on the end of the
// desk, its toys beside it. No monitor, riser or mouse here: the laptop is part of the picture.
const HOME_SLOTS: Slot[] = [
  { id: 'pet-l1', kind: 'pet', at: [892, 518] },
  { id: 'wall-l1', kind: 'wall', at: [376, 424], lean: -1 },
  { id: 'wall-r1', kind: 'wall', at: [1088, 524], lean: 1 },
];
export type Scene = 'office' | 'home';
export const HOME_KINDS: SlotKind[] = ['desk', 'upper', 'shelf', 'wall', 'pet'];
/** the spots of the desk being shown: the office desk's, or the home desk's (setScene swaps them) */
export const SLOTS: Slot[] = [...OFFICE_SLOTS];
let scene: Scene = 'office';
export const curScene = () => scene;
const surfs: Partial<Record<Scene, Uint8Array>> = {};
export function setScene(sc: Scene) {
  if (sc === scene) return;
  scene = sc; SLOTS.splice(0, SLOTS.length, ...(sc === 'home' ? HOME_SLOTS : OFFICE_SLOTS)); surf = surfs[sc] ?? null;
}
/** can this thing go anywhere on the home desk? (a riser or the keycap can't) */
export const HOME_LAMP_SPOT = 'desk-l@404,510';
export const homeable = (id: string) => item(id).fits.some((k) => HOME_KINDS.includes(k));

export interface DeskItem {
  id: string; name: string; line: string;
  box: [number, number, number, number];   // where the item sits in its own picture (ob/starter/<id>.png)
  fits: SlotKind[];                         // the kinds of slot it may go in
  home: string;                             // the slot it starts in when unwrapped
  starter?: boolean;                        // one of the first-day gifts on the desk (default yes)
  src?: [number, number, number, number];   // a blind-pack or shop thing: where it sits in the blind/items.png atlas
  sk?: number;                              // and how much it is scaled up on the desk
}
export const ITEMS: DeskItem[] = [
  { id: 'lamp', name: t('Desk lamp', '台灯'), line: t('A warm little lamp for late study sessions.', '一盏暖暖的小台灯，陪你熬夜学习。'), box: [356, 456, 64, 72], fits: ['desk'], home: 'desk-l1' },
  { id: 'clipboard', name: t('Clipboard', '写字板'), line: t('For your plans and tiny to-do lists.', '用来写计划和小小的待办清单。'), box: [492, 428, 64, 36], fits: ['desk', 'shelf'], home: 'desk-l3' },
  { id: 'piggy', name: t('Glass piggy bank', '玻璃存钱罐'), line: t('It fills up with coins as you finish work orders.', '每完成一张工作单，它就会多装一些金币。'), box: [742, 412, 60, 48], fits: ['desk', 'shelf'], home: 'desk-r1' },
  { id: 'phone', name: t('Desk phone', '座机电话'), line: t('A classic desk phone. Very good for looking busy.', '一部经典座机。装忙的好帮手。'), box: [878, 496, 52, 32], fits: ['desk'], home: 'desk-r3' },
  // the default lamp on the home desk (given the first time you sit there): move it, or swap it for a lamp from a pack
  { id: 'home_lamp', name: t('Home desk lamp', '家里的台灯'), line: t('The black lamp from home. Swap it for any lamp you find.', '家里那盏黑色台灯。抽到别的灯也能换上。'), box: [120, 356, 116, 160], fits: ['desk', 'shelf'], home: '', starter: false },
  // the welcome surprise found in the office after onboarding
  { id: 'smile_mug', name: t('Smiley mug', '笑脸马克杯'), line: t('A coffee mug that is always happy to see you.', '一只每次见到你都很开心的咖啡杯。'), box: [432, 455, 44, 44], fits: ['desk', 'shelf'], home: 'desk-l2', starter: false },
];

export const STARTER = ITEMS.filter((i) => i.starter !== false);

// ---- things from blind packs and the shop: everything that fits on a desk goes into the backpack ("bb:" + item id)
// Furniture, rugs, wallpaper and garlands don't fit on a desk, so blind packs no longer hold them.
const DESK_CATS = ['small', 'wide', 'lamp', 'riser', 'fav', 'pet', 'wall_frame', 'wall_board', 'trailing'];
// things the pet wears: they live in the backpack and go on the pet, not on the desk
export const WEARABLE = ['pet:tiny_scarf', 'pet:pet_hat', 'pet:pet_bow', 'pet:flower_crown', 'pet:little_crown'];   // the last two come from the pet's affection
export const wearKey = (id: string) => id.split(':')[1];   // 'pet:tiny_scarf' -> 'tiny_scarf' (sheet suffix)
export const WEAR_NAMES: Record<string, string> = { 'pet:tiny_scarf': t('Tiny scarf', '迷你围巾'), 'pet:pet_hat': t('Pet hat', '宠物小帽'), 'pet:pet_bow': t('Pet bow', '宠物蝴蝶结'), 'pet:flower_crown': t('Flower crown', '小花环'), 'pet:little_crown': t('Little crown', '小皇冠') };
/** the pet's picture name with what it's wearing: 'bunny' or 'bunny_pet_hat' (ob/pets/<this>.png, <this>_home.png is bunny_home_pet_hat) */
export const petSprite = (pet: string, wear: string[]) => [pet, ...WEAR_ORDER.filter((w) => wear.includes(w)).map(wearKey)].join('_');
// the order the picture names list them in: the head thing, then the scarf (bunny_pet_bow_tiny_scarf)
const WEAR_ORDER = ['pet:pet_hat', 'pet:pet_bow', 'pet:flower_crown', 'pet:little_crown', 'pet:tiny_scarf'];
/** a hat, bow or crown all go on the head, so one replaces another; the scarf goes with any of them */
export const toggleWear = (cur: string[], w: string) => cur.includes(w) ? cur.filter((x) => x !== w)
  : [...cur.filter((x) => w === 'pet:tiny_scarf' || x === 'pet:tiny_scarf'), w];
const NOT_DESK = new Set(['pet:pet_bed', 'pet:food_bowl', ...WEARABLE]);
export const deskable = (id: string) => DESK_CATS.includes(id.split(':')[0]) && !NOT_DESK.has(id);
export const bbId = (id: string) => `bb:${id}`;
/** a thing the desk knows how to show (a starter gift, or a blind-pack/shop thing that can go on the desk) */
export const knownItem = (id: string) => ITEMS.some((i) => i.id === id) || BLIND.has(id);
const BLIND = new Map<string, DeskItem>();
const MOUSE = ['fav:sam'];                     // the cloud keycap: it takes the mouse's place
const ON_MONITOR = ['fav:ada', 'fav:kofi'];    // stickers and pins: stuck on the monitor's frame
/** one thing at a time in these spots: putting another there sends the one already there back to the backpack */
export const SWAP_KINDS: SlotKind[] = ['riser', 'mouse'];
/** a riser lifts the monitor, and what's stuck on it goes up with it */
const MON_BASE = new Map<string, number>();
export function setMonLift(lift: number) {
  for (const sl of SLOTS) if (sl.kind === 'monitor') { if (!MON_BASE.has(sl.id)) MON_BASE.set(sl.id, sl.at[1]); sl.at = [sl.at[0], MON_BASE.get(sl.id)! - lift]; }
}
// things are drawn at 2x, except where that would make them the wrong size next to each other on the desk:
// a file box is a lot smaller than a big storage box, and organisers and trays are wider than a mug
const SIZE: Record<string, number> = { 'small:file_box': 1.4, 'wide:snack_organiser': 2.6, 'wide:perfume_tray': 2.4, 'wide:tea_set': 2.4, 'wide:record_player': 2.6, 'wide:sewing_machine': 2.4, 'small:desk_calendar': 1.6, 'small:film_camera': 1.6, 'small:pumpkin_mug': 1.6, 'small:polaroids': 1.7, 'small:washi_tape': 1.6 };
export function registerBlind(list: { id: string; name: string; x: number; y: number; w: number; h: number }[]) {
  for (const i of list) if (deskable(i.id)) { const k = SIZE[i.id] ?? 2; BLIND.set(bbId(i.id), { id: bbId(i.id), name: i.name, line: '', box: [0, 0, Math.round(i.w * k), Math.round(i.h * k)], src: [i.x, i.y, i.w, i.h], sk: k,
    fits: TOYS.includes(i.id) ? ['pet'] : /^riser:/.test(i.id) ? ['riser'] : MOUSE.includes(i.id) ? ['mouse'] : ON_MONITOR.includes(i.id) ? ['monitor'] : /^wall_/.test(i.id) ? ['wall'] : ['desk', 'shelf'], home: '', starter: false }); }   // toys go beside the pet
}
const baseItem0 = (id: string): DeskItem => ITEMS.find((i) => i.id === id) ?? BLIND.get(id) ?? { id, name: '', line: '', box: [0, 0, 48, 48], fits: ['desk', 'shelf'], home: '', starter: false };
// anything that can stand on the desk can also stand on the desk's top shelf (the raised back), unless the tuner says otherwise
const baseItem = (id: string): DeskItem => { const b = baseItem0(id); return b.fits.includes('desk') && !b.fits.includes('upper') ? { ...b, fits: [...b.fits, 'upper'] } : b; };
// where a thing may go can be changed in the desk tuner (deskTune.ts)
export const item = (id: string): DeskItem => { const b = baseItem(id), f = fitsOverride(id); return f ? { ...b, fits: f as SlotKind[] } : b; };
export const defaultFits = (id: string) => baseItem(id).fits;
// ---------- free placement: things that stand (desk top, its top shelf, wall shelves) go anywhere on those surfaces,
// as long as their foot doesn't sit on another thing's foot (the tops may overlap). A free spot is 'desk-l@452,500':
// the surface, then where the thing's foot is. The surfaces come from surfaces.png (tools/desk_surfaces.py).
export const SURFACES: [string, SlotKind][] = [['', 'desk'], ['desk-l', 'desk'], ['desk-r', 'desk'], ['upper-l', 'upper'], ['upper-r', 'upper'], ['shelf-lt', 'shelf'], ['shelf-lb', 'shelf'], ['shelf-rt', 'shelf'], ['shelf-rb', 'shelf']];
const SW = 1280, SH = 832;
let surf: Uint8Array | null = null;
const loading = new Set<Scene>();
export function loadSurfaces(src: string, sc: Scene = 'office') {
  if (surfs[sc] || loading.has(sc)) return; loading.add(sc);
  const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = SW; c.height = SH; const x = c.getContext('2d')!; x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, SW, SH).data, a = new Uint8Array(SW * SH); for (let i = 0; i < a.length; i++) a[i] = d[i * 4]; surfs[sc] = a; if (scene === sc) surf = a; };
  im.src = src;
}
export const surfReady = () => !!surf;
export const surfAt = (x: number, y: number) => (surf && x >= 0 && y >= 0 && x < SW && y < SH ? surf[(y | 0) * SW + (x | 0)] : 0);
export const isFree = (sl: string) => sl.includes('@');
// the top shelf's two halves meet in the corner behind the monitor: one surface there, so a thing may straddle the corner
const level = (v: number) => (v === 4 ? 3 : v);
const freeSpot = (id: string): Slot => { const [s, xy] = id.split('@'), [x, y] = xy.split(',').map(Number); return { id, kind: SURFACES.find(([n]) => n === s)?.[1] ?? 'desk', at: [x, y] }; };
export const slot = (id: string) => (isFree(id) ? freeSpot(id) : SLOTS.find((s) => s.id === id)!);
// Each thing's real outline decides where it touches the surface: the lowest drawn pixel of each column of its picture
// (Desk.tsx reads them from the pictures and hands them over with setProfile). u, v run 0-1 across and down the box;
// pad is the empty strip under the drawing, so a freely placed thing stands with its visible bottom on the spot.
export interface Profile { pts: [number, number][]; pad: number; glow?: { u: number; v: number; r: number; c: [number, number, number] } }   // glow: a lamp's lit part
const PROFILE = new Map<string, Profile>();
export const setProfile = (id: string, p: Profile) => PROFILE.set(id, p);
export const hasProfile = (id: string) => PROFILE.has(id);
export const getProfile = (id: string) => PROFILE.get(id);
/** a thing's foot in a spot: where it touches the surface (after its tune), how wide, and which way the surface runs.
 *  In a free spot ('desk-l@x,y') x,y is the visible bottom itself, so the slot-era nudges (dx, dy) don't apply. */
export function foot(itemId: string, sl: string) {
  const tu = tuneOf(itemId, sl), at = slot(sl).at, [, , bw, bh] = item(itemId).box, free = isFree(sl);
  const w = bw * tu.k, h = bh * tu.k, slope = groupOf(sl).endsWith('-l') ? -0.5 : 0.5, pr = PROFILE.get(itemId);
  const x = free ? at[0] : at[0] + tu.dx, y = free ? at[1] : at[1] + tu.dy;
  // the part of the outline that touches: its bottom fifth (a round thing's sides don't count)
  const vis = 1 - (pr?.pad ?? 0), touch = (pr?.pts ?? [[0.1, 1], [0.5, 1], [0.9, 1]]).filter(([, v]) => v >= vis - Math.max(0.2 * vis, 4 / Math.max(h, 1)));
  const us = touch.map(([u]) => (tu.flip ? 1 - u : u)), span = us.length ? (Math.max(...us) - Math.min(...us)) * w : w * 0.6;
  return { x, y, w, h, flat: tu.flat, flip: tu.flip, slope, free, vis, touch: touch.map(([u, v]) => [(tu.flip ? 0.5 - u : u - 0.5) * w, (v - vis) * h] as [number, number]),
    span: Math.max(span, 10), mid: us.length ? ((Math.max(...us) + Math.min(...us)) / 2 - 0.5) * w : 0, depth: tu.flat ? h * 0.55 : Math.max(8, w * 0.3) };
}
/** where the picture's box-bottom goes when drawing a thing in a spot */
export function drawAt(itemId: string, sl: string): [number, number] {
  const f = foot(itemId, sl);
  return f.free && !f.flat ? [f.x, f.y + (1 - f.vis) * f.h] : [f.x, f.y];
}
type Foot = ReturnType<typeof foot>;
const clashes = (a: Foot, b: Foot) => { const ax = a.x + a.mid, bx = b.x + b.mid, dx = bx - ax, dy = b.y - a.y, along = Math.abs(dx), across = Math.abs(dy - a.slope * dx);
  return along < (a.span + b.span) / 2 && across < (a.depth + b.depth) / 2; };
/** does a thing in this spot put its foot on another thing's foot (same surface)? */
export function clash(itemId: string, sl: string, place: Record<string, string | null>, others?: Others) {
  const me = foot(itemId, sl), s = surfAt(me.x, me.y - 1) || surfAt(me.x, me.y - 4);
  return (others ?? feetOf(itemId, place)).some(({ o, f, s: fs }) => (s ? level(fs) === level(s) : o === sl) && (o === sl || clashes(me, f)));
}
type Others = { o: string; f: Foot; s: number }[];
/** everything else's foot, worked out once (dragging tries many spots against the same desk) */
export const feetOf = (itemId: string, place: Record<string, string | null>): Others =>
  Object.entries(place).filter(([id, o]) => o && id !== itemId).map(([id, o]) => { const f = foot(id, o!); return { o: o!, f, s: surfAt(f.x, f.y - 1) || surfAt(f.x, f.y - 4) }; });
const FRONT = 7, BACK = 19;   // how far out over a front edge a thing may stand, and how far it keeps off a back edge
/** every touching point of the outline is on one surface the thing may go on */
function onSurface(itemId: string, f: Foot): number {
  const s = surfAt(f.x, f.y - 1) || surfAt(f.x, f.y - 4) || surfAt(f.x, f.y - FRONT); if (!s || !item(itemId).fits.includes(SURFACES[s][1])) return 0;
  // flat: the same lay-down as the drawing (Desk.tsx): its width along one slope, its height along the other
  const r = (f.slope > 0) !== f.flip, u = f.slope === 0 ? [0.9, 0] : r ? [0.9, 0.45] : [0.9, -0.45], v = f.slope === 0 ? [0, 0.45] : r ? [-0.9, 0.45] : [0.9, 0.45];
  const pts: [number, number][] = f.flat ? [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4], [0, 0]].map(([a, b]) => [f.x + a * f.w * u[0] + b * f.h * v[0], f.y - f.h / 4 + a * f.w * u[1] + b * f.h * v[1]] as [number, number])
    : f.touch.map(([dx, dy]) => [f.x + dx, f.y + dy - 1] as [number, number]);
  const L = level(s), on1 = (x: number, y: number) => level(surfAt(x, y)) === L;
  // the front edge has slack: a thing may stand a few pixels out over it
  const at = (x: number, y: number) => on1(x, y) || on1(x, y - 4) || on1(x, y - FRONT);
  if (f.flat) return pts.filter(([x, y]) => at(x, y)).length >= pts.length - 1 ? s : 0;
  // standing: at least 70% of the bottom of its outline must be on the surface (the rest may hang over an edge),
  // and its lowest point too (a few pixels of slack for the edge's outline)
  // and it keeps a little way off the back edge (BACK pixels of surface behind its lowest point), so it doesn't
  // look pushed into the wall
  const on = pts.filter(([x, y]) => at(x, y)).length;
  return on >= pts.length * 0.7 && at(f.x, f.y - 1) && on1(f.x, f.y - BACK) ? s : 0;
}
/** the free spot with this thing's foot exactly at (x, y), if it fits there; else null */
export function spotAt(itemId: string, x: number, y: number, place: Record<string, string | null>, others = feetOf(itemId, place)): string | null {
  const s = surfAt(x, y - 1) || surfAt(x, y - 4) || surfAt(x, y - FRONT); if (!s) return null;
  const sl = `${SURFACES[s][0]}@${Math.round(x)},${Math.round(y)}`;
  return onSurface(itemId, foot(itemId, sl)) && !clash(itemId, sl, place, others) ? sl : null;
}
/** the spot under the pointer while dragging, fitting or not (to draw where it is, in red when it can't go there) */
export function spotUnder(x: number, y: number): string {
  const s = surfAt(x, y - 1);
  return `${s ? SURFACES[s][0] : x < 640 ? 'desk-l' : 'desk-r'}@${Math.round(x)},${Math.round(y)}`;
}
/** letting go: right there if it fits, else the nearest spot that does within a short reach, else null */
export function findSpot(itemId: string, x: number, y: number, place: Record<string, string | null>): string | null {
  if (!surf) return null;
  const others = feetOf(itemId, place);
  for (let r = 0; r <= 24; r += 2) {
    const n = r === 0 ? 1 : Math.max(8, r * 2);
    for (let k = 0; k < n; k++) { const sl = spotAt(itemId, x + Math.cos((k / n) * Math.PI * 2) * r, y + Math.sin((k / n) * Math.PI * 2) * r, place, others); if (sl) return sl; }
  }
  return null;
}
export const fits = (itemId: string, slotId: string) => item(itemId).fits.includes(slot(slotId).kind);
// a free slot for an item: its home if that's free, otherwise the first free slot it fits in
export function freeSlot(itemId: string, place: Record<string, string | null>): string | null {
  const used = new Set(Object.values(place).filter(Boolean));
  const it = item(itemId);
  if (scene === 'home') {
    if (freeKinds(itemId) && surf) for (let y = 120; y < 600; y += 16) for (let x = 40; x < 1260; x += 24) { const sl = spotAt(itemId, x, y, place); if (sl) return sl; }
    return SLOTS.find((s) => it.fits.includes(s.kind) && !used.has(s.id) && !clash(itemId, s.id, place))?.id ?? null;
  }
  if (it.home && !used.has(it.home) && !clash(itemId, it.home, place)) return it.home;
  return SLOTS.find((s) => it.fits.includes(s.kind) && !used.has(s.id) && !clash(itemId, s.id, place))?.id ?? null;
}
/** a soft ring of light around every surface a thing may stand on (its whole outline), shown while it's being dragged */
const glowCache = new Map<string, HTMLCanvasElement>();
export function surfGlow(itemId: string): HTMLCanvasElement | null {
  if (!surf) return null;
  const kinds = item(itemId).fits, key = scene + ':' + kinds.slice().sort().join(',');
  const hit = glowCache.get(key); if (hit) return hit;
  const ok = new Uint8Array(SW * SH); for (let i = 0; i < ok.length; i++) { const v = surf[i]; ok[i] = v && kinds.includes(SURFACES[v][1]) ? 1 : 0; }
  // the edge: allowed pixels with a neighbour that isn't, thickened to a 2px line
  const line = document.createElement('canvas'); line.width = SW; line.height = SH;
  const lx = line.getContext('2d')!, img = lx.createImageData(SW, SH);
  for (let y = 1; y < SH - 1; y++) for (let x = 1; x < SW - 1; x++) {
    const i = y * SW + x; if (!ok[i]) continue;
    if (!ok[i - 1] || !ok[i + 1] || !ok[i - SW] || !ok[i + SW]) for (const j of [i, i - 1, i + 1, i - SW, i + SW, i - SW - 1]) { img.data[j * 4] = 255; img.data[j * 4 + 1] = 250; img.data[j * 4 + 2] = 225; img.data[j * 4 + 3] = 255; }
  }
  lx.putImageData(img, 0, 0);
  const c = document.createElement('canvas'); c.width = SW; c.height = SH; const x = c.getContext('2d')!;
  x.shadowColor = 'rgba(255, 190, 70, 1)'; x.shadowBlur = 16; x.drawImage(line, 0, 0); x.drawImage(line, 0, 0); x.shadowBlur = 6; x.drawImage(line, 0, 0);
  glowCache.set(key, c); return c;
}
/** how far a riser lifts the monitor: where on it the monitor's foot rests (from its top, as a share of its height) */
const RISER_REST: Record<string, number> = { 'bb:riser:book_riser': 0.3, 'bb:riser:wood_riser': 0.25, 'bb:riser:fairy_riser': 0.3 };
export function riserLift(place: Record<string, string | null>): { id: string; lift: number } | null {
  const id = Object.keys(place).find((k) => place[k] === 'riser'); if (!id) return null;
  const tu = tuneOf(id, 'riser'), h = item(id).box[3] * tu.k, pad = PROFILE.get(id)?.pad ?? 0, vis = h * (1 - pad);
  const top = 393 + tu.dy - vis, rest = top + vis * (RISER_REST[id] ?? 0.3);
  return { id, lift: Math.max(0, Math.round(388 - rest)) };
}
export const freeKinds = (itemId: string) => item(itemId).fits.some((k) => k === 'desk' || k === 'upper' || k === 'shelf');


