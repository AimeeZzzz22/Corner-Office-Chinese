// Fine-tuning how each thing looks on the desk: its size, which way it faces, and a small nudge, set per spot (or for
// every spot at once with the key "<item>@*"). Tuned in the desk view (Settings > tune); the tuner keeps its changes in
// this browser (localStorage 'deskTune') and can copy them out, to be written into BAKED below for everyone.
export interface Tune { k?: number; flip?: boolean; dx?: number; dy?: number }
export const BAKED: Record<string, Tune> = {};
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
