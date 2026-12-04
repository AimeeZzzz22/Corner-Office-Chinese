// Fine-tuning how each thing looks on the desk: its size, which way it faces, and a small nudge, set per spot (or for
// every spot at once with the key "<item>@*"). Tuned in the desk view (Settings > tune); the tuner keeps its changes in
// this browser (localStorage 'deskTune') and can copy them out, to be written into BAKED below for everyone.
export interface Tune { k?: number; flip?: boolean; dx?: number; dy?: number; flat?: boolean }   // flat: lying down on the surface
export const BAKED: Record<string, Tune> = {   // set by the player in the tuner (2026-12-02/03, incl. whole-side tunes)
  // monitor risers, under the monitor (sized to sit under its foot)
  'bb:riser:book_riser@riser': { k: 1.6 }, 'bb:riser:wood_riser@riser': { k: 1.5 }, 'bb:riser:fairy_riser@riser': { k: 0.9 },
  'bb:small:film_camera@shelf-rb1': { flip: true, dx: 2, dy: 14, k: 0.7 },
  'bb:fav:rio@*': { k: 1.6, flat: true },   // the idea notebook lies open, flat on the desk
  'bb:small:pen_cup@shelf-rt2': { k: 0.8, dx: -2, dy: 4 },
  'bb:small:sticky_notes@*': { k: 0.75, dx: 16, dy: 14 },
  'bb:wall_frame:cat_print@*': { k: 1.05, dx: 4, dy: 0 },
  'bb:wall_board:letter_board@*': { k: 1.65, flip: true, dx: -2, dy: -4 },
  'bb:small:snow_globe@*': { flip: true, k: 0.65 },
  'bb:small:alarm_clock@desk-r2': { flip: true, k: 0.8, dx: 0, dy: 0 },
  'bb:small:bunny_plush@desk-r1': { k: 0.8, flip: true, dx: -4, dy: 0 },
  'bb:small:fidget_cube@desk-l3': { flip: false, k: 0.45, dx: 2, dy: -2 },
  'bb:fav:priya@desk-l2': { k: 1.65, flip: true, dx: 10, dy: 2 },
  'bb:small:rubber_duck@shelf-lb2': { k: 0.6, dx: -8, dy: 12 },
  'bb:wall_board:pegboard@wall-l2': { k: 1.85, dx: -36, dy: 0 },
  'smile_mug@shelf-lt1': { k: 1.1 },
  'smile_mug@*': { dx: 4, dy: 2 },
  'bb:small:plaque@*': { k: 0.7, dx: -8, dy: 16 },
  'bb:small:signed_polaroid@*': { k: 0.7, dx: 8, dy: 6 },
  'bb:small:macaron_tower@desk-l': { k: 0.65, dx: -4, dy: 8 },
  'bb:fav:mei@desk-l': { k: 1.45, dx: 2, dy: 4, flat: false },
  'bb:small:washi_tape@desk-l': { k: 0.7, flip: false, flat: false, dx: 0, dy: 4 },
  'phone@desk-l': { k: 1.15, flip: true, dx: 6, dy: 0, flat: false },
  'phone@desk-r': { k: 1.1, dx: -4, dy: 2 },
  'phone@upper-r': { flat: false },
  'piggy@upper-l': { k: 0.95, dx: -28, dy: 14 },
  'piggy@upper-r': { flip: true },
  'piggy@desk-r': { flip: true, dx: 2, dy: 0 },
  'piggy@shelf-r': { flip: true },
  'piggy@shelf-l': { dx: 0, dy: 2 },
  'clipboard@desk-l': { dx: 2, dy: 4, k: 1.15 },
  'clipboard@upper-l': { dx: 0, dy: 12 },
  'clipboard@shelf-l': { flat: false },
  'clipboard@desk-r': { flip: true, k: 1.05, dx: 0, dy: 12 },
  'clipboard@upper-r': { flip: true, dx: 0, dy: 8 },
  'lamp@desk-l': { k: 1.1, dx: 0, dy: 6 },
  'lamp@upper-l': { dx: 0, dy: 6 },
  'lamp@upper-r': { flip: true, dx: 0, dy: 6 },
  'lamp@desk-r': { flip: true, dx: -6, dy: 4 },
  'bb:pet:toy_mouse@pet-r': { flip: true, k: 0.7, flat: false },
  'bb:pet:toy_mouse@pet-l': { k: 0.75 },
  'bb:small:crystal@desk-l': { k: 0.6, dx: 0, dy: 6 },
  'bb:small:crystal@upper-l': { k: 0.55, dx: -6, dy: 12 },
  'bb:small:crystal@upper-r': { k: 0.6, dx: 0, dy: 4, flip: true },
  'bb:small:crystal@desk-r': { k: 0.6, flip: true, dx: -6, dy: 4 },
  'bb:small:desk_fan@desk-l': { k: 0.75, dx: 0, dy: 8, flip: false },
  'bb:small:desk_fan@upper-l': { k: 0.65, dx: -14, dy: 12 },
  'bb:small:desk_fan@shelf-l': { k: 0.9 },
  'bb:small:desk_fan@desk-r': { k: 0.75, flip: true, dx: -8, dy: 12 },
  'bb:small:desk_fan@upper-r': { flip: true, k: 0.65, dx: -8, dy: 0 },
  'bb:small:file_box@desk-l': { dx: 0, dy: 16 },
  'bb:small:file_box@upper-l': { dx: 16, dy: 12 },
  'bb:small:file_box@upper-r': { flip: true, dx: -2, dy: 16 },
  'bb:small:file_box@desk-r': { flip: true, dx: -12, dy: 20 },
  'bb:small:file_box@shelf-r': { flip: true, dx: 0, dy: 14 },
  'bb:small:file_box@shelf-l': { dx: 0, dy: 14, k: 0.85 },
  'bb:small:film_camera@desk-l': { k: 0.7, dx: 18, dy: 6 },
  'bb:small:film_camera@upper-l': { k: 0.65, dx: -6, dy: 22 },
  'bb:small:film_camera@upper-r': { flip: true, k: 0.75, dx: -4, dy: 16 },
  'bb:small:film_camera@desk-r': { flip: true, dx: -2, dy: 16, k: 0.75 },
  'bb:small:film_camera@shelf-l': { k: 0.7, dx: 0, dy: 18 },
  'bb:small:film_camera@shelf-r': { flip: true, k: 0.65, dx: -10, dy: 8 },
  'bb:small:handheld@desk-l': { k: 0.85, flip: false, dx: 8, dy: 10 },
  'bb:small:handheld@upper-l': { k: 0.8, dx: -8, dy: 20 },
  'bb:small:handheld@shelf-l': { k: 0.8, dx: 2, dy: 8 },
  'bb:small:handheld@shelf-r': { flip: true, k: 0.8, dx: 0, dy: 10 },
  'bb:small:handheld@upper-r': { flip: true, k: 0.8, dx: -10, dy: 10 },
  'bb:small:handheld@desk-r': { flip: true, dx: -6, dy: 12, k: 0.85 },
  'bb:small:hourglass@desk-l': { k: 0.75, dx: 0, dy: 10 },
  'bb:small:hourglass@upper-l': { k: 0.7 },
  'bb:small:hourglass@shelf-l': { k: 0.65, dx: 12, dy: 2 },
  'bb:small:hourglass@shelf-r': { flip: true, k: 0.7, dx: -4, dy: 8 },
  'bb:small:hourglass@upper-r': { k: 0.7, flip: true },
  'bb:small:hourglass@desk-r': { flip: true, k: 0.75, dx: -10, dy: 10 },
  'bb:small:plaque@upper-l': { dx: 2, dy: 12 },
  'bb:small:plaque@desk-r': { flip: true, dx: 0, dy: 10 },
  'bb:small:plaque@upper-r': { flip: true, dx: -2, dy: 10 },
  'bb:small:plaque@shelf-r': { flip: true, dx: 0, dy: 10 },
  'bb:small:signed_polaroid@shelf-r': { flip: true, dx: -2, dy: 12 },
  'bb:small:signed_polaroid@upper-r': { flip: true, dx: -2, dy: 8, k: 0.75 },
  'bb:small:signed_polaroid@desk-r': { flip: true, k: 0.8, dx: 0, dy: 16 },
  'bb:small:signed_polaroid@desk-l': { k: 0.8, dx: 6, dy: 8 },
  'bb:small:snow_globe@desk-l': { k: 0.7, dx: 4, dy: 4, flip: false },
  'bb:small:snow_globe@upper-l': { flip: false },
  'bb:small:snow_globe@shelf-l': { flip: false, dx: -4, dy: 8 },
  'bb:small:snow_globe@shelf-r': { dx: 0, dy: 6 },
  'bb:small:snow_globe@upper-r': { dx: -2, dy: 6, k: 0.7 },
  'bb:small:snow_globe@desk-r': { dx: -12, dy: 2, k: 0.7 },
  'bb:small:sticky_notes@desk-l': { dx: 14, dy: 8 },
  'bb:small:sticky_notes@upper-l': { dx: 12, dy: 12 },
  'bb:small:sticky_notes@shelf-r': { flip: true, dx: 12, dy: 18 },
  'bb:small:sticky_notes@upper-r': { flip: true, dx: 6, dy: 18 },
  'bb:small:sticky_notes@desk-r': { flip: true, dx: 2, dy: 18, k: 0.8 },
  'bb:wide:perfume_tray@desk-l': { k: 0.85, dx: -14, dy: -4 },
  'bb:wide:perfume_tray@upper-l': { k: 0.8, dx: 2, dy: 20 },
  'bb:wide:perfume_tray@upper-r': { flip: true, dx: -2, dy: 14, k: 0.8 },
  'bb:wide:perfume_tray@desk-r': { flip: true, k: 0.85, dx: 46, dy: -6 },
  'bb:wide:perfume_tray@shelf-r': { flip: true, k: 0.85, dx: 0, dy: 22 },
  'bb:wide:perfume_tray@shelf-l': { dx: 0, dy: 22, k: 0.85 },
  'bb:wide:snack_organiser@upper-l': { k: 0.8, dx: 16, dy: 16 },
  'bb:wide:snack_organiser@shelf-l': { k: 0.75, dx: 2, dy: 18 },
  'bb:wide:snack_organiser@shelf-r': { flip: true, dx: 2, dy: 22, k: 0.75 },
  'bb:wide:snack_organiser@upper-r': { flip: true, k: 0.8, dx: -16, dy: 12 },
  'bb:wide:snack_organiser@desk-r': { flip: true, k: 0.8, dx: 34, dy: -4 },
  'bb:wide:snack_organiser@desk-l': { k: 0.8, dx: -32, dy: 0 },
  'bb:fav:rio@shelf-rb2': { k: 2.05, flip: false, dx: -2, dy: 0 },
  'bb:small:alarm_clock@upper-l': { k: 0.8, dx: 6, dy: 6 },
  'bb:small:alarm_clock@*': { k: 1.05 },
  'bb:fav:priya@desk-l': { k: 1.5, flip: true, dx: 0, dy: 2 },
  'bb:fav:priya@upper-l': { k: 1.35, dx: 0, dy: 6 },
  'bb:fav:priya@upper-r': { k: 1.35, dx: -6, dy: 0 },
  'bb:fav:priya@desk-r': { k: 1.35, dx: -10, dy: 0 },
  'bb:lamp:lava_lamp@desk-l': { k: 0.9, flip: true },
  'bb:lamp:lava_lamp@upper-l': { k: 0.85 },
  'bb:lamp:lava_lamp@shelf-l': { k: 0.7 },
  'bb:lamp:lava_lamp@upper-r': { flip: true, k: 0.85 },
  'bb:lamp:lava_lamp@desk-r': { flip: true, k: 0.9 },
  'bb:pet:yarn_ball@pet-l': { k: 0.6 },
  'bb:pet:yarn_ball@pet-r': { k: 0.6, flip: false },
  'bb:lamp:moon_lamp@upper-l': { k: 0.9 },
  'bb:lamp:moon_lamp@shelf-l': { k: 0.75 },
  'bb:lamp:moon_lamp@upper-r': { k: 0.9 },
  'bb:lamp:moon_lamp@shelf-r': { k: 0.75 },
  'bb:lamp:moon_lamp@desk-r': { k: 1, flat: false },
  'bb:riser:book_riser@desk-l': { flat: false },
  'bb:small:bunny_plush@desk-l': { k: 0.85 },
  'bb:small:bunny_plush@upper-l': { k: 0.75 },
  'bb:small:bunny_plush@shelf-l': { k: 0.65 },
  'bb:small:bunny_plush@upper-r': { flip: true, k: 0.75 },
  'bb:small:bunny_plush@shelf-r': { k: 0.65, flip: true },
  'bb:small:bunny_plush@desk-r': { k: 0.85 },
  'bb:small:goldfish_bowl@desk-l': { k: 0.8 },
  'bb:small:goldfish_bowl@upper-l': { k: 0.7 },
  'bb:small:goldfish_bowl@shelf-l': { k: 0.6 },
  'bb:small:goldfish_bowl@upper-r': { flip: true, k: 0.7 },
  'bb:small:goldfish_bowl@desk-r': { flip: true, k: 0.8 },
  'bb:small:goldfish_bowl@shelf-r': { flip: true, k: 0.6 },
  'bb:small:pumpkin_mug@desk-l': { flip: false, k: 0.75 },
  'bb:small:pumpkin_mug@upper-l': { k: 0.65 },
  'bb:small:pumpkin_mug@upper-r': { flip: true, k: 0.65 },
  'bb:small:pumpkin_mug@desk-r': { flip: true, k: 0.75 },
  'bb:small:rubber_duck@desk-l': { flip: false, k: 0.75 },
  'bb:small:rubber_duck@upper-l': { k: 0.65 },
  'bb:small:rubber_duck@shelf-l': { k: 0.55 },
  'bb:small:rubber_duck@shelf-r': { flip: true, k: 0.55 },
  'bb:small:rubber_duck@upper-r': { flip: true, k: 0.65 },
  'bb:small:rubber_duck@desk-r': { flip: true, k: 0.75 },
  'bb:small:sketchbook@desk-l': { k: 0.9 },
  'bb:small:sketchbook@upper-l': { k: 0.8, flat: false },
  'bb:small:sketchbook@upper-r': { flip: true, k: 0.8 },
  'bb:small:sketchbook@desk-r': { flip: true, k: 0.9 },
  'bb:small:vanity_mirror@desk-l': { k: 0.9 },
  'bb:small:vanity_mirror@upper-l': { k: 0.8 },
  'bb:small:vanity_mirror@shelf-l': { k: 0.7 },
  'bb:small:vanity_mirror@shelf-r': { flip: true, k: 0.7 },
  'bb:small:vanity_mirror@upper-r': { flip: true, k: 0.8 },
  'bb:small:vanity_mirror@desk-r': { flip: true, k: 0.9 },
  'bb:wall_board:calendar_board@wall-l': { k: 1.7 },
  'bb:wall_board:calendar_board@wall-r': { k: 1.7 },
  'bb:wide:record_player@desk-l': { k: 0.9 },
  'bb:wide:record_player@upper-l': { k: 0.8 },
  'bb:wide:record_player@desk-r': { flip: true, k: 0.9 },
  'bb:wide:record_player@upper-r': { flip: true, k: 0.8 },
  'bb:wide:sewing_machine@desk-l': { k: 0.9 },
  'bb:wide:sewing_machine@upper-l': { k: 0.85 },
  'bb:wide:sewing_machine@shelf-l': { k: 0.75 },
  'bb:wide:sewing_machine@shelf-r': { flip: true, k: 0.75 },
  'bb:wide:sewing_machine@upper-r': { flip: true, k: 0.85 },
  'bb:wide:sewing_machine@desk-r': { flip: true, k: 0.9 },
  'bb:small:boba_tea@desk-l': { k: 0.9 },
  'bb:small:boba_tea@upper-l': { k: 0.8 },
  'bb:small:boba_tea@upper-r': { k: 0.8 },
  'bb:small:boba_tea@desk-r': { k: 0.9 },
};
const KEY = 'deskTune';
let local: Record<string, Tune> = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } })();
const subs = new Set<() => void>();
export const tuneKey = (item: string, slot: string | '*') => `${item}@${slot}`;
/** the side group of a spot: 'desk-l2' -> 'desk-l', 'shelf-rt1' -> 'shelf-r', 'upper-r3' -> 'upper-r', 'wall-l1' -> 'wall-l' */
export const groupOf = (slot: string) => slot.replace(/^([a-z]+)-([lr]).*$/, '$1-$2');
/** the tune for an item in a spot: its every-spot tune, then this side's (e.g. every spot on the left desk), then this spot's own */
// tuneOf runs for every thing on every frame and for every spot tried while dragging, so answers are kept until a
// tune changes. A free spot keeps its own key only if it has its own tune; otherwise it shares its side's answer.
const memo = new Map<string, Required<Tune>>();
export function tuneOf(item: string, slot: string): Required<Tune> {
  const key = slot.includes('@') && !(BAKED[tuneKey(item, slot)] || local[tuneKey(item, slot)]) ? `${item}@${groupOf(slot)}@free` : tuneKey(item, slot);
  let r = memo.get(key); if (!r) { r = tuneOf0(item, slot); memo.set(key, r); }
  return r;
}
function tuneOf0(item: string, slot: string): Required<Tune> {
  const get = (k: string) => ({ ...BAKED[tuneKey(item, k)], ...local[tuneKey(item, k)] });
  // a spot the player chose freely ('desk-l@452,500') has no tune of its own yet: it borrows one set for a fixed spot
  // on the same side (desk-l2 …) when that side has no whole-side tune
  const own = slot.includes('@') ? Object.keys({ ...BAKED, ...local }).find((k) => k.startsWith(`${item}@${groupOf(slot)}`) && /\d$/.test(k)) : undefined;
  const t = { ...get('*'), ...(own ? get(own.split('@')[1]) : {}), ...get(groupOf(slot)), ...get(slot) };
  return { k: t.k ?? 1, flip: t.flip ?? false, dx: t.dx ?? 0, dy: t.dy ?? 0, flat: t.flat ?? false };
}
export function setTune(item: string, slot: string | '*', t: Tune | null) {
  const key = tuneKey(item, slot);
  if (t) local = { ...local, [key]: { ...local[key], ...t } }; else { const { [key]: _, ...rest } = local; local = rest; }
  memo.clear();
  try { localStorage.setItem(KEY, JSON.stringify(local)); } catch { /* storage full or blocked */ }
  subs.forEach((f) => f());
}
export const ownTune = (item: string, slot: string | '*') => local[tuneKey(item, slot)];
export const allTunes = () => ({ ...BAKED, ...local });
export const onTune = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

// ---- where each thing may go (desk / upper / shelf / wall), changed in the tuner; overrides the item's own list
export const BAKED_FITS: Record<string, string[]> = {   // set by the player in the tuner
  'bb:fav:rio': ['desk'],   // lies flat, so only on the desk: shelves hold things that stand up
  clipboard: ['desk', 'upper'],
  'bb:small:desk_fan': ['desk', 'upper'],
  'bb:fav:priya': ['desk', 'upper'],
  'bb:lamp:lava_lamp': ['desk', 'upper'],
  'bb:small:pumpkin_mug': ['desk', 'upper'],
  'bb:small:sketchbook': ['desk', 'upper'],
  'bb:wide:record_player': ['desk', 'upper'],
  'bb:small:boba_tea': ['desk', 'upper'],
};
const FKEY = 'deskFits';
let localFits: Record<string, string[]> = (() => { try { return JSON.parse(localStorage.getItem(FKEY) ?? '{}'); } catch { return {}; } })();
export const fitsOverride = (item: string): string[] | undefined => localFits[item] ?? BAKED_FITS[item];
export function setFits(item: string, kinds: string[] | null) {
  if (kinds) localFits = { ...localFits, [item]: kinds }; else { const { [item]: _, ...rest } = localFits; localFits = rest; }
  try { localStorage.setItem(FKEY, JSON.stringify(localFits)); } catch { /* storage full or blocked */ }
  subs.forEach((f) => f());
}
export const allFits = () => ({ ...BAKED_FITS, ...localFits });
