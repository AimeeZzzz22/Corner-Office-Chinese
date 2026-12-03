// Fine-tuning how each thing looks on the desk: its size, which way it faces, and a small nudge, set per spot (or for
// every spot at once with the key "<item>@*"). Tuned in the desk view (Settings > tune); the tuner keeps its changes in
// this browser (localStorage 'deskTune') and can copy them out, to be written into BAKED below for everyone.
export interface Tune { k?: number; flip?: boolean; dx?: number; dy?: number }
export const BAKED: Record<string, Tune> = {   // set by the player in the tuner, 2026-12-02
  'bb:small:film_camera@shelf-rb1': { k: 0.7, flip: true, dx: 2, dy: 14 },
  'bb:fav:rio@shelf-rb2': { k: 2.05, flip: false, dx: -2, dy: 0 },
  'bb:small:pen_cup@shelf-rt2': { k: 0.8, dx: -2, dy: 4 },
  'bb:small:sticky_notes@*': { k: 0.75, dx: 16, dy: 14 },
  'bb:wall_frame:cat_print@*': { k: 1.05, dx: 4, dy: 0 },
  'bb:wall_board:letter_board@*': { k: 1.65, flip: true, dx: -2, dy: -4 },
  'bb:small:snow_globe@*': { k: 0.65, flip: true },
  'bb:small:alarm_clock@desk-r2': { k: 0.8, flip: true, dx: 0, dy: 0 },
  'bb:small:bunny_plush@desk-r1': { k: 0.8, flip: true, dx: -4, dy: 0 },
  'bb:small:fidget_cube@desk-l3': { k: 0.45, flip: false, dx: 2, dy: -2 },
  'bb:fav:priya@desk-l2': { k: 1.65, flip: true, dx: 10, dy: 2 },
  'bb:small:rubber_duck@shelf-lb2': { k: 0.6, dx: -8, dy: 12 },
  'bb:wall_board:pegboard@wall-l2': { k: 1.85, dx: -36, dy: 0 },
  'smile_mug@shelf-lt1': { k: 1.1 },
  'smile_mug@*': { dx: 4, dy: 2 },
  'bb:small:plaque@*': { k: 0.7, dx: -8, dy: 16 },
  'bb:small:signed_polaroid@*': { k: 0.7, dx: 8, dy: 6 },
};
const KEY = 'deskTune';
let local: Record<string, Tune> = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } })();
const subs = new Set<() => void>();
export const tuneKey = (item: string, slot: string | '*') => `${item}@${slot}`;
/** the tune for an item in a spot: its all-spots tune, with this spot's own on top */
export function tuneOf(item: string, slot: string): Required<Tune> {
  const all = { ...BAKED[tuneKey(item, '*')], ...local[tuneKey(item, '*')] }, here = { ...BAKED[tuneKey(item, slot)], ...local[tuneKey(item, slot)] };
  const t = { ...all, ...here };
  return { k: t.k ?? 1, flip: t.flip ?? false, dx: t.dx ?? 0, dy: t.dy ?? 0 };
}
export function setTune(item: string, slot: string | '*', t: Tune | null) {
  const key = tuneKey(item, slot);
  if (t) local = { ...local, [key]: { ...local[key], ...t } }; else { const { [key]: _, ...rest } = local; local = rest; }
  try { localStorage.setItem(KEY, JSON.stringify(local)); } catch { /* storage full or blocked */ }
  subs.forEach((f) => f());
}
export const ownTune = (item: string, slot: string | '*') => local[tuneKey(item, slot)];
export const allTunes = () => ({ ...BAKED, ...local });
export const onTune = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
