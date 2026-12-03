// Your pet's affection: daily care (water, food, cleaning), pats once you know each other, and toys put beside it.
// Five tiers; each one unlocks something. Nothing is ever lost: missed days just don't add.
import { t } from './lang';

export const TIERS = [
  { at: 0, name: t('Just met', '刚认识'), unlock: '' },
  { at: 15, name: t('Getting to know you', '熟悉了'), unlock: t('Pats: tap it any time for a little cuddle', '摸摸：随时可以摸摸它') },
  { at: 45, name: t('Good friends', '好朋友'), unlock: t('A new look: the flower crown', '新装扮：小花环') },
  { at: 100, name: t('Always together', '形影不离'), unlock: t('It follows you around at home', '在家会跟着你走') },
  { at: 180, name: t('Loves you most', '最爱你'), unlock: t('Sleeps by your bed, and a look of its own: the little crown', '睡在你床边，还有专属装扮：小皇冠') },
];
export const tierOf = (love: number) => { let i = 0; TIERS.forEach((x, k) => { if (love >= x.at) i = k; }); return i; };   // 0-4

export const CARE = { water: 3, food: 3, clean: 3, pat: 1, toy: 5 };
export const PATS_A_DAY = 3;
/** things the pet plays with: they go beside the pet, not on the desk */
export const TOYS = ['pet:toy_mouse', 'pet:yarn_ball', 'fav:bean'];
/** looks the pet earns from affection (not found in packs) */
export const LOVE_WEAR = { 'pet:flower_crown': 2, 'pet:little_crown': 4 } as Record<string, number>;

export interface PetCare { day: string; water: boolean; food: boolean; clean: boolean; pats: number }
export const today = () => new Date().toDateString();
export const careToday = (c: PetCare | null | undefined): PetCare => (c && c.day === today() ? c : { day: today(), water: false, food: false, clean: false, pats: 0 });

/** what "cleaning up" is for each animal */
export const cleanName = (pet: string) =>
  /cat|fox|corgi/.test(pet) ? t('Scoop the litter', '铲屎')
  : /hamster|bunny/.test(pet) ? t('Fresh bedding', '换垫料')
  : t('Clean its pond', '清理小水池');   // duckling, frog

/** the change to the save for a care action (or a new toy); null if it's already done today. Reaching a tier that
 *  brings a new look puts it in your things to put on the pet. */
export function careUpdate(s: { petLove: number; petCare: PetCare | null; pack: Record<string, number>; petToysSeen: string[] }, kind: 'water' | 'food' | 'clean' | 'pat' | 'toy', toy?: string) {
  const c = careToday(s.petCare);
  if (kind === 'water' || kind === 'food' || kind === 'clean') { if (c[kind]) return null; }
  if (kind === 'pat' && c.pats >= PATS_A_DAY) return null;
  if (kind === 'toy' && (!toy || s.petToysSeen.includes(toy))) return null;
  const love = s.petLove + CARE[kind], tier = tierOf(love), pack = { ...s.pack };
  for (const [w, need] of Object.entries(LOVE_WEAR)) if (tier >= need) pack[w] = Math.max(1, pack[w] ?? 0);
  return {
    petLove: love, pack,
    petCare: kind === 'toy' ? c : kind === 'pat' ? { ...c, pats: c.pats + 1 } : { ...c, [kind]: true },
    petToysSeen: kind === 'toy' ? [...s.petToysSeen, toy!] : s.petToysSeen,
  };
}
