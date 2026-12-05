// Your pet's affection: care when it asks (water, food, cleaning), pats (free, any time), and toys put beside it.
// Five tiers; each one unlocks something. Nothing is ever lost: missed days just don't add.
import { t } from './lang';

export const TIERS = [
  { at: 0, name: t('Just met', '刚认识'), unlock: '' },
  { at: 15, name: t('Getting to know you', '熟悉了'), unlock: t('When you pat it, now and then it rolls over for you', '摸摸它时，偶尔会打滚给你看') },
  { at: 45, name: t('Good friends', '好朋友'), unlock: t('A new look: the flower crown', '新装扮：小花环') },
  { at: 100, name: t('Always together', '形影不离'), unlock: t('It follows you around at home', '在家会跟着你走') },
  { at: 180, name: t('Loves you most', '最爱你'), unlock: t('Sleeps by your bed, and a look of its own: the little crown', '睡在你床边，还有专属装扮：小皇冠') },
];
export const tierOf = (love: number) => { let i = 0; TIERS.forEach((x, k) => { if (love >= x.at) i = k; }); return i; };   // 0-4

export const CARE = { water: 2, food: 2, clean: 3, pat: 1, toy: 5 };   // a full day of care is about 14
export const PATS_A_DAY = 3;   // pats are free and never run out; only the first three a day add affection
/** things the pet plays with: they go beside the pet, not on the desk */
export const TOYS = ['pet:toy_mouse', 'pet:yarn_ball', 'fav:bean'];
/** looks the pet earns from affection (not found in packs) */
export const LOVE_WEAR = { 'pet:flower_crown': 2, 'pet:little_crown': 4 } as Record<string, number>;

export type Need = 'water' | 'food' | 'clean';
export const NEEDS: Need[] = ['water', 'food', 'clean'];
/** water, food and cleaning: when each was last done (ms, 0 = never); pats counted per day */
export interface PetCare { day: string; water: number; food: number; clean: number; pats: number }
export const today = () => new Date().toDateString();
/** the start of the care round we're in. Water and food: twice a day, a round starting at 6:00 (the work day) and one at
 *  15:00 (after work). Cleaning: once a day, from 6:00. Missed rounds don't pile up: the pet just waits for you. */
export function roundStart(kind: Need, now = Date.now()) {
  const d = new Date(now), at = (h: number, back = 0) => { const x = new Date(d); x.setDate(x.getDate() - back); x.setHours(h, 0, 0, 0); return +x; };
  if (kind !== 'clean' && now >= at(15)) return at(15);
  if (now >= at(6)) return at(6);
  return kind === 'clean' ? at(6, 1) : at(15, 1);
}
/** today's care, read from any older save (it used to keep a yes/no per day) */
export const careToday = (c: (Partial<Omit<PetCare, Need>> & Record<Need, number | boolean | undefined>) | PetCare | null | undefined): PetCare => {
  const same = !!c && c.day === today(), when = (v: number | boolean | undefined) => (typeof v === 'number' ? v : v && same ? roundStart('clean') + 1 : 0);
  return { day: today(), water: when(c?.water), food: when(c?.food), clean: when(c?.clean), pats: same ? c?.pats ?? 0 : 0 };
};
/** does the pet want this now? */
export const wants = (c: PetCare | null | undefined, kind: Need, now = Date.now()) => careToday(c)[kind] < roundStart(kind, now);
export const wanted = (c: PetCare | null | undefined) => NEEDS.filter((k) => wants(c, k));
/** when it will next want this (for "again this afternoon" / "again tomorrow morning") */
export const nextRound = (kind: Need): 'pm' | 'am' => (kind !== 'clean' && new Date().getHours() >= 6 && new Date().getHours() < 15 ? 'pm' : 'am');

/** what "cleaning up" is for each animal */
export const cleanKind = (pet: string): 'litter' | 'pad' | 'hay' | 'pond' => (/cat|fox/.test(pet) ? 'litter' : /corgi/.test(pet) ? 'pad' : /hamster|bunny/.test(pet) ? 'hay' : 'pond');
export const cleanName = (pet: string) => ({ litter: t('Scoop the litter', '铲屎'), pad: t('New pee pad', '换尿垫'), hay: t('Fresh bedding', '换垫料'), pond: t('Clean its pond', '清理小水池') })[cleanKind(pet)];

/** the change to the save for a care action (or a new toy); null if it isn't wanted right now. Pats always go through
 *  (they're free) but only the first few a day add affection. Reaching a tier that brings a new look puts it in your
 *  things to put on the pet. */
export function careUpdate(s: { petLove: number; petCare: PetCare | null; pack: Record<string, number>; petToysSeen: string[] }, kind: Need | 'pat' | 'toy', toy?: string) {
  const c = careToday(s.petCare);
  if (kind === 'water' || kind === 'food' || kind === 'clean') { if (!wants(c, kind)) return null; }
  if (kind === 'toy' && (!toy || s.petToysSeen.includes(toy))) return null;
  const gain = kind === 'pat' ? (c.pats < PATS_A_DAY ? CARE.pat : 0) : CARE[kind];
  const love = s.petLove + gain, tier = tierOf(love), pack = { ...s.pack };
  for (const [w, need] of Object.entries(LOVE_WEAR)) if (tier >= need) pack[w] = Math.max(1, pack[w] ?? 0);
  return {
    petLove: love, pack,
    petCare: kind === 'toy' ? c : kind === 'pat' ? { ...c, pats: c.pats + 1 } : { ...c, [kind]: Date.now() },
    petToysSeen: kind === 'toy' ? [...s.petToysSeen, toy!] : s.petToysSeen,
  };
}
