import type { PetCare } from './pet';
import { ChatMsg } from './work';
import { ZH } from './lang';
import { COMPANIES, COWORKERS, COWORKER_IDS, CompanyId, CoworkerId, SLIP_MINS, TaskType, HomeAct, DEV } from './data';
import { DEFAULT_LOOK, Look, fixLook } from './look';
import { Focus, Reminders, SoundMode } from './obdata';
import { freeSlot } from './deskSlots';

export interface Slip { mins: number; who: CoworkerId; job: number }
export interface Order {
  mins: number; who: CoworkerId | null; jobTitle: string; doing: string;
  focus: string; type: TaskType; steps: { text: string; done: boolean }[];
  startedAt: number; endsAt: number;          // timestamps, so the timer survives a reload or a closed tab
  practice?: boolean;                         // the guide's 1-minute practice order
}
export interface Result { finished: boolean; coins: number; xp: number; promoted?: number; bonus?: string[]; who: CoworkerId | null; heartBefore: number; heartAfter: number; minutes: number; practice?: boolean }
// onboarding: offer letter -> first-day look -> welcome tour -> badge photo -> work vibe -> desk gifts -> first work order
// one finished or stopped work order, kept for the desk computer's history
// a letter in the mail: a coworker's thank-you when a new heart fills, or the end-of-week payday envelope
export interface Note { id: number; kind: 'thanks' | 'payday' | 'welcome' | 'recap' | 'birthday'; from: CoworkerId | null; level: number; coins: number; week: string }
export interface Past { at: number; mins: number; worked: number; who: CoworkerId | null; job: string; focus: string; type: TaskType; finished: boolean; coins: number; xp: number; steps: number; stepsDone: number }
export type Phase = 'offer' | 'tour' | 'booth' | 'badge' | 'vibe' | 'quiz' | 'gifts' | 'desk' | 'home' | 'house' | 'free' | 'tray' | 'focus' | 'work' | 'timesup' | 'result';
export interface HomeTask { key: HomeAct; what: string; mins: number; startedAt: number; endsAt: number; stopped?: number }
export interface HomeDone { at: number; key: HomeAct; what: string; mins: number; worked: number; xp: number; finished: boolean }
export interface Save {
  v: 1; name: string; coins: number; xp: number; company: CompanyId;
  hearts: Record<CoworkerId, number>; ordersDone: Record<CoworkerId, number>;
  tray: Slip[]; picked: { mins: number; who: CoworkerId | null; job: number; practice?: boolean } | null;
  tipsSeen: string[];   // the one-time tips already shown (Guide.tsx TIPS)
  guide: number;   // the first-day guide: the step it's on, or -1 when it's done or skipped (see Guide.tsx)
  order: Order | null; result: Result | null; phase: Phase;
  fast: boolean; sound: boolean; music: boolean; musicVol: number;   // background music on/off and its volume (0-1)
               // fast: demo speed, 1 minute = 1 second
  labelsBy: Partial<Record<CompanyId, string[]>>;   // walk labels edited in the demo, per office; missing = the map's own labels
  look: Look; pet: string; badgeNo: string;
  birthday: { m: number; d: number } | null;   // d = 0 while the day isn't picked yet
  vibe: string | null; vibeDraws: number;     // up to 2 redraws, then the vibe is set for good
  quiz: { focus: Focus | null; sound: SoundMode | null; reminders: Reminders | null };
  tourStop: number; firstOrder: boolean; lookDone: boolean;
  history: Past[];
  // at home after hours: one self-improvement task at a time (XP only), and a log of them
  homeTask: HomeTask | null; homeLog: HomeDone[];
  // at home: the dish you last cooked (eat it at the table), a snack taken from the fridge, and sleep (real time)
  meal: { what: string; at: number } | null; snack: string | null; sleep: { since: number; nap: boolean } | null;
  rested: string;
  petWear: string[];
  petNick: string;   // the name you gave your pet ('' = called by its kind)
  petLove: number;   // affection points (pet.ts TIERS)
  petTierSeen: number;   // the highest tier already celebrated
  petCare: PetCare | null;   // today's care: water, food, cleaning, pats
  petToysSeen: string[];   // toys already given (the first time beside the pet earns a heart)   // what the pet is wearing (blind-pack pet accessory ids): the scarf, plus a hat OR a bow
  lamps: boolean[];   // home lamps switched on (floor lamp, table lamp, bedside, desk)   // the day (toDateString) you woke after 8 hours' sleep: work orders that day give +20% XP
  // lookDone: the first-day look was picked (the booth then works as a retake)
  desk: string[];     // starter gifts already unwrapped
  place: Record<string, string | null>;
  placeHome: Record<string, string | null>;
  notify: boolean;   // a system notification when time's up and the game is in the background
  textSize: 0 | 1 | 2;   // bigger panels and text: 0 normal, 1 large, 2 larger
  analytics: boolean | null;   // playtest analytics: null = not asked yet, true = the player said yes
  checkins: { day: string; a: 0 | 1 | 2 | null; note: string }[];   // the evening question for testers: did it feel like company today?
  homeDeskV: number;   // 2: the home desk is the corner one (spots from the first, front-on desk don't fit it)   // things set out on the home desk (each thing is at home or at the office, never both)
  // the piggy bank: minutes of finished work toward the next blind box, boxes waiting to be opened, and today's count
  blind: { mins: number; ready: number; day: string; earned: number };
  pack: Record<string, number>;
  sinceSecret: number; sparkles: number; setsClaimed: string[];
  plantDays: number; plantLast: string; lastSeen: number;
  bdayYear: number;
  day1: string; clock: Record<string, number>; lateSent: string; reviewWeek: string;   // the first real workday; clock-in time (minutes after midnight) by day; work-rule checks already done
  chat: ChatMsg[]; chatSeen: number;
  goal: { key: 'min3' | 'short' | 'morning' | 'rest'; week: string } | null; meets: number;   // the small goal set at the last one-to-one (checked the next week); one-to-ones so far        // messages in the Chat app (the boss), and the newest one already seen                          // the last year the birthday card came   // days with a finished order (the desk plant grows on them), the last such day; when the player was last here   // packs since the last secret (a secret is guaranteed by 40), sparkles from repeats, finished series already rewarded
  treats: { day: string; have: string[]; used: string[] };   // today's food and drink; used = bonuses already spent today
  fridge: { day: string; item: string | null; fortune: number };   // what (if anything) is in the fridge today
  notes: Note[]; mailbox: Note[]; payWeek: string;
  started: number; recapWeek: string;        // when this save first started; the last week a "your week" letter was sent (the recap unlocks after 7 days)
  finds: { id: string; at: number }[];       // blind pack finds with their time, for the weekly journal (the newest 80)   // letters waiting in the mail (thank-you notes, payday), and the last week that was paid
  games: { plays: number; best: number; intro: boolean };
  chimeOnly: boolean;   // sound: only the time's-up chime, no other sounds (Settings)   // the mini-game: rounds played, best score, and whether its coworker has asked for help yet
  surprise: 'none' | 'waiting' | 'opened';   // the welcome gift in the office, after onboarding   // things won from blind boxes, with how many of each   // where each unwrapped item is: a slot id (see deskSlots.ts), or null when it's in storage
}

const zero = () => Object.fromEntries(COWORKER_IDS.map((k) => [k, 0])) as Record<CoworkerId, number>;
// Each coworker owns their own tasks; only which length their order lands on is random.
export function newTray(company: CompanyId): Slip[] {
  const ids = [...COMPANIES[company].people].sort(() => Math.random() - 0.5).slice(0, SLIP_MINS.length);
  return SLIP_MINS.map((mins, i) => ({ mins, who: ids[i], job: Math.floor(Math.random() * COWORKERS[ids[i]].jobs.length) }));
}
export const fresh = (): Save => {
  const company: CompanyId = Math.random() < 0.5 ? 'stitchlight' : 'moonpuff';      // the offer letter comes from a random company
  return { v: 1, name: '', coins: 0, xp: 0, company, hearts: zero(), ordersDone: zero(), tray: newTray(company), picked: null, order: null, result: null, phase: 'offer', fast: false, sound: true, music: true, musicVol: 0.6, labelsBy: {},
    look: { ...DEFAULT_LOOK }, pet: 'orange_cat', birthday: null, badgeNo: `${String(Math.floor(Math.random() * 9000) + 1000)}`, vibe: null, vibeDraws: 0,
    quiz: { focus: null, sound: null, reminders: null }, tourStop: 0, firstOrder: true, lookDone: false, history: [], desk: [], place: {}, placeHome: {}, homeDeskV: 2, checkins: [], analytics: null, notify: false, textSize: 0, games: { plays: 0, best: 0, intro: false }, chimeOnly: false, blind: { mins: 0, ready: 0, day: '', earned: 0 }, pack: {}, treats: { day: '', have: [], used: [] }, fridge: { day: '', item: null, fortune: 0 }, surprise: 'none', notes: [], mailbox: [], payWeek: '', started: Date.now(), recapWeek: '', finds: [], sinceSecret: 0, sparkles: 0, setsClaimed: [], plantDays: 0, plantLast: '', lastSeen: Date.now(), bdayYear: 0, day1: '', clock: {}, lateSent: '', reviewWeek: '', chat: [], chatSeen: 0, goal: null, meets: 0, guide: -1, tipsSeen: [], homeTask: null, homeLog: [], meal: null, snack: null, sleep: null, rested: '', lamps: [true, true, true, true], petWear: [], petNick: '', petLove: 0, petTierSeen: 0, petCare: null, petToysSeen: [] };
};

const KEY = ZH ? 'corner-office-demo-v1-zh' : 'corner-office-demo-v1';   // both sites share one origin on GitHub Pages
export function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && s.v === 1) {
      // older saves: Stitchlight only, with one set of labels
      const labelsBy = s.labelsBy ?? (Array.isArray(s.labels) ? { stitchlight: s.labels } : {});
      const out: Save = { ...fresh(), ...s, labelsBy, hearts: { ...zero(), ...s.hearts }, ordersDone: { ...zero(), ...s.ordersDone } };
      delete (out as unknown as { labels?: unknown }).labels;
      if ((s.phase as string) === 'intro') out.phase = 'offer';
      // saves from before the starter gifts: anyone already past onboarding gets the full starter desk
      if (!Array.isArray(s.desk)) out.desk = s.lookDone && ['free', 'tray', 'focus', 'work', 'timesup', 'result'].includes(s.phase) ? ['lamp', 'clipboard', 'piggy', 'phone'] : [];
      // saves from before the desk phone was a gift: it was already on the desk
      if (out.desk.includes('piggy') && !out.desk.includes('phone') && out.phase !== 'gifts') out.desk = [...out.desk, 'phone'];
      // unwrapped things with no spot yet go to their home spot
      out.checkins = s.checkins ?? []; out.analytics = s.analytics ?? null; out.notify = !!s.notify; out.textSize = s.textSize ?? 0;
      out.place = { ...(s.place ?? {}) }; out.placeHome = { ...(s.placeHome ?? {}) }; if (s.homeDeskV !== 2) { out.placeHome = {}; out.desk = out.desk.filter((d) => d !== 'home_lamp'); out.homeDeskV = 2; }   // the home desk changed shape: what was on it goes back in the backpack for (const d of out.desk) if (!(d in out.place) && !out.placeHome[d]) out.place[d] = freeSlot(d, out.place);
      // saves from before the welcome gift: anyone already past onboarding has it waiting
      if (typeof s.guide !== 'number') out.guide = -1;
      if (!Array.isArray(s.tipsSeen)) out.tipsSeen = [];
      if (!Array.isArray(s.mailbox)) out.mailbox = [];
      if (typeof s.started !== 'number') out.started = Math.min(Date.now(), ...(s.history ?? []).map((h: { at: number }) => h.at));
      if (typeof s.recapWeek !== 'string') out.recapWeek = '';
      if (!Array.isArray(s.finds)) out.finds = [];
      if (typeof s.sinceSecret !== 'number') out.sinceSecret = 0;
      if (typeof s.sparkles !== 'number') out.sparkles = 0;
      if (!Array.isArray(s.setsClaimed)) out.setsClaimed = [];
      if (typeof s.plantDays !== 'number') { const days = new Set((s.history ?? []).filter((h: { finished: boolean }) => h.finished).map((h: { at: number }) => new Date(h.at).toDateString())); out.plantDays = days.size; out.plantLast = ''; }
      if (typeof s.lastSeen !== 'number') out.lastSeen = Date.now();
      if (typeof s.bdayYear !== 'number') out.bdayYear = 0;
      if (typeof s.meets !== 'number') { out.meets = 0; out.goal = null; }
      if (typeof s.day1 !== 'string') { out.day1 = s.phase && !['offer', 'tour', 'booth', 'badge', 'vibe', 'quiz', 'gifts', 'desk'].includes(s.phase) ? new Date().toDateString() : ''; out.clock = {}; out.lateSent = ''; out.reviewWeek = ''; out.chat = []; out.chatSeen = 0; }   // letters already read, kept in the computer's Mail app
      if (!s.surprise) out.surprise = s.lookDone && ['free', 'tray', 'focus', 'work', 'timesup', 'result', 'desk'].includes(s.phase) ? 'waiting' : 'none';
      if (!Array.isArray(s.homeLog)) { out.homeLog = []; out.homeTask = null; }
      if (s.meal === undefined) { out.meal = null; out.snack = null; out.sleep = null; }
      if (s.rested === undefined) out.rested = '';
      if (!Array.isArray(s.lamps)) out.lamps = [true, true, true, true];
      if (!s.games) out.games = { plays: 0, best: 0, intro: false };
      if (typeof s.chimeOnly !== 'boolean') out.chimeOnly = s.quiz?.sound === 'chime';
      if ((s.phase as string) === 'quiz') out.phase = 'gifts';   // the work style quiz is gone: straight on to the desk
      if (!DEV) out.fast = false;   // fast demo time is a developer tool
      if (typeof s.petNick !== 'string') out.petNick = '';
      if (typeof s.petLove !== 'number') { out.petLove = 0; out.petTierSeen = 0; out.petCare = null; out.petToysSeen = []; }
      if (!Array.isArray(s.petWear)) out.petWear = typeof s.petWear === 'string' ? [s.petWear] : [];
      if (s.music === undefined) { out.music = s.quiz?.sound !== 'silent' && s.quiz?.sound !== 'chime'; out.musicVol = 0.6; }
      out.look = fixLook(out.look); out.history = out.history ?? [];
      return out;
    }
  } catch { /* storage unavailable */ }
  return fresh();
}
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable */ } }
// Settings → Import a save: accepts what "Copy my save" produced (or a bare save), then the page reloads into it
export function importSave(text: string): boolean {
  try { const j = JSON.parse(text.trim()); const sv = j && j.save ? j.save : j; if (!sv || sv.v !== 1 || !sv.company) return false; localStorage.setItem(KEY, JSON.stringify(sv)); return true; } catch { return false; }
}
export function wipe() { try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ } }

// "Suits you" on an order length: learned from what you actually finish, once there are 3 finished orders
// (the 1-minute practice and custom times don't count). The length you finish most often; a tie goes to the latest.
export function suitsMins(s: Save): number | null {
  const done = s.history.filter((h) => h.finished && (SLIP_MINS as readonly number[]).includes(h.mins));
  if (done.length < 3) return null;
  const n = new Map<number, number>(); done.forEach((h) => n.set(h.mins, (n.get(h.mins) ?? 0) + 1));
  const top = Math.max(...n.values());
  return [...done].reverse().find((h) => n.get(h.mins) === top)!.mins;
}
