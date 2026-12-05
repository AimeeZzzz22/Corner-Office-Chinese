import { setMusic } from './bgm';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Office from './Office';
import { COMPANIES, COWORKERS, CompanyId, HOME, HomeAct, SHOWER_POSE, TOILET_POSE, WORKOUT_POSE, TEST_ANYTIME, DEV, officeOpen, CoworkerId, GRADES, GRADE_NAME, HEART_POINTS, PRACTICE_PAY, RAISE, TASK_TYPES, TYPE_LABEL, TaskType, coinsAt, gradeOf, pay, xpAt } from './data';
import { Order, Result, Save, fresh, load, newTray, store, suitsMins, wipe } from './state';
import { play, setSound } from './sfx';
import { Badge, Booth, Offer, TourCard, Vibe } from './Onboarding';
import DeskView, { PLANT, WorkScene, cornerOf } from './Desk';
import { DEFAULT_LOOK, Parts, bathSheet, compose, loadParts } from './look';
import { TOUR } from './obdata';
import Computer from './Tasklet';
import Shop, { BOX_DAY_MAX, BOX_MINS, PITY, addMinutes, featured, loadItems, piggyToday } from './BlindBox';
import VibeGallery from './VibeGallery';
import { ZH, t, t as tr } from './lang';
import { AvatarStack, MailLetter, PullSummary, thisWeek, weekKey, weekStart } from './ui';
import { WEEK_MS, WeekJournal } from './Week';
import { BIRTHDAY, Holiday, birthdayToday, holidayOn, isBirthday } from './holidays';
import type { Note } from './state';
import { Bakery, Fridge } from './Bakery';
import MiniGame, { gameUnlocked } from './MiniGame';
import { FORTUNES, FRIDGE, fridgeToday, treat, treatsToday } from './treats';
import { Unwrap } from './Desk';
import { SLOTS, STARTER, bbId, deskable, freeSlot, item as deskItem, WEARABLE, petSprite } from './deskSlots';
import type { Tile } from './Office';
import { Coach, GCtx, STEPS, TIPS, gEmit } from './Guide';
import { ChatMsg, MEET_CHOICES, checkLate, clockIn, fmtClock, minsNow, rulesOf, ruled, unreadChat, weekReview, QUICK_LATE, bossLine, inToday } from './work';
import { GoHome, Meeting, Arrive } from './Work';
import { GOAL_TEXT } from './meetScript';
import { THANKS } from './stories';
import { AnalyticsAsk, DailyAsk, FeedbackBox, ImportBox, VERSION, askTonight, copySave, dayNo } from './Feedback';
import { privateWords, startAnalytics, track } from './analytics';
import { askNotify, canNotify, notifyBlocked, setNotifyOn, timesUp } from './notify';
import PetCard from './PetCard';
import { tierOf, wanted, Need } from './pet';
import { ACTS, ActSheet, CalendarCard, FridgeCard, HomeTimer, workoutDaysIn, SleepCard, actButton, fmtHM, homeStatus, homeXp, isAct, nightNow, RESTED_H } from './Home';

const A = `${import.meta.env.BASE_URL}assets/`;
const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const Head = ({ id, size = 56 }: { id: CoworkerId; size?: number }) => <span className="head" style={{ width: size, height: size }}><img src={`${A}heads/${id}.png`} alt="" /></span>;
const Coin = () => <img className="coin" src={`${A}coin.png`} alt="" />;

function Hearts({ points }: { points: number }) {
  const full = Math.floor(points / HEART_POINTS);
  return <span className="hearts">{Array.from({ length: 10 }, (_, i) => <img key={i} src={`${A}${i < full ? 'heart' : 'heart_empty'}.png`} alt="" />)}</span>;
}

const noop = () => {};
// what a fridge treat looks like on the little table (drinks get a cup, the rest a plate)
const snackEmoji = (k: string) => /coffee|latte|americano|espresso|cocoa/.test(k) ? '☕' : /milk/.test(k) ? '🥛' : /tea|matcha|boba/.test(k) ? '🧋' : /juice|soda|lemon/.test(k) ? '🧃' : /donut/.test(k) ? '🍩' : /cookie|biscuit/.test(k) ? '🥠' : /gummy|candy/.test(k) ? '🍬' : '🍰';
// what goes through your head on the loo (they float up in a thought cloud, one after another)
const THOUGHTS = [t('Hnnngh…', '嗯——……'), t('Come on…', '使劲……'), t('What did I eat yesterday…', '昨天到底吃了啥……'), t('Almost…', '快了快了……'),
  t('Should have brought my phone', '早知道带手机进来了'), t('Breathe in… push…', '吸气……用力……'), t('One more go!', '再来一次！')];

export default function App() {
  const [s, setS] = useState<Save>(load);
  const [now, setNow] = useState(Date.now());
  const [menu, setMenu] = useState<CoworkerId | null>(null);
  const [chat, setChat] = useState(false);
  const [settings, setSettings] = useState(false);
  const [pcOpen, setPcOpen] = useState(false);      // the computer, opened from the desk view
  const [fromDesk, setFromDesk] = useState(false);  // the current order was taken at the desk (so it goes back there after)
  const [backAt, setBackAt] = useState<Tile | undefined>(undefined);
  const [arrive, setArrive] = useState(0);   // the morning after: the office doors slide open and you're at the entrance   // back from the desk: the player stands beside it
  const [goDesk, setGoDesk] = useState(0);
  const [shop, setShop] = useState<null | 'shop' | 'blind'>(() => (typeof location !== 'undefined' && location.hash === '#blindbox' ? 'blind' : null));   // the shop (and its blind boxes)
  const [spot, setSpot] = useState<null | 'food' | 'fridge' | 'surprise' | 'game'>(null);   // the bakery menu, the fridge, or the welcome gift
  // the fridge gets a fresh roll each day: on some days there's a little treat in it
  useEffect(() => { if (s.fridge.day !== new Date().toDateString()) up({ fridge: fridgeToday(s.fridge) }); }, [s.phase]);
  const [vibes, setVibes] = useState(() => typeof location !== 'undefined' && location.hash === '#vibes');   // the work vibe gallery
  const [mail, setMail] = useState<{ note: Note; opened: boolean } | null>(null);   // a letter being read (opened from the computer's Mail app)
  const [week, setWeek] = useState<{ start: number; sample?: boolean } | null>(null);   // the weekly journal (which week, or a sample)
  const weekOpen = s.started <= Date.now() - WEEK_MS;   // "my week" unlocks after the first 7 days of play
  const weekLeft = Math.max(1, Math.ceil((s.started + WEEK_MS - Date.now()) / 864e5));
  const [tray, setTray] = useState(false);       // the result screen's peek tray
  // a save that ended up in the tray or the focus form without a picked order (an old save, a reload at the wrong moment) goes back to the office instead of crashing
  useEffect(() => { if ((s.phase === 'tray' || s.phase === 'focus') && !s.picked) setS((o) => ({ ...o, phase: o.order ? 'work' : 'free' })); }, [s.phase, s.picked]);
  // payday: from Friday on, an envelope with a little extra (10% of the week's coins) arrives once a week
  const payday = (force = false) => setS((o) => {
    const wk = weekKey(), day = new Date().getDay();
    if (!force && (o.payWeek === wk || !(day === 5 || day === 6 || day === 0) || o.notes.some((n) => n.kind === 'payday'))) return o;
    const earned = thisWeek(o.history).reduce((a, h) => a + h.coins, 0); if (!force && !earned) return o;
    return { ...o, payWeek: wk, notes: [...o.notes, { id: Date.now(), kind: 'payday', from: null, level: 0, coins: Math.max(10, Math.round(earned * 0.1 / 5) * 5), week: wk }] };
  });
  useEffect(() => { if (s.phase === 'free') payday(); }, [s.phase]);
  // from the second week on: at the start of each new week, a "your week" letter with last week's journal
  const recap = (force = false) => setS((o) => {
    const wk = weekKey(); if (!force && (o.started > Date.now() - WEEK_MS || o.recapWeek === wk)) return o;
    const last = weekStart(new Date(Date.now() - WEEK_MS)), had = o.history.some((h) => h.at >= last.getTime() && h.at < last.getTime() + WEEK_MS);
    if (!force && !had) return { ...o, recapWeek: wk };
    return { ...o, recapWeek: wk, notes: [...o.notes, { id: Date.now() + 2, kind: 'recap', from: null, level: 0, coins: 0, week: weekKey(last) }] };
  });
  useEffect(() => { if (s.phase === 'free' || s.phase === 'desk') recap(); }, [s.phase]);
  // the player's birthday: once a year, a card from everyone with a little gift
  const bdayCard = (force = false) => setS((o) => {
    const y = new Date().getFullYear(); if (!force && (!isBirthday(o.birthday) || o.bdayYear === y)) return o;
    return { ...o, bdayYear: y, notes: [...o.notes, { id: Date.now() + 3, kind: 'birthday', from: COMPANIES[o.company].host, level: 0, coins: 100, week: weekKey() }] };
  });
  useEffect(() => { if (s.lookDone && (s.phase === 'free' || s.phase === 'desk')) bdayCard(); }, [s.phase]);
  const [decoPreview, setDecoPreview] = useState<Holiday | null | undefined>(undefined);   // test: show a holiday's decorations now
  const deco = decoPreview === undefined ? holidayOn() : decoPreview;
  const bdays = birthdayToday(COMPANIES[s.company].people);
  const crew = inToday(s);
  // playtest analytics: started with the player's choice; the name and real-life notes are kept out of recordings
  useEffect(() => { privateWords([s.name, ...s.history.map((h) => h.focus), ...s.checkins.map((c) => c.note), ...(s.homeLog ?? []).map((h) => h.what)]); }, [s.name, s.history.length, s.checkins.length, s.homeLog?.length]);
  useEffect(() => { startAnalytics(s.analytics, { company: s.company, day: dayNo(s) }); if (s.analytics) track('app_open', { phase: s.phase, day: dayNo(s), onboarding: s.guide >= 0 || !s.lookDone }); }, [s.analytics]);
  useEffect(() => { if (s.guide >= 0) track('guide_step', { i: s.guide, step: STEPS[s.guide]?.id ?? '' }); else if (s.lookDone) track('guide_end', {}); }, [s.guide]);
  useEffect(() => { track('phase', { phase: s.phase }); }, [s.phase]);
  useEffect(() => { setNotifyOn(s.notify); }, [s.notify]);
  const [importOpen, setImportOpen] = useState(false);
  const [fbOpen, setFbOpen] = useState(false); const [saveCopied, setSaveCopied] = useState<'' | 'ok' | 'fail'>('');   // weekends: 0–2 coworkers doing overtime
  // welcome back: after 6 hours or more away, a little card of what happened meanwhile (only good news, never a penalty)
  const [away] = useState(() => (s.lookDone && s.guide < 0 && ['free', 'desk'].includes(s.phase) && Date.now() - s.lastSeen > 6 * 36e5 ? s.lastSeen : 0));
  const [welcomeBack, setWelcomeBack] = useState(!!away);
  useEffect(() => { const seen = () => setS((o) => ({ ...o, lastSeen: Date.now() })); seen(); const id = setInterval(seen, 60000); return () => clearInterval(id); }, []);
  const thanks = (who: CoworkerId, before: number, after: number): Note[] => Math.floor(after / HEART_POINTS) > Math.floor(before / HEART_POINTS)
    ? [{ id: Date.now(), kind: 'thanks', from: who, level: Math.floor(after / HEART_POINTS), coins: 0, week: weekKey() }] : [];
  const [tourReady, setTourReady] = useState(-1);   // the tour stop both have walked to; the dialog shows only then
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [side, setSide] = useState<'left' | 'right'>('left');
  const up = useCallback((p: Partial<Save>) => setS((o) => ({ ...o, ...p })), []);
  // the job: a clock-in check every minute (Stitchlight), and the weekly review on the first visit of a new week
  const working = s.phase === 'free' || s.phase === 'desk';
  useEffect(() => { if (!working) return; const tick = () => setS((o) => { const p = checkLate(o); return p ? { ...o, ...p } : o; }); tick(); const id = setInterval(tick, 60000); return () => clearInterval(id); }, [working]);
  useEffect(() => { if (working) setS((o) => { const p = weekReview(o, weekStart, weekKey()); return p ? { ...o, ...p } : o; }); }, [working]);
  const rules = rulesOf(s), needClock = working && rules.clockIn !== null && ruled(s) && s.clock[new Date().toDateString()] === undefined;
  const [clockToast, setClockToast] = useState<string | null>(null);
  const [meet, setMeet] = useState<ChatMsg | null>(null);
  const [meetWalk, setMeetWalk] = useState<ChatMsg | null>(null);   // walking over to the boss's office
  const [goBoss, setGoBoss] = useState<{ n: number; id: CoworkerId; via?: string } | null>(null);
  // orientation ends once the first-day guide is over (the 1-minute practice order included). Real time, no skipping:
  // during office hours the rest of today is free work at the office; after hours you clock out and ride home.
  // Either way today is day1 (orientation day): the work rules (clock-in, daily focus) start tomorrow.
  useEffect(() => {
    if (s.guide !== -1 || s.day1 || !s.lookDone || (s.phase !== 'desk' && s.phase !== 'free')) return;
    if (officeOpen() || TEST_ANYTIME) { up({ day1: new Date().toDateString() }); return; }
    const id = setTimeout(() => { setPcOpen(false); setMenu(null); setShop(null); setGoHomeFresh(true); setEvening(true); up({ phase: 'home' }); }, 700);
    return () => clearTimeout(id);
  }, [s.guide, s.day1, s.phase]);
  const [loadPhase] = useState(s.phase);   // reloading while at home starts again at the morning alarm
  const [goHomeFresh, setGoHomeFresh] = useState(false);
  // ---- real time: the office is open 8:00 to 17:00. Outside those hours you're at home (the flat), and at 17:00 you go home
  const [evening, setEvening] = useState(false);
  const [actOpen, setActOpen] = useState<HomeAct | null>(null);
  const [calOpen, setCalOpen] = useState(false);
  const [gameRules, setGameRules] = useState(false);   // the mini-game opened from its first invite: straight to the rules
  const [seated, setSeated] = useState(false);   // sitting at the home desk (its close-up)
  const [homePc, setHomePc] = useState(false);   // the laptop on it
  useEffect(() => { if (s.phase !== 'house') { setSeated(false); setHomePc(false); } }, [s.phase]);   // the workout calendar on the bedroom wall
  const [homeToast, setHomeToast] = useState<string | null>(null);
  const homeSay = (m: string) => { setHomeToast(m); setTimeout(() => setHomeToast((x) => (x === m ? null : x)), 3600); };
  const settled = s.lookDone && s.guide < 0 && !!s.day1;
  useEffect(() => {   // opening the game: where should you be right now?
    if (!settled) return;
    if (s.phase === 'home') up({ phase: 'house' });                                   // the ride home was interrupted
    else if (!officeOpen() && ['free', 'desk', 'tray', 'focus'].includes(s.phase)) up({ phase: 'house', picked: null });
    else if (officeOpen() && s.phase === 'house' && !s.homeTask && !s.sleep) { setBackAt(undefined); setArrive(Date.now()); up({ phase: 'free' }); }
  }, []);
  const quiet = !meet && !meetWalk && !spot && !shop && !pcOpen;
  const testVisit = useRef(false);   // went to the office out of hours for testing: don't send you home at the next check
  useEffect(() => {   // during the day: at 17:00 sharp you clock out and ride home
    if (!settled || (s.phase !== 'free' && s.phase !== 'desk') || !quiet) return;
    const check = () => { if (!officeOpen() && !testVisit.current) { setMenu(null); setGoHomeFresh(false); setEvening(true); up({ phase: 'home' }); } };
    const id = setInterval(check, 15000); return () => clearInterval(id);   // only while you're playing: opening the game after hours goes straight home
  }, [settled, s.phase, quiet]);
  const [openNote, setOpenNote] = useState(false);
  useEffect(() => {   // at home when 8:00 comes round
    if (s.phase !== 'house') return; const id = setInterval(() => { if (officeOpen() && !openNote) { setOpenNote(true); homeSay(t('8:00: the office is open. Head out the front door when you\'re ready.', '8:00 了，公司开门啦。准备好就从大门出发。')); } }, 15000); return () => clearInterval(id);
  }, [s.phase, openNote]);
  // ---- at home: what each spot offers, and doing it
  const [fridgeOpen, setFridgeOpen] = useState(false);
  const [petOpen, setPetOpen] = useState<boolean | Need>(false); const [petHeart, setPetHeart] = useState(0);   // the pet's card at home; hearts over it
  const [showerUntil, setShowerUntil] = useState(0), [towel, setTowel] = useState(false);
  const [toiletUntil, setToiletUntil] = useState(0);   // on the loo: sitting there, pushing, a cloud of thoughts overhead
  useEffect(() => { if (!toiletUntil) return; const id = setTimeout(() => { setToiletUntil(0); play('heart_pop', 0.4); homeSay(t('Ahh, much better.', '呼——舒服多了。')); }, Math.max(0, toiletUntil - Date.now())); return () => clearTimeout(id); }, [toiletUntil]);
  const [eating, setEating] = useState<{ food: string; until: number } | null>(null);
  useEffect(() => { if (!showerUntil) return; const id = setTimeout(() => { setShowerUntil(0); setTowel(true); play('heart_pop', 0.4); homeSay(t('Squeaky clean.', '洗得香喷喷的。')); }, Math.max(0, showerUntil - Date.now())); return () => clearTimeout(id); }, [showerUntil]);
  useEffect(() => { if (!eating) return; const id = setTimeout(() => { setEating(null); play('heart_pop', 0.4); homeSay(t('That hit the spot.', '吃饱了，好满足。')); }, Math.max(0, eating.until - Date.now())); return () => clearTimeout(id); }, [eating]);
  const busy = () => (s.homeTask ? t('One thing at a time.', '一次做一件事就好。') : showerUntil ? t('Still in the shower.', '还在洗澡呢。') : toiletUntil ? t('Busy in here…', '正忙着呢……') : eating ? t('Still eating.', '还在吃呢。') : null);
  const actMenu = (id: string): { id: string; label: string }[] | string => {
    if (s.homeTask) return `${ACTS[s.homeTask.key as 'cook'].doing}…`;
    if (eating && (id === 'chairL' || id === 'chairR')) return t('Eating…', '正在吃…');
    if (showerUntil && id === 'shower') return t('Showering…', '正在洗澡…');
    if (toiletUntil && id === 'toilet') return t('Busy…', '正在蹲坑…');
    switch (id) {
      case 'desk': return [{ id: 'sit', label: t('Sit down', '坐下') }];
      case 'sofaL': case 'sofaM': case 'sofaR': return [{ id: 'read', label: ACTS.read.title }];
      case 'beanbag': return t('A nice spot to do nothing for a bit.', '坐着发会儿呆，挺舒服的。');
      case 'bed': return nightNow() ? [{ id: 'sleep', label: t('Sleep now', '现在睡觉') }] : [{ id: 'nap', label: t('Lie down for a bit', '躺一会儿') }];
      case 'toilet': return [{ id: 'toilet', label: t('Use the toilet', '上个厕所') }];
      case 'mat': return [{ id: 'workout', label: ACTS.workout.title }];
      case 'calendar': return [{ id: 'cal', label: t('Look at the calendar', '看看日历') }];
      case 'kitchen': return [{ id: 'cook', label: ACTS.cook.title }];
      case 'fridge': return [{ id: 'open', label: t('Open the fridge', '打开冰箱') }];
      case 'chairL': case 'chairR': {
        const m: { id: string; label: string }[] = [];
        if (s.meal) m.push({ id: 'meal', label: ZH ? `吃${s.meal.what}` : `Eat: ${s.meal.what}` });
        if (s.snack) { const dr = '☕🥛🧋🧃'.includes(snackEmoji(s.snack)); m.push({ id: 'snack', label: ZH ? `${dr ? '喝' : '吃'}${treat(s.snack)?.name ?? ''}` : `${dr ? 'Drink' : 'Eat'} the ${treat(s.snack)?.name ?? 'snack'}` }); }
        return m.length ? m : t('Cook something, or get a snack from the fridge, then sit here to eat.', '先去做个菜，或者从冰箱拿点吃的，再来这里坐下吃。');
      }
      case 'shower': return towel ? t('Fresh out of the shower.', '刚洗完，好舒服。') : [{ id: 'shower', label: t('Take a shower', '洗个澡') }];
      case 'door': return [{ id: 'out', label: t('Head out', '出门') }];
      case 'lamp0': case 'lamp1': case 'lamp2': case 'lamp3': { const on = s.lamps[+id.slice(4)]; return [{ id: on ? 'lampOff' : 'lampOn', label: on ? t('Switch off', '关灯') : t('Switch on', '开灯') }]; }
    }
    return [];
  };
  const onAct = (k: HomeAct, id?: string, action?: string) => {
    play('ui_tap', 0.5); const a = action ?? k;
    if (a === 'out' || k === 'door') {
      if (s.homeTask) { homeSay(t('Finish what you\'re doing first.', '先把手上的事做完吧。')); return; }
      testVisit.current = !officeOpen() && TEST_ANYTIME;
      if (!officeOpen() && !TEST_ANYTIME) { homeSay(new Date().getHours() < 8 ? t('Too early: the office opens at 8:00.', '太早啦，公司 8:00 才开门。') : t('The office is closed until 8:00 tomorrow. Rest up!', '公司已经下班了，明早 8:00 开门。好好休息！')); return; }
      setTowel(false); setBackAt(undefined); setArrive(Date.now()); up({ phase: 'free' }); return;
    }
    if ((a === 'lampOn' || a === 'lampOff') && id) { const l = [...s.lamps]; l[+id.slice(4)] = a === 'lampOn'; up({ lamps: l }); return; }
    const b = busy(); if (b) { homeSay(b); return; }
    if (isAct(a)) { setActOpen(a); return; }
    if (a === 'open') { setFridgeOpen(true); return; }
    if (a === 'cal') { setCalOpen(true); return; }
    if (a === 'sit') { setSeated(true); return; }
    if (a === 'pc') { setShop(piggyToday(s.blind).ready > 0 ? 'blind' : 'shop'); return; }
    if (a === 'meal' && s.meal) { setEating({ food: '🍲', until: Date.now() + 15000 }); up({ meal: null }); return; }
    if (a === 'snack' && s.snack) { const k2 = s.snack, tt = treatsToday(s.treats); setEating({ food: snackEmoji(k2), until: Date.now() + 12000 }); up({ snack: null, treats: { ...tt, have: tt.have.filter((x, i) => x !== k2 || tt.have.indexOf(k2) !== i) } }); return; }
    if (a === 'shower') { setTowel(false); setShowerUntil(Date.now() + 10000); return; }
    if (a === 'toilet') { setToiletUntil(Date.now() + 14000); return; }
    if (a === 'sleep' || a === 'nap') { up({ sleep: { since: Date.now(), nap: a === 'nap' } }); return; }
  };
  const wake = (rested: boolean) => { play('ui_tap', 0.5); const full = rested && !!s.sleep && !s.sleep.nap && Date.now() - s.sleep.since >= RESTED_H * 3600000; up({ sleep: null, ...(full ? { rested: new Date().toDateString() } : {}) }); homeSay(rested ? t('Morning! The office opens at 8:00.', '早上好！公司 8:00 开门。') : t("Can't sleep? Have a wander round the flat.", '睡不着的话，就在家里走走吧。')); };
  const finishHome = (finished: boolean) => {
    const task = s.homeTask!; const worked = finished ? task.mins : Math.min(task.mins, Math.floor(((Math.min(Date.now(), task.endsAt) - task.startedAt) / (task.endsAt - task.startedAt)) * task.mins));
    const xp = finished ? homeXp(task.mins, s.xp) : Math.floor((homeXp(task.mins, s.xp) * worked) / task.mins);
    const g0 = gradeOf(s.xp), g1 = gradeOf(s.xp + xp);
    play(finished ? 'order_finished' : 'stopping_here', 0.5); if (g1 > g0) setTimeout(() => play('heart_level', 0.6), 900);
    const blind = finished ? addMinutes(s.blind, task.mins) : s.blind, packs = blind.ready - piggyToday(s.blind).ready;
    if (packs > 0) setTimeout(() => play('box_earned', 0.5), 700);
    up({ ...(finished && task.key === 'cook' ? { meal: { what: task.what, at: Date.now() } } : {}), homeTask: null, xp: s.xp + xp, blind, homeLog: [...s.homeLog, { at: Date.now(), key: task.key, what: task.what, mins: task.mins, worked, xp, finished }].slice(-200) });
    const got = g1 > g0 ? (ZH ? `+${xp} 经验 · 升职啦！实习生${GRADE_NAME(g1)}` : `+${xp} XP · Promoted to Intern ${GRADE_NAME(g1)}!`) : ZH ? `+${xp} 经验` : `+${xp} XP`;
    homeSay(packs > 0 ? (ZH ? `${got} · 存钱罐满了，得到一个盲包！在书桌的电脑上拆` : `${got} · The piggy bank is full: a blind pack! Open it on the desk computer`) : finished ? (ZH ? `${got} · 存钱罐 +${task.mins} 分钟` : `${got} · Piggy bank +${task.mins} min`) : got);
  };
  // a new message from the boss pops up as a small toast in the office or at the desk
  const lastBoss = [...s.chat].reverse().find((m) => m.from !== 'me');
  const [toastFor, setToastFor] = useState(0);
  useEffect(() => { if (lastBoss && lastBoss.id > s.chatSeen) { setToastFor(lastBoss.id); const id = setTimeout(() => setToastFor(0), 9000); return () => clearTimeout(id); } }, [lastBoss?.id]);
  const co = COMPANIES[s.company], host = COWORKERS[co.host], myLabels = s.labelsBy[s.company] ?? null;
  const onLabels = useCallback((rows: string[], d: string[]) => { setCopied(false); setS((o) => ({ ...o, labelsBy: { ...o.labelsBy, [o.company]: rows.join() === d.join() ? undefined : rows } })); }, []);
  const setLabels = (rows: string[] | undefined) => setS((o) => ({ ...o, labelsBy: { ...o.labelsBy, [o.company]: rows } }));
  useEffect(() => { store(s); setSound(s.sound, s.chimeOnly); }, [s]);
  // testing the desk: own one of every thing that can go on a desk (the first-day gifts and every blind-pack and shop
  // thing), then either keep them all in the backpack or scatter a random one into every spot, and open the desk view
  const deskTest = (how: 'pack' | 'fill') => {
    loadItems().then((d: { items: { id: string }[] }) => {
      const ids = d.items.map((i) => i.id).filter(deskable);
      setS((o) => {
        const pack = { ...o.pack }; for (const id of [...ids, ...WEARABLE]) pack[id] = Math.max(1, pack[id] ?? 0);
        const desk = [...new Set([...o.desk, ...STARTER.map((i) => i.id), ...ids.map(bbId)])];
        const place: Record<string, string | null> = {}; for (const id of desk) place[id] = null;
        if (how === 'fill') {
          const left = [...desk].sort(() => Math.random() - 0.5);
          for (const sl of SLOTS) { const k = left.findIndex((id) => deskItem(id).fits.includes(sl.kind)); if (k >= 0) { place[left[k]] = sl.id; left.splice(k, 1); } }
        }
        return { ...o, pack, desk, place, phase: 'desk' };
      });
    }).catch(() => {});
  };
  // background music: the home loop at home (and on the way home), the office loop everywhere else, none on the first screen
  useEffect(() => { setMusic(s.phase === 'offer' ? null : s.phase === 'house' || s.phase === 'home' ? 'home' : 'office', s.music, s.musicVol); }, [s.phase, s.music, s.musicVol]);
  // the player's own look, built from character parts in the browser
  const [parts, setParts] = useState<Parts | null>(null);
  useEffect(() => { loadParts().then(setParts).catch(() => setParts(null)); }, []);
  const sheet = useMemo(() => (parts ? compose(parts, s.look) : null), [parts, s.look]);
  const showerSheet = useMemo(() => (parts ? bathSheet(parts, s.look, 'shower') : null), [parts, s.look]);
  const towelSheet = useMemo(() => (parts ? bathSheet(parts, s.look, 'towel') : null), [parts, s.look]);
  // tour stops are zones drawn on the Tiled maps
  const [zones, setZones] = useState<Record<string, Record<string, [number, number, number, number]>> | null>(null);
  useEffect(() => { fetch(`${A}ob/zones.json`).then((r) => r.json()).then(setZones).catch(() => {}); }, []);
  const stopZone = s.phase === 'tour' && zones ? zones[s.company][TOUR[s.company][s.tourStop][0]] : null;
  const onboarding = s.phase === 'offer' || s.phase === 'tour' || s.phase === 'booth' || s.phase === 'badge' || s.phase === 'vibe' || s.phase === 'quiz' || s.phase === 'gifts';

  // fit the 1280x720 stage to the window
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const fit = () => { const k = Math.min(window.innerWidth / 1280, window.innerHeight / 720); if (stage.current) stage.current.style.transform = `translate(-50%,-50%) scale(${k})`; };
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit);
  }, []);

  // the timer runs on timestamps: it keeps counting through reloads and background tabs
  useEffect(() => {
    if (s.phase !== 'work') { document.title = t('Corner Office', '角落办公室'); return; }
    const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id);
  }, [s.phase]);
  const left = s.order ? s.order.endsAt - now : 0;
  useEffect(() => {
    if (s.phase !== 'work' || !s.order) return;
    const speed = s.fast ? 60 : 1;
    document.title = `${mmss(left * speed)} · ${t('Corner Office', '角落办公室')}`;
    if (left <= 0) { play('times_up', 0.5); timesUp(s.order.jobTitle); up({ phase: 'timesup' }); }
  }, [left, s.phase, s.order, s.fast, up]);

  const tap = () => play('ui_tap', 0.4);
  const openTray = () => { tap(); setMenu(null); setFromDesk(false); up({ phase: 'tray', picked: s.picked ?? { mins: s.tray[1].mins, who: s.tray[1].who, job: s.tray[1].job } }); };

  const start = (focus: string, type: TaskType, steps: string[]) => {
    const p = s.picked!; const job = p.who ? COWORKERS[p.who].jobs[p.job] : null;
    const startedAt = Date.now(), ms = (p.mins * 60000) / (s.fast ? 60 : 1);
    const order: Order = { mins: p.mins, who: p.who, jobTitle: job?.title ?? t('Custom time', '自定时间'), doing: job ? (ZH ? `帮${COWORKERS[p.who!].name}${job.doing.replace(/^正在/, '')}……` : `${job.doing} for ${COWORKERS[p.who!].name}...`) : t('Working...', '工作中……'),
      focus: focus.trim() || t('Focus time', '专注时间'), type, steps: steps.filter((t) => t.trim()).map((text) => ({ text, done: false })), startedAt, endsAt: startedAt + ms, practice: p.practice };
    track('order_start', { mins: p.mins, practice: !!p.practice, coworker: p.who, type, steps: order.steps.length, wroteFocus: !!focus.trim(), day: dayNo(s) });
    play('order_start'); setNow(startedAt); up({ order, phase: 'work', firstOrder: false });
  };

  // Finished: coins, XP and 1 point (1/10 heart). Stopping: coins and XP for the time worked, no heart.
  const end = (finished: boolean) => {
    const o = s.order!; const total = o.endsAt - o.startedAt;
    track('order_end', { finished, mins: o.mins, worked: Math.round((Math.min(Date.now(), o.endsAt) - o.startedAt) / 60000), practice: !!o.practice, day: dayNo(s) });
    const worked = Math.min(o.mins, Math.floor((Math.min(Date.now(), o.endsAt) - o.startedAt) / total * o.mins));
    const reward = o.practice ? (finished ? PRACTICE_PAY : 0) : finished ? pay(o.mins) : worked >= o.mins ? pay(o.mins) : Math.floor(pay(o.mins) * (worked / o.mins) / 5) * 5;
    const bday = !!o.who && finished && isBirthday(BIRTHDAY[o.who]);   // an order on their birthday counts double for friendship
    const before = o.who ? s.hearts[o.who] : 0, after = finished && o.who ? before + (bday ? 2 : 1) : before;
    // today's treats: iced coffee +50% coins on the first finished order, strawberry milk +10% XP, matcha +10 piggy minutes
    // the raise from promotions (and Intern III's extra XP) comes before the treats
    const tt = treatsToday(s.treats), bonus: string[] = []; let coins = o.practice ? reward : coinsAt(reward, s.xp), xp = o.practice ? reward : xpAt(reward, s.xp), extraMins = 0;
    if (bday) bonus.push(ZH ? `${COWORKERS[o.who!].name}今天生日：友情 +1` : `${COWORKERS[o.who!].name}'s birthday: +1 friendship`);
    const base = coins; const used = [...tt.used];
    if (finished && tt.have.includes('iced_coffee') && !used.includes('iced_coffee')) { coins = Math.round(base * 1.5); used.push('iced_coffee'); bonus.push(ZH ? `冰咖啡：+${coins - base} 金币` : `Iced coffee: +${coins - base} coins`); }
    if (finished && tt.have.includes('strawberry_milk')) { const x0 = xp; xp = Math.round(x0 * 1.1); bonus.push(ZH ? `草莓牛奶：+${xp - x0} 经验` : `Strawberry milk: +${xp - x0} XP`); }
    if (finished && !o.practice && s.rested === new Date().toDateString() && xp) { const x0 = xp; xp = Math.round(x0 * 1.2); bonus.push(ZH ? `精神饱满：+${xp - x0} 经验` : `Well rested: +${xp - x0} XP`); }
    if (finished && tt.have.includes('matcha_latte')) { extraMins = 10; bonus.push(t('Matcha latte: +10 piggy bank minutes', '抹茶拿铁：存钱罐 +10 分钟')); }
    // working at the weekend is optional: it pays 1.5x, and never counts for or against attendance
    const wd = new Date().getDay();
    if ((wd === 0 || wd === 6) && !o.practice && (coins || xp)) { const c0 = coins, x0 = xp; coins = Math.round(coins * 1.5); xp = Math.round(xp * 1.5); bonus.push(ZH ? `周末加班 ×1.5：+${coins - c0} 金币，+${xp - x0} 经验` : `Weekend work ×1.5: +${coins - c0} coins, +${xp - x0} XP`); }
    const g0 = gradeOf(s.xp), g1 = gradeOf(s.xp + xp);
    if (g1 > g0) setTimeout(() => play('heart_level', 0.6), 1200);
    const result: Result = { finished, coins, xp, promoted: g1 > g0 ? g1 : undefined, who: o.who, heartBefore: before, heartAfter: after, minutes: worked, bonus, practice: !!o.practice };
    play(finished ? 'order_finished' : 'stopping_here'); if (finished && reward) setTimeout(() => play('coins_many', 0.5), 350);
    if (after > before) setTimeout(() => play(Math.floor(after / HEART_POINTS) > Math.floor(before / HEART_POINTS) ? 'heart_level' : 'heart_pop', 0.5), 800);
    const past = { at: Date.now(), mins: o.mins, worked, who: o.who, job: o.jobTitle, focus: o.focus, type: o.type, finished, coins, xp, steps: o.steps.length, stepsDone: o.steps.filter((x) => x.done).length };
    // the practice order ends with a welcome letter from the host, so the guide can show the mail
    const welcome: Note[] = o.practice ? [{ id: Date.now() + 1, kind: 'welcome', from: co.host, level: 0, coins: 0, week: weekKey() }] : [];
    setTray(false); up({ phase: 'result', result, order: null, notes: [...(o.who ? [...s.notes, ...thanks(o.who, before, after)] : s.notes), ...welcome], blind: finished ? addMinutes(s.blind, o.mins + extraMins) : s.blind, treats: { ...tt, used }, history: [...s.history, past].slice(-200), coins: s.coins + coins, xp: s.xp + xp, tray: newTray(s.company), picked: null,
      hearts: o.who ? { ...s.hearts, [o.who]: after } : s.hearts, ordersDone: finished && o.who ? { ...s.ordersDone, [o.who]: s.ordersDone[o.who] + 1 } : s.ordersDone,
      ...(finished && s.plantLast !== new Date().toDateString() ? { plantDays: s.plantDays + 1, plantLast: new Date().toDateString() } : {}) });
  };

  const [menuX, setMenuX] = useState(0);

  // ---- the first-day guide (Guide.tsx): what has happened since the current step began, and moving on
  const [gev, setGev] = useState<Set<string>>(() => new Set());
  const [tip, setTip] = useState<{ id: string; i: number } | null>(null);   // a one-time tip running right now
  // tips wait for things the App doesn't see change (a shop's list loading in): look again now and then
  const [, look] = useState(0);
  useEffect(() => { if (s.guide >= 0 || tip || onboarding) return; const id = setInterval(() => look((x) => x + 1), 700); return () => clearInterval(id); }, [s.guide, tip, onboarding]);
  useEffect(() => { setGev(new Set()); }, [s.guide, tip?.id, tip?.i]);
  useEffect(() => { const on = (e: Event) => setGev((o) => new Set(o).add((e as CustomEvent).detail)); window.addEventListener('guide', on); return () => window.removeEventListener('guide', on); }, []);
  const gctx: GCtx = { s, co, name: s.name || t('Juniper', '小柏'), ev: gev, menu, chat, spot, shop, week: !!week, pcOpen, mail: !!mail, peek: tray };
  useEffect(() => {
    if (s.guide < 0 || onboarding) return;
    const st = STEPS[s.guide]; if (!st) { up({ guide: -1 }); return; }
    if (st.done?.(gctx)) up({ guide: s.guide + 1 >= STEPS.length ? -1 : s.guide + 1 });
  });
  // one-time tips, once the guide is over: start one when its moment comes, move it on, and drop it if the moment passes
  const endTip = (seen: boolean) => { if (tip && seen) up({ tipsSeen: [...s.tipsSeen, tip.id] }); setTip(null); };
  useEffect(() => {
    if (s.guide >= 0 || onboarding || editing) { if (tip) setTip(null); return; }
    if (!tip) { const tp = TIPS.find((x) => !s.tipsSeen.includes(x.id) && x.when(gctx)); if (tp) setTip({ id: tp.id, i: 0 }); return; }
    const tp = TIPS.find((x) => x.id === tip.id)!;
    if (tp.steps[tip.i].done?.(gctx)) { if (tip.i + 1 >= tp.steps.length) endTip(true); else setTip({ id: tip.id, i: tip.i + 1 }); return; }
    if (!tp.keep(gctx) && !tp.steps[tip.i].ok) endTip(false);
  });
  // the coworker menu closes once the guide moves on from it
  useEffect(() => { if (STEPS[s.guide]?.id === 'stack') { setMenu(null); setChat(false); } }, [s.guide]);
  // the fridge step needs something in the fridge
  useEffect(() => { if (STEPS[s.guide]?.id === 'fridge' && (!s.fridge.item || s.fridge.day !== new Date().toDateString())) up({ fridge: { day: new Date().toDateString(), item: FRIDGE[0].key, fortune: Math.floor(Math.random() * FORTUNES.length) } }); }, [s.guide]);
  const onCoworker = useCallback((id: CoworkerId | null, x?: number) => { setMenu(id); setChat(false); if (id) { setMenuX(x ?? 0); play('ui_tap', 0.4); } }, []);
  const name = s.name || t('Juniper', '小柏');
  const inOffice = s.phase === 'free' || s.phase === 'tray' || (s.phase === 'focus' && !fromDesk) || s.phase === 'tour';

  return (
    <div className={`stage co-${s.company}${s.textSize ? ' ts-1' : ''}`} ref={stage}>
      {inOffice && s.phase === 'free' && bdays.length > 0 && <div className="bday-ribbon">🎂 {ZH ? `今天是${bdays.map((id) => COWORKERS[id].name).join('和')}的生日！` : `Today is ${bdays.map((id) => COWORKERS[id].name).join(' and ')}'s birthday!`}<small>{t(' An order for them counts double for friendship.', ' 今天帮TA接单，友情加倍。')}</small></div>}
      {inOffice && <Office key={`${s.company}|${crew.join(',')}`} co={crew.length === co.people.length ? co : { ...co, people: crew }} onCoworker={onCoworker} frozen={s.phase !== 'free' || !!spot || !!shop} menu={menu} startAt={backAt} goDesk={goDesk} goBoss={goBoss} onBoss={() => { if (meetWalk) { play('ui_tap', 0.5); setMeet(meetWalk); setMeetWalk(null); } }} extras={{ fridge: !!s.fridge.item && s.fridge.day === new Date().toDateString(), surprise: s.surprise === 'waiting', game: gameUnlocked(s), deco }} onSpot={(k) => { play('ui_tap', 0.5); setMenu(null); setSpot(k); }} onPc={() => { play('ui_tap', 0.5); setMenu(null); up({ phase: 'desk' }); }} editing={editing} labels={myLabels} onLabels={onLabels} playerSheet={sheet} tour={stopZone ? { zone: stopZone, stop: s.tourStop } : null} onTourArrive={setTourReady} clockScale={s.fast ? 60 : 1} />}
      {s.phase === 'house' && <Office key="home" co={HOME} onCoworker={noop} startAt={s.sleep ? HOME.acts!.find((a) => a.id === 'bed')!.stand : undefined} frozen={seated || !!actOpen || !!s.homeTask || fridgeOpen || !!s.sleep || !!showerUntil || !!toiletUntil || !!eating} menu={null}
        extras={{ fridge: false, surprise: false, workoutDays: workoutDaysIn(s, new Date().getFullYear(), new Date().getMonth()), monthDays: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate(), firstDow: (new Date(new Date().getFullYear(), new Date().getMonth(), 1).getDay() + 6) % 7, doing: s.homeTask && isAct(s.homeTask.key) && s.homeTask.key !== 'workout' ? ACTS[s.homeTask.key].emoji : eating ? '😋' : null, think: toiletUntil ? THOUGHTS : null,
          pose: showerUntil ? SHOWER_POSE : toiletUntil ? TOILET_POSE : s.homeTask?.key === 'workout' ? WORKOUT_POSE : s.sleep ? HOME.acts!.find((a) => a.id === 'bed')!.seat! : null, towel, steam: !!showerUntil, dark: !!s.sleep && !s.sleep.nap, food: eating?.food ?? null, pet: s.pet, petWear: s.petWear, petFollow: tierOf(s.petLove) >= 3, petBedside: tierOf(s.petLove) >= 4, petHeart, petCorner: cornerOf(s.pet, s.petCare), lamps: s.lamps, clothes: sheet }}
        onAct={onAct} actLabel={actButton} actMenu={actMenu} onTowelOff={() => setTowel(false)} onPet={(bub) => { play(bub ? 'ui_tap' : 'heart_pop', 0.4); setPetOpen(bub ? wanted(s.petCare)[0] ?? true : true); }} onPc={noop} editing={false} labels={null} onLabels={noop} playerSheet={showerUntil ? showerSheet : towel ? towelSheet : sheet} tour={null} onTourArrive={noop} clockScale={1} />}
      {s.phase === 'house' && seated && <div className="home-desk"><DeskView s={s} sheet={sheet} up={up} where="home" mode={s.homeTask ? 'still' : 'desk'} typing={!!s.homeTask} openPc={() => setHomePc(true)} leave={() => setSeated(false)} /></div>}
      {s.phase === 'house' && seated && homePc && <Computer s={s} name={name} close={() => setHomePc(false)} take={noop} openShop={(t) => setShop(t)} upChat={up}
        openMail={(note, opened) => { if (note.kind === 'recap') { if (!opened) up({ notes: s.notes.filter((x) => x.id !== note.id), mailbox: [note, ...s.mailbox].slice(0, 40) }); setWeek({ start: new Date(note.week).getTime() }); } else setMail({ note, opened }); }}
        openMeet={() => homeSay(t('That one is at the office. Go when it opens.', '这个要到公司才能去，等公司开门吧。'))}
        home={{ study: () => { setHomePc(false); setActOpen('study'); }, read: () => { setHomePc(false); setActOpen('read'); }, cal: () => setCalOpen(true), studyName: ACTS.study.title, readName: ACTS.read.title }} />}
      {s.phase === 'house' && petOpen && <div className="home-shade" onClick={() => setPetOpen(false)}><PetCard s={s} up={up} place="home" tap={() => play('ui_tap', 0.4)} start={typeof petOpen === 'string' ? petOpen : null} close={() => setPetOpen(false)} heart={() => { play('heart_pop', 0.4); setPetHeart((n) => n + 1); }} /></div>}
      {s.phase === 'house' && fridgeOpen && <div className="home-shade" onClick={() => setFridgeOpen(false)}><FridgeCard s={s} close={() => setFridgeOpen(false)} take={(k) => { play('heart_pop', 0.4); up({ snack: k }); setFridgeOpen(false); homeSay(ZH ? `拿了${treat(k)?.name}，去小圆桌坐下慢慢享用吧。` : `Got the ${treat(k)?.name}. Sit at the table to eat it.`); }} /></div>}
      {s.phase === 'house' && s.sleep && <SleepCard s={s} wake={wake} />}
      {s.phase === 'house' && actOpen && isAct(actOpen) && <div className="home-shade" onClick={() => setActOpen(null)}><ActSheet k={actOpen} s={s} close={() => setActOpen(null)} start={(task) => { play('order_start', 0.5); setActOpen(null); up({ homeTask: task }); }} /></div>}
      {s.phase === 'house' && calOpen && <CalendarCard s={s} close={() => setCalOpen(false)} />}
      {s.phase === 'house' && s.homeTask && <HomeTimer key={s.homeTask.startedAt} s={s} finish={finishHome} />}
      {s.phase === 'house' && homeToast && <div className="clock-toast">{homeToast}</div>}
      {(s.phase === 'work' || s.phase === 'timesup' || s.phase === 'result') && <WorkScene sheet={sheet} pet={petSprite(s.pet, s.petWear)} place={s.place} care={cornerOf(s.pet, s.petCare)} />}
      {arrive > 0 && inOffice && <Arrive key={arrive} name={co.name} done={() => setArrive(0)} />}
      {s.phase === 'desk' && <DeskView s={s} sheet={sheet} up={up} mode="desk" openPc={() => setPcOpen(true)} leave={() => { setPcOpen(false); setBackAt([...co.pc.stand] as Tile); up({ phase: 'free' }); }} />}
      {s.phase === 'focus' && fromDesk && <DeskView s={s} sheet={sheet} up={up} mode="still" />}

      {!onboarding && !editing && (
        <div className="hud">
          <div className="hud-l"><div className="card hud-left">{s.phase === 'house' ? <><div className="pix title">{t('Home', '家')} · {fmtHM()}</div><div className="sub">{homeStatus()}</div></> : <><div className="pix title">{co.name}</div><div className="sub">{co.role}{ZH ? ' ' : ' '}{GRADE_NAME(gradeOf(s.xp))}</div></>}
            {(() => { const g = gradeOf(s.xp), lo = GRADES[g], hi = GRADES[g + 1]; return hi ? <><div className="xp"><span style={{ width: `${((s.xp - lo) / (hi - lo)) * 100}%` }} /></div><div className="sub">{s.xp} / {hi} {ZH ? `经验升到实习生${GRADE_NAME(g + 1)}` : `XP to Intern ${GRADE_NAME(g + 1)}`}{g > 0 ? (ZH ? ` · 加薪 +${g * RAISE * 100}%` : ` · raise +${g * RAISE * 100}%`) : ''}</div></>
            : <><div className="xp"><span style={{ width: '100%' }} /></div><div className="sub">{t(`Top intern grade · raise +${g * RAISE * 100}%`, `实习生最高级 · 加薪 +${g * RAISE * 100}%`)}</div></>; })()}</div>
            {s.phase !== 'house' && <AvatarStack s={s} />}</div>
          <div className="hud-r">
            {treatsToday(s.treats).have.length > 0 && <div className="card hud-treats">{treatsToday(s.treats).have.map((k) => { const t = treat(k); return (
              <span key={k} className={treatsToday(s.treats).used.includes(k) ? 'used' : ''} title={`${t.name}${t.bonus ? `${ZH ? '：' : ': '}${t.bonus}` : ''}${treatsToday(s.treats).used.includes(k) ? (ZH ? '（今天已用）' : ' (used today)') : ''}`}><img src={`${A}ob/treats/${k}.png`} alt={t.name} /></span>); })}</div>}
            {s.rested === new Date().toDateString() && <div className="card hud-rested" title={t('Slept 8 hours: work orders today give +20% XP', '睡够了 8 小时：今天完成工作单经验 +20%')}>☀️ {t('Well rested', '精神饱满')}</div>}
            <div className="card hud-right"><Coin /><b>{s.coins.toLocaleString()}</b></div>
          </div>
        </div>
      )}
      {!onboarding && !editing && <button className="btn ghost settings-btn" onClick={() => { tap(); setSaveCopied(''); setSettings(!settings); }}>{t('Settings', '设置')}</button>}
      {settings && (
        <div className="card settings">
          {DEV && <label><input type="checkbox" checked={s.fast} disabled={s.phase === 'work'} onChange={(e) => up({ fast: e.target.checked })} /> {t('Fast demo time (1 minute = 1 second)', '快速演示时间（1 分钟 = 1 秒）')}</label>}
          <label><input type="checkbox" checked={s.sound} onChange={(e) => up({ sound: e.target.checked })} /> {t('Sound', '声音')}</label>
          <label className="sub-opt"><input type="checkbox" checked={s.chimeOnly} disabled={!s.sound} onChange={(e) => up({ chimeOnly: e.target.checked })} /> {t("Only a chime when time's up", '只在时间到时响一声')}</label>
          <label className="music-row"><input type="checkbox" checked={s.music} onChange={(e) => up({ music: e.target.checked })} /> {t('Music', '背景音乐')}
            <input type="range" min={0} max={1} step={0.05} value={s.musicVol} disabled={!s.music} onChange={(e) => up({ musicVol: +e.target.value })} aria-label={t('Music volume', '音乐音量')} /></label>
          {canNotify() && <label><input type="checkbox" checked={s.notify} onChange={async (e) => { const want = e.target.checked; up({ notify: want && (await askNotify()) }); }} /> {t("Notify me when time's up (if the game is in the background)", '时间到时发系统通知（游戏在后台时）')}</label>}
          {s.notify === false && notifyBlocked() && <div className="set-note">{t('Notifications are blocked for this site. Allow them in your browser\'s site settings first.', '浏览器把这个网站的通知关掉了，要先在浏览器的网站设置里允许通知。')}</div>}
          <div className="text-size"><span>{t('Text size', '文字大小')}</span>{[t('Normal', '标准'), t('Large', '大')].map((lb, i) => <button key={i} className={s.textSize === i ? 'chip on' : 'chip'} onClick={() => { tap(); up({ textSize: i as 0 | 1 | 2 }); }}>{lb}</button>)}</div>
          {(s.phase === 'free' || s.phase === 'desk') && <button className="btn ghost" onClick={() => { tap(); setSettings(false); setMenu(null); up({ guide: 0, tipsSeen: [] }); }}>{t('Replay the first-day guide', '重看新手引导')}</button>}
          <div className="set-h">{t('Help & feedback', '帮助与反馈')}</div>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); setFbOpen(true); }}>{t('Send feedback', '反馈 / 报告问题')}</button>
          <button className="btn ghost" onClick={async () => { tap(); setSaveCopied((await copySave(s)) ? 'ok' : 'fail'); track('save_copied', {}); }}>{t('Copy my save (for bug reports)', '复制存档（报告 bug 时用）')}</button>
          {saveCopied && <div className="set-note">{saveCopied === 'ok' ? t('Copied. Paste it into your message along with the bug.', '已复制，和 bug 描述一起发过去就好。') : t("Couldn't copy here. Try another browser.", '这里没法复制，换个浏览器试试。')}</div>}
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); setImportOpen(true); }}>{t('Import a save', '导入存档')}</button>
          <div className="set-h">{t('Privacy', '隐私')}</div>
          <label><input type="checkbox" checked={!!s.analytics} onChange={(e) => up({ analytics: e.target.checked })} /> {t('Help improve the game (anonymous)', '帮忙改进游戏（匿名记录操作）')}</label>
          <div className="set-ver">{VERSION}</div>
          {DEV && <>
          <div className="set-h">{t('Test tools', '测试工具')}</div>
          {s.phase === 'free' && <button className="btn ghost" onClick={() => { tap(); setEditing(true); setSettings(false); setMenu(null); }}>{t('Edit walk labels', '编辑行走标记')}</button>}
          {s.phase === 'free' && (() => { const other: CompanyId = s.company === 'stitchlight' ? 'moonpuff' : 'stitchlight'; return (
            <button className="btn ghost" onClick={() => { tap(); setMenu(null); setSettings(false); up({ company: other, tray: newTray(other), picked: null }); }}>{t('Switch to ', '切换到')}{COMPANIES[other].name}</button>); })()}
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); setMenu(null); setShop('blind'); }}>{t('Blind pack test page', '盲包测试页')}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); setMenu(null); deskTest('pack'); }}>{t('Every desk thing into the backpack (test)', '所有桌面物品放进背包（测试）')}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); setMenu(null); deskTest('fill'); }}>{t('Fill the desk at random (test)', '随机摆满桌面（测试）')}</button>
          {!ZH && <button className="btn ghost" onClick={() => { tap(); setSettings(false); setVibes(true); }}>{t('Work vibe gallery', '工作风格总览')}</button>}
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); setWeek({ start: weekStart().getTime(), sample: true }); }}>{t('See a sample week (test)', '看一个示例周（测试）')}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); up({ started: Math.min(s.started, Date.now() - WEEK_MS - 1000), recapWeek: '' }); setTimeout(() => recap(true), 50); }}>{t('Jump a week ahead (test)', '快进一周（测试）')}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); up({ chat: [...s.chat, { id: Date.now(), from: rules.boss, at: Date.now(), text: bossLine('late', rules.boss, s.chat.length), kind: 'late', replies: QUICK_LATE() }] }); }}>{t('Boss: no clock-in (test)', '上司：没打卡（测试）')}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); const p = weekReview(s, weekStart, weekKey(), 'award'); if (p) up(p); }}>{t('Boss: perfect week (test)', '上司：全勤奖（测试）')}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); const p = weekReview(s, weekStart, weekKey(), 'meet'); if (p) up(p); }}>{t('Boss: one-to-one (test)', '上司：约谈（测试）')}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); setPcOpen(false); setGoHomeFresh(true); up({ phase: 'home' }); }}>{t('Go home after orientation (test)', '入职结束回家（测试）')}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); bdayCard(true); }}>{t('Birthday card (test)', '生日贺卡（测试）')}</button>
          <button className="btn ghost" onClick={() => { tap(); const all: (Holiday | null)[] = ['winter', 'lunar', 'love', 'spooky', null]; setDecoPreview(all[(all.indexOf(deco) + 1) % all.length]); }}>{t('Next holiday decorations (test)', '换个节日装饰（测试）')}{deco ? ` · ${deco}` : ''}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); setWelcomeBack(true); }}>{t('Welcome-back card (test)', '欢迎回来卡片（测试）')}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); up({ plantDays: [2, 5, 10, 20, 0][[0, 2, 5, 10, 20].indexOf(PLANT.reduce((a, d) => (s.plantDays >= d ? d : a), 0))] }); }}>{t('Grow the plant (test)', '让绿植长大（测试）')}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); payday(true); }}>{t('Payday envelope (test)', '发薪信封（测试）')}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); const id = co.people[Math.floor(Math.random() * co.people.length)]; up({ notes: [...s.notes, { id: Date.now(), kind: 'thanks', from: id, level: Math.max(1, Math.floor(s.hearts[id] / HEART_POINTS)), coins: 0, week: weekKey() }] }); }}>{t('Thank-you note (test)', '感谢信（测试）')}</button>
          <button className="btn ghost" onClick={() => { tap(); setSettings(false); up({ fridge: { day: new Date().toDateString(), item: FRIDGE[Math.floor(Math.random() * FRIDGE.length)].key, fortune: Math.floor(Math.random() * FORTUNES.length) } }); }}>{t('Put a treat in the fridge (test)', '往冰箱放点心（测试）')}</button>
          {s.phase === 'free' && <button className="btn ghost" onClick={() => { tap(); setSettings(false); setMenu(null); up({ phase: 'offer', tourStop: 0, lookDone: false, desk: [], place: {}, surprise: 'none', guide: -1, firstOrder: true, look: { ...DEFAULT_LOOK }, pet: 'orange_cat', birthday: null, vibe: null, vibeDraws: 0, quiz: { focus: null, sound: null, reminders: null } }); }}>{t('Replay onboarding', '重玩入职流程')}</button>}
          <button className="btn ghost" onClick={() => { wipe(); setS(fresh()); setSettings(false); setMenu(null); }}>{t('Reset the demo', '重置演示')}</button>
          </>}
        </div>
      )}

      {s.phase === 'offer' && <Offer co={s.company} onDone={(n) => up({ name: n || t('Juniper', '小柏'), phase: 'booth', lookDone: false })} />}
      {s.phase === 'tour' && <TourCard ready={tourReady === s.tourStop} top={!!stopZone && stopZone[1] + stopZone[3] / 2 > 190} co={s.company} stop={s.tourStop} go={(i) => { setTourReady(-1); up({ tourStop: i }); }} skip={() => up({ phase: 'badge' })} done={() => up({ phase: 'badge' })} />}
      {s.phase === 'booth' && <Booth s={s} parts={parts} up={up} first={!s.lookDone} done={() => up(s.lookDone ? { phase: 'badge' } : { phase: 'tour', tourStop: 0, lookDone: true })} />}
      {s.phase === 'badge' && <Badge s={s} sheet={sheet} retake={() => up({ phase: 'booth' })} next={() => up({ phase: 'vibe' })} />}
      {s.phase === 'vibe' && <Vibe s={s} sheet={sheet} up={up} next={() => up({ phase: 'gifts', firstOrder: true })} />}

      {shop && <Shop s={s} up={up} tab={shop} close={() => setShop(null)} />}
      {spot === 'game' && s.phase === 'free' && <MiniGame s={s} up={up} start={gameRules ? 'howto' : 'offer'} close={() => { setSpot(null); setGameRules(false); }} />}
      {!spot && !shop && !menu && !meet && !meetWalk && s.phase === 'free' && s.guide < 0 && !tip && !s.games.intro && gameUnlocked(s) && <MiniGame s={s} up={up} first close={() => up({ games: { ...s.games, intro: true } })} onPlay={() => { up({ games: { ...s.games, intro: true } }); setGameRules(true); setSpot('game'); }} />}
      {spot === 'food' && s.phase === 'free' && <Bakery s={s} up={up} close={() => setSpot(null)} />}
      {spot === 'fridge' && s.phase === 'free' && <Fridge s={s} up={up} close={() => setSpot(null)} />}
      {spot === 'surprise' && s.phase === 'free' && <Unwrap id="smile_mug" close={() => setSpot(null)} done={(toDesk) => { play('coin', 0.5); setSpot(null);
        up({ surprise: 'opened', desk: s.desk.includes('smile_mug') ? s.desk : [...s.desk, 'smile_mug'], place: { ...s.place, smile_mug: toDesk ? freeSlot('smile_mug', s.place) : null } }); }} />}
      {s.phase === 'gifts' && <DeskView s={s} sheet={sheet} up={up} mode="gifts" />}
      {editing && s.phase === 'free' && (
        <div className={`card editor ${side}`}>
          <div className="between"><b>{t('Walk labels', '行走标记')}</b><button className="chip" onClick={() => setSide(side === 'left' ? 'right' : 'left')}>{t('Move panel ⇄', '移动面板 ⇄')}</button></div>
          <div className="sub">{t('Click a tile to change it. It cycles free → solid → tall.', '点格子来修改，依次切换：可走 → 实心 → 高物。')}</div>
          <div className="key"><i style={{ background: '#5fc878' }} /> {t('Free floor', '可走的地面')}</div>
          <div className="key"><i style={{ background: '#e85a5a' }} /> {t("Solid: can't walk here", '实心：不能走')}</div>
          <div className="key"><i style={{ background: '#ffd200' }} /> {t('Tall: walk behind it', '高物：可从后面走过')}</div>
          <div className="key"><i style={{ background: '#4a3c4a' }} /> {t('Wall (fixed)', '墙（固定）')}</div>
          <div className="key"><i style={{ background: '#2a1f2a', width: 6 }} /> {t('Thin wall: blocks only that edge', '薄墙：只挡那一条边')}</div>
          <div className="sub">{myLabels ? t('You have changed the labels. They are saved in this browser.', '你改过标记了，已保存在这个浏览器里。') : t("These are the map's own labels.", '这些是地图自带的标记。')}</div>
          <button className="btn ghost" disabled={!myLabels} onClick={() => { tap(); setLabels(undefined); setCopied(false); }}>{t("Reset to the map's labels", '恢复地图自带的标记')}</button>
          <button className="btn ghost" disabled={!myLabels} onClick={() => { tap(); navigator.clipboard?.writeText(myLabels!.join('\n')).then(() => setCopied(true)).catch(() => setCopied(false)); }}>{copied ? t('Copied!', '已复制！') : t('Copy labels', '复制标记')}</button>
          {myLabels && <textarea readOnly value={myLabels.join('\n')} onFocus={(e) => e.currentTarget.select()} />}
          <button className="btn primary" onClick={() => { tap(); setEditing(false); }}>{t('Done, try walking', '好了，试着走走')}</button>
        </div>
      )}
      {s.phase === 'free' && !editing && (
        <>
          <PullSummary s={s} ready={piggyToday(s.blind).ready} earned={piggyToday(s.blind).earned} dayMax={BOX_DAY_MAX} treats={treatsToday(s.treats).have.map((k) => treat(k).name)} weekOpen={weekOpen} weekLeft={weekLeft} onWeek={() => setWeek({ start: weekStart().getTime() })} />
          {!s.history.length && s.guide < 0 && <div className="walk-hint">{t('Click to walk · walk up to a coworker to talk · walk to your desk for orders', '点击走路 · 走到同事身边聊天 · 走到工位接工作单')}</div>}
          <button className="btn primary new-order" onClick={() => { tap(); setGoDesk((n) => n + 1); }}>{t('My desk', '我的工位')}</button>
          {menu && (
            <div className={menuX > 256 ? 'card menu left' : 'card menu'}>
              <div className="row"><Head id={menu} /><div><b>{COWORKERS[menu].name}</b><div className="sub">{COWORKERS[menu].role}</div><Hearts points={s.hearts[menu]} /></div></div>
              <div className="sub">{ZH ? `离下一颗心 ${s.hearts[menu] % HEART_POINTS} / ${HEART_POINTS} · 你帮TA完成了 ${s.ordersDone[menu]} 张工作单` : `${s.hearts[menu] % HEART_POINTS} / ${HEART_POINTS} to the next heart · you've done ${s.ordersDone[menu]} of their orders`}</div>
              {chat ? <div className="chat">“{(() => { const last = [...s.history].reverse().find((h) => h.who === menu && h.at > Date.now() - 3 * 864e5);
                if (isBirthday(BIRTHDAY[menu])) return t("It's my birthday today! Thanks for stopping by.", '今天是我生日！谢谢你过来看我。');
                if (last?.focus && last.focus !== t('Focus time', '专注时间')) return ZH ? `“${last.focus}”做得怎么样？谢谢你帮我${last.finished ? '完成' : '做'}「${last.job}」。` : `How did “${last.focus}” go? Thanks again for ${last.job.toLowerCase()}.`;
                return COWORKERS[menu].chat; })()}”</div> : <button className="opt" onClick={() => { tap(); setChat(true); }}><b>{t('Chat', '聊天')}</b><span>{t('Say hi', '打个招呼')}</span></button>}
              {(() => { const t = treatsToday(s.treats); return t.have.includes('macaron_tower') && !t.used.includes('macaron_tower')
                ? <button className="opt g-gift" onClick={() => { play('heart_pop', 0.5); gEmit('gift'); up({ hearts: { ...s.hearts, [menu]: s.hearts[menu] + 2 }, treats: { ...t, used: [...t.used, 'macaron_tower'] }, notes: [...s.notes, ...thanks(menu, s.hearts[menu], s.hearts[menu] + 2)] }); }}><b>{tr('Share your macarons', '分享马卡龙')}</b><span>{tr('+2 friendship points', '友情 +2')}</span></button>
                : <button className="opt" disabled><b>{tr('Give a gift', '送礼物')}</b><span>{tr('No gifts in the backpack yet', '背包里还没有礼物')}</span></button>; })()}
              <button className="opt" onClick={openTray}><b>{t('Take an order', '接工作单')}</b><span>{t('See the orders waiting for you', '看看等你接的工作单')}</span></button>
            </div>
          )}
        </>
      )}

      {pcOpen && s.phase === 'desk' && <Computer s={s} name={name} practice={s.guide >= 0 && s.guide <= STEPS.findIndex((x) => x.id === 'practice')} openShop={(t) => { setShop(t); }} openMail={(note, opened) => { if (note.kind === 'recap') { if (!opened) up({ notes: s.notes.filter((x) => x.id !== note.id), mailbox: [note, ...s.mailbox].slice(0, 40) }); setWeek({ start: new Date(note.week).getTime() }); } else setMail({ note, opened }); }} close={() => setPcOpen(false)} take={(p) => { setPcOpen(false); setFromDesk(true); up({ phase: 'focus', picked: p }); }} upChat={up} openMeet={(m) => { setPcOpen(false); setBackAt([...co.pc.stand] as Tile); up({ phase: 'free' }); setMeetWalk(m); setGoBoss({ n: Date.now(), id: rules.boss, via: rules.boss === 'rio' ? 'kitchen' : undefined }); }} />}
      {s.phase === 'tray' && s.picked && <Tray s={s} name={name} pick={(p) => { tap(); up({ picked: p }); }} back={() => { tap(); up({ phase: 'free' }); }} next={() => { tap(); up({ phase: 'focus' }); }} />}
      {s.phase === 'focus' && s.picked && <Focus s={s} name={name} back={() => { tap(); if (fromDesk) { setPcOpen(true); up({ phase: 'desk' }); } else up({ phase: 'tray' }); }} start={start} />}

      {s.phase === 'work' && s.order && (
        <>
          {s.order.practice && <>{/* the practice order teaches the one rule: one real minute is one minute at work */}
            <div className="split-real"><span className="split-tag">{t('In real life', '现实里')}</span>
              <div className="split-desk" aria-hidden="true"><i className="sd-top" /><i className="sd-leg l" /><i className="sd-leg r" /><i className="sd-paper" /><i className="sd-mug" /><i className="sd-pole" /><i className="sd-shade" /></div>
              <span className="split-doing hand">{ZH ? `你在：${s.order.focus}` : `You: ${s.order.focus}`}</span></div>
            <span className="split-tag office">{t('At work', '公司里')}</span></>}
          <div className="doodle"><span>{s.order.doing}</span></div>
          <div className={s.order.practice ? 'card focus-card split-timer' : 'card focus-card'}>
            {s.order.practice && <div className="split-rule"><span>{t('1 real minute', '现实的 1 分钟')}</span><b>↓</b><span>{t('1 minute at work', '公司里的 1 分钟')}</span></div>}
            <div className="label real-tag">{t('In real life', '现实里')}</div><div className="big real-note hand">{s.order.focus}</div>
            <div className="fill-row time" style={{ ['--pct' as string]: `${Math.min(100, ((now - s.order.startedAt) / (s.order.endsAt - s.order.startedAt)) * 100)}%` }}><b className="pix">{mmss(left * (s.fast ? 60 : 1))}</b><span>{ZH ? `剩余 · 共 ${s.order.mins} 分钟` : `left of ${s.order.mins} min`}</span></div>
            {s.order.steps.length > 0 && (() => { const n = s.order.steps.length, d = s.order.steps.filter((x) => x.done).length; return (
              <div key={d === n ? 'all' : 'some'} className={`fill-steps${d === n ? ' all' : ''}`} style={{ ['--pct' as string]: `${(d / n) * 100}%` }}>
                <div className="fill-head"><b>{t('Small steps', '小步骤')}</b><span>{d === n ? t('All done ✦', '全部完成 ✦') : `${d} / ${n}`}</span></div>
                {s.order.steps.map((st, i) => (
                  <label key={i} className={st.done ? 'step done' : 'step'}><input type="checkbox" checked={st.done} onChange={() => { tap(); up({ order: { ...s.order!, steps: s.order!.steps.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) } }); }} /> {st.text}</label>
                ))}
              </div>); })()}
            <button className="btn ghost" onClick={() => { tap(); up({ phase: 'timesup' }); }}>{t('Stop early', '提前结束')}</button>
          </div>
          <div className="card caption">{s.order.jobTitle ? (ZH ? `在公司里，这段专注算作：${s.order.who ? `帮${COWORKERS[s.order.who].name}做` : ''}「${s.order.jobTitle}」` : `At the company, this focus counts as: ${s.order.jobTitle}${s.order.who ? ` for ${COWORKERS[s.order.who].name}` : ''}`) : t('Every minute you focus here counts as time at work.', '你在现实里专注的每一分钟，都算作在公司上班。')}</div>
        </>
      )}

      {s.phase === 'timesup' && s.order && (
        <div className="card side">
          <div className="pix h1">{left <= 0 ? t("Time's up!", '时间到！') : t('Stopping early?', '要提前结束吗？')}</div>
          <div className="sub">{ZH ? `“${s.order.focus}”做得怎么样？` : `How did “${s.order.focus}” go?`}</div>
          {left <= 0 ? (
            <><button className="btn primary" onClick={() => end(true)}>{t('Finished!', '完成啦！')}</button>
              <div className="reward"><Coin /> +{s.order.practice ? PRACTICE_PAY : coinsAt(pay(s.order.mins), s.xp)} {t('coins', '金币')} · +{s.order.practice ? PRACTICE_PAY : xpAt(pay(s.order.mins), s.xp)} {t('XP', '经验')}{s.order.who ? t(' · +1/10 heart', ' · +1/10 颗心') : ''}</div></>
          ) : <button className="btn primary" onClick={() => { tap(); up({ phase: 'work' }); }}>{t('Keep going', '继续')}</button>}
          <button className="btn ghost" onClick={() => end(false)}>{t('Stopping here', '就到这里')}</button>
          {s.order.practice && left > 0
            ? <div className="practice-warn"><b>{t('Heads up: no rewards', '注意：没有奖励哦')}</b><span>{ZH ? `练习单只有做完才有奖励。现在结束的话，${PRACTICE_PAY} 金币和 ${PRACTICE_PAY} 经验都拿不到。只剩一会儿啦！` : `The practice order only pays if you finish it. Stop now and you get none of the ${PRACTICE_PAY} coins or ${PRACTICE_PAY} XP. It's almost done!`}</span></div>
            : <><div className="sub">{t('You keep the coins and XP for the time worked.', '已工作时间的金币和经验都归你。')}</div><div className="note">{t('No heart this time. Nothing else is lost.', '这次没有心，其他什么都不会损失。')}</div></>}
        </div>
      )}

      {s.phase === 'result' && s.result && (
        <div className="result-wrap"><div className="card side">
          <div className="pix h1">{s.result.finished ? t('Nice work!', '干得漂亮！') : t('Good stopping point', '停在这里刚刚好')}</div>
          <div className="sub">{(() => { const h = s.history[s.history.length - 1], r = s.result!, who = r.who ? COWORKERS[r.who].name : '', job = h?.job || ''; return r.finished
            ? (ZH ? `你在现实里专注了 ${r.minutes} 分钟${h?.focus ? `（${h.focus}）` : ''}。在公司里，这算作${who ? `帮${who}` : ''}完成了「${job || '一段工作'}」。` : `You focused for ${r.minutes} min in real life${h?.focus ? ` (${h.focus})` : ''}. At the company, that counts as ${job ? `“${job}”` : 'a stretch of work'}${who ? ` for ${who}` : ''}, done.`)
            : (ZH ? `你在现实里专注了 ${r.minutes} 分钟。在公司里，这张工作单先做到这里。` : `You focused for ${r.minutes} min in real life. At the company, the order stops here for now.`); })()}</div>
          {s.result.practice && s.result.finished && (() => { const h = s.history[s.history.length - 1]; return <div className="reveal">
            <div className="rv-real"><small>{t('Just now, in real life', '你刚才在现实里')}</small><span className="hand">{h?.focus || t('a small thing', '一件小事')}</span></div><b className="rv-arrow">→</b>
            <div className="rv-work"><small>{t('At work, that minute counts as', '在公司里，这 1 分钟算作')}</small><span>{h?.job}</span></div>
            <p className="rv-rule">{t('Every order works like this: the top says what it counts as at work; the sticky note says what you really do.', '以后每张工作单都是这样：上面写公司里算作什么，便签上写你现实里在做什么。')}</p></div>; })()}
          {s.result.finished && s.result.who && <div className="thanks-line"><Head id={s.result.who} size={34} /><div><b>{COWORKERS[s.result.who].name}</b><span>{THANKS[s.result.who]}</span></div></div>}
          {s.result.promoted && <div className="promo"><b className="pix">🎉 {ZH ? `升职啦！实习生${GRADE_NAME(s.result.promoted)}` : `Promoted! Intern ${GRADE_NAME(s.result.promoted)}`}</b><span>{ZH ? `加薪：以后每张工作单金币 +${s.result.promoted * RAISE * 100}%` : `A raise: +${s.result.promoted * RAISE * 100}% coins on every order from now on`}{s.result.promoted >= 2 ? t(', and +20% XP', '，经验也 +20%') : ''}</span></div>}
          <div className="gain"><div className="gain-chip coins"><Coin /><div><span className="pix">+{s.result.coins}</span><small>{t('coins', '金币')}</small></div></div><div className="gain-chip xpc"><i>⭐</i><div><span className="pix">+{s.result.xp}</span><small>{t('XP', '经验')}</small></div></div></div>
          {!!s.result.bonus?.length && <div className="bonus-list">{s.result.bonus.map((b) => <span key={b}>✦ {b}</span>)}</div>}
          {s.result.who && s.result.heartAfter > s.result.heartBefore && (
            <div className="pill"><Head id={s.result.who} size={40} /><div><b>{COWORKERS[s.result.who].name}</b> <em>+1</em>
              <div className="bar pink"><span style={{ width: `${((s.result.heartAfter % HEART_POINTS) / HEART_POINTS) * 100 || 100}%` }} /></div></div>
              <span className="sub">{s.result.heartAfter % HEART_POINTS || HEART_POINTS}/{HEART_POINTS}</span></div>
          )}
          {/* "almost there": the one or two goals closest to done, so the next session already has a reason */}
          {(() => { const r = s.result!, b = piggyToday(s.blind), g = gradeOf(s.xp), hi = GRADES[g + 1], cands: { k: string; f: number; text: string; icon: string }[] = [];
            if (b.earned < BOX_DAY_MAX) { const left = Math.ceil(BOX_MINS - b.mins); cands.push({ k: 'pack', f: b.mins / BOX_MINS, icon: '🎁', text: ZH ? `再专注 ${left} 分钟，就能攒到下一个盲包` : `${left} more min of focus for your next blind pack` }); }
            if (r.who) { const pts = r.heartAfter % HEART_POINTS, n = Math.floor(r.heartAfter / HEART_POINTS) + 1, c = COWORKERS[r.who];
              if (pts > 0) cands.push({ k: 'heart', f: pts / HEART_POINTS, icon: '💗', text: ZH ? `再帮${c.name} ${HEART_POINTS - pts} 次，就是第 ${n} 颗心` : `Help ${c.name} ${HEART_POINTS - pts} more time${HEART_POINTS - pts > 1 ? 's' : ''} for heart no. ${n}` }); }
            if (hi) { const lo = GRADES[g]; cands.push({ k: 'xp', f: (s.xp - lo) / (hi - lo), icon: '⭐', text: ZH ? `离升职还差 ${hi - s.xp} 经验` : `${hi - s.xp} XP to your next promotion` }); }
            const pity = PITY - (s.sinceSecret ?? 0); if (pity <= 10) cands.push({ k: 'pity', f: 1 - pity / PITY, icon: '✦', text: ZH ? `再拆 ${pity} 个盲包，保证出隐藏款` : `A secret is guaranteed within ${pity} more pack${pity > 1 ? 's' : ''}` });
            const pick = cands.filter((x) => x.f >= 0.4).sort((a, b) => b.f - a.f).slice(0, 2);
            return pick.length > 0 && <div className="nudges"><b>{t('Almost there', '就差一点')}</b>{pick.map((x) => <div key={x.k} className="nudge"><i>{x.icon}</i><span>{x.text}</span><em style={{ ['--f' as string]: `${Math.min(100, x.f * 100)}%` }} /></div>)}</div>; })()}
          <button className="btn primary" onClick={() => { tap(); up({ phase: fromDesk ? 'desk' : 'free', result: null }); }}>{fromDesk ? t('Back to my desk', '回到我的工位') : t('Back to the office', '回到办公室')}</button>
        </div>
        {(() => { const b = piggyToday(s.blind), tt = treatsToday(s.treats), today = s.history.filter((h) => new Date(h.at).toDateString() === new Date().toDateString()); return (
          <div className={`peek${tray ? ' open' : ''}`}>
            <button className="peek-line" onClick={() => { tap(); setTray(!tray); }}><span>🐷 {t('Piggy bank: ', '存钱罐：')}{b.ready ? (ZH ? `${b.ready} 个盲包待拆` : `${b.ready} pack${b.ready > 1 ? 's' : ''} ready`) : ZH ? `${Math.floor(b.mins)} / 60 分钟，到下一个盲包` : `${Math.floor(b.mins)} / 60 min to the next pack`}</span><i>{tray ? '▴' : '▾'}</i></button>
            <div className="peek-body"><div>
              <div className="fill-pill small" style={{ ['--pct' as string]: `${(b.mins / 60) * 100}%` }}><span className="pix">{Math.floor(b.mins)} / 60 {t('min', '分钟')}</span><small>{ZH ? `今天 ${b.earned} / ${BOX_DAY_MAX} 个盲包` : `${b.earned} of ${BOX_DAY_MAX} packs today`}</small></div>
              <div className="peek-row"><b>{t('Today', '今天')}</b><span>{(() => { const n = today.filter((h) => h.finished).length; return ZH ? `${n} 张工作单` : `${n} order${n === 1 ? '' : 's'}`; })()} · {today.reduce((a, h) => a + h.worked, 0)} {t('min', '分钟')} · {today.reduce((a, h) => a + h.coins, 0)} {t('coins', '金币')}</span></div>
              <div className="peek-row"><b>{t('Treats', '点心')}</b><span>{tt.have.length ? tt.have.map((k) => `${treat(k).name}${tt.used.includes(k) ? t(' (used)', '（已用）') : ''}`).join(t(', ', '、')) : t('None today', '今天没有')}</span></div>
              {b.ready > 0 && <button className="btn ghost" onClick={() => { tap(); setShop('blind'); }}>{t('Open a pack', '拆盲包')}</button>}
            </div></div>
          </div>); })()}
        </div>
      )}
      {mail && <MailLetter key={mail.note.id} note={mail.note} opened={mail.opened} weekOpen={weekOpen} name={name} s={s} keep={(n, wk) => {
        setMail(null); if (mail.opened) return;
        // a new letter goes into the kept letters once it's read (the newest 40); payday's coins are added
        play(n.kind === 'payday' || n.kind === 'birthday' ? 'coins_many' : 'heart_pop', 0.5);
        up({ notes: s.notes.filter((x) => x.id !== n.id), mailbox: [n, ...s.mailbox.filter((x) => x.id !== n.id)].slice(0, 40), coins: s.coins + (n.kind === 'payday' || n.kind === 'birthday' ? n.coins : 0) });
        if (wk) setWeek({ start: new Date(n.week).getTime() }); }} />}
      {s.guide >= 0 && !onboarding && !editing && s.phase !== 'home' && <Coach c={gctx} st={STEPS[s.guide]} step={s.guide} total={STEPS.length} stage={stage} next={() => up({ guide: s.guide + 1 >= STEPS.length ? -1 : s.guide + 1 })} skip={() => { tap(); up({ guide: -1 }); }} />}
      {tip && s.guide < 0 && (() => { const tp = TIPS.find((x) => x.id === tip.id)!; return <Coach key={tip.id} tip c={gctx} st={tp.steps[tip.i]} step={tip.i} total={tp.steps.length} stage={stage}
        next={() => (tip.i + 1 >= tp.steps.length ? endTip(true) : setTip({ id: tip.id, i: tip.i + 1 }))} skip={() => { tap(); endTip(true); }} />; })()}
      {vibes && <VibeGallery sheet={sheet} who={name} close={() => setVibes(false)} />}
      {needClock && !pcOpen && <button className={s.phase === 'desk' ? 'clockin at-desk' : 'clockin'} onClick={() => { const at = minsNow(); const late = rules.clockIn !== null && at > rules.clockIn + rules.grace; play(late ? 'ui_tap' : 'coin', 0.5); track('clock_in', { late, day: dayNo(s) }); up(clockIn(s)); setClockToast(late ? (ZH ? `${fmtClock(at)} 打卡（稍微晚了一点）` : `Clocked in at ${fmtClock(at)} (a little late)`) : (ZH ? `${fmtClock(at)} 准时打卡 ✓` : `Clocked in at ${fmtClock(at)}, on time ✓`)); setTimeout(() => setClockToast(null), 3200); }}>
        <i>🕘</i><span><b>{t('Clock in', '打卡')}</b><small>{ZH ? `上班 ${fmtClock(rules.clockIn!)} · 现在 ${fmtClock(minsNow())}` : `Starts ${fmtClock(rules.clockIn!)} · now ${fmtClock(minsNow())}`}</small></span></button>}
      {clockToast && <div className="clock-toast">{clockToast}</div>}
      {meetWalk && !meet && <div className="clock-toast walk">{rules.boss === 'rio' ? (ZH ? `去找${COWORKERS[rules.boss].name}，一起去茶水间喝杯咖啡……` : `Going to get ${COWORKERS[rules.boss].name}, then coffee in the kitchen...`) : (ZH ? `正走去${COWORKERS[rules.boss].name}的办公室……` : `Walking to ${COWORKERS[rules.boss].name}'s office...`)}</div>}
      {working && toastFor > s.chatSeen && lastBoss && lastBoss.from !== 'me' && !pcOpen && <button className="chat-toast" onClick={() => { tap(); setToastFor(0); }}>
        <Head id={lastBoss.from} size={30} /><span><b>{COWORKERS[lastBoss.from].name}</b><small>{lastBoss.text}</small><em>{t('Reply in Chat on your computer', '去电脑的「消息」里回复')}</em></span></button>}
      {meet && <Meeting s={s} msg={meet} sheet={sheet} close={(o) => { const id = meet.id; setMeet(null); if (!o) return;
        const now = Date.now(), b = rules.boss, tt = treatsToday(s.treats);
        const goalMsg = o.goal ? [{ id: now + 2, from: b, at: now + 2, text: ZH ? `这周的小目标：${GOAL_TEXT[o.goal]}。下周一聊聊进展。` : `This week's small goal: ${GOAL_TEXT[o.goal]}. Let's see how it went on Monday.` }] : [];
        up({ chat: [...s.chat.map((m) => (m.id === id ? { ...m, done: true } : m)), { id: now, from: 'me', at: now, text: o.answer }, { id: now + 1, from: b, at: now + 1, text: o.reply }, ...goalMsg], chatSeen: now + 2,
          goal: o.goal ? { key: o.goal, week: weekKey() } : s.goal, meets: (s.meets ?? 0) + 1, hearts: { ...s.hearts, [b]: s.hearts[b] + 2 },
          treats: { ...tt, have: tt.have.includes(o.treat) ? tt.have : [...tt.have, o.treat] } }); }} />}
      {s.phase === 'home' && <GoHome key={evening || !s.day1 ? 'eve' : 'first'} s={s} name={name} sheet={sheet} evening={evening || !s.day1} onHome={() => { setEvening(false); setGoHomeFresh(false); up({ phase: 'house', ...(s.day1 ? {} : { day1: new Date().toDateString() }) }); }} fresh={evening ? goHomeFresh : goHomeFresh || loadPhase !== 'home'} start={() => { setGoHomeFresh(false); setBackAt(undefined); setArrive(Date.now()); const d = new Date().toDateString(); up({ phase: 'free', day1: d, clock: rules.clockIn !== null ? { [d]: minsNow() } : {} }); }} />}
      {welcomeBack && (() => {
        const b = piggyToday(s.blind), pal = co.people.filter((p) => s.hearts[p] >= HEART_POINTS).sort((a, b2) => s.hearts[b2] - s.hearts[a])[0];
        const newMonth = new Date(away).getMonth() !== new Date().getMonth(), feat = featured();
        const rows: [string, string][] = [];
        if (unreadChat(s)) rows.push(['💬', ZH ? `${COWORKERS[rulesOf(s).boss].name}给你发了 ${unreadChat(s)} 条消息（在电脑的「消息」里）` : `${COWORKERS[rulesOf(s).boss].name} sent you ${unreadChat(s)} message${unreadChat(s) > 1 ? 's' : ''} (in Chat on your computer)`]);
        if (s.notes.length) rows.push(['✉️', ZH ? `电脑信箱里有 ${s.notes.length} 封新信` : `${s.notes.length} new letter${s.notes.length > 1 ? 's' : ''} in your Mail`]);
        if (b.ready) rows.push(['🎁', ZH ? `${b.ready} 个盲包等你拆` : `${b.ready} blind pack${b.ready > 1 ? 's' : ''} waiting`]);
        if (s.fridge.day === new Date().toDateString() && s.fridge.item) rows.push(['🧁', t("There's something in the fridge today", '今天冰箱里有好吃的')]);
        if (pal) rows.push(['📝', ZH ? `${COWORKERS[pal].name}在你工位上贴了张便利贴：“${COWORKERS[pal].chat}”` : `${COWORKERS[pal].name} left a sticky note on your desk: “${COWORKERS[pal].chat}”`]);
        if (newMonth) rows.push([feat.icon, ZH ? `新的一个月：本月主推「${feat.name}」系列` : `New month: the ${feat.name} series is featured`]);
        rows.push(['🌱', ZH ? `你的绿植在等你：已经陪你专注了 ${s.plantDays} 天` : `Your plant is waiting: ${s.plantDays} focus day${s.plantDays === 1 ? '' : 's'} together`]);
        return <div className="wb-dim" onClick={() => setWelcomeBack(false)}><div className="card wb" onClick={(e) => e.stopPropagation()}>
          <i className="wb-tape" /><div className="wb-hand">{ZH ? `欢迎回来，${name}！` : `Welcome back, ${name}!`}</div>
          <div className="sub">{t('While you were away:', '你不在的时候：')}</div>
          <div className="wb-list">{rows.map(([ic, tx], i) => <div key={i} style={{ ['--d' as string]: `${0.2 + i * 0.12}s` }}><i>{ic}</i><span>{tx}</span></div>)}</div>
          <button className="btn primary" onClick={() => { tap(); setWelcomeBack(false); }}>{t("Let's go", '开始吧')}</button>
        </div></div>; })()}
      {fbOpen && <FeedbackBox s={s} close={() => setFbOpen(false)} />}
      {importOpen && <ImportBox close={() => setImportOpen(false)} />}
      {s.analytics === null && (s.phase === 'booth' || (s.lookDone && s.guide < 0 && (s.phase === 'free' || s.phase === 'desk') && !spot && !shop && !menu && !pcOpen && !welcomeBack)) && <AnalyticsAsk s={s} answer={(yes) => up({ analytics: yes })} />}
      {askTonight(s) && !seated && !actOpen && !s.homeTask && !s.sleep && !fbOpen && !settings && <DailyAsk s={s} answer={(a, note) => { track('checkin', { answer: a, wroteNote: !!note, day: dayNo(s) }); up({ checkins: [...s.checkins, { day: new Date().toDateString(), a, note }].slice(-60) }); }} />}
      {week && <WeekJournal s={s} name={name} start={week.start} sample={week.sample} close={() => setWeek(null)} />}
    </div>
  );
}

function Tray({ s, name, pick, back, next }: { s: Save; name: string; pick: (p: NonNullable<Save['picked']>) => void; back: () => void; next: () => void }) {
  const p = s.picked!; const custom = p.who === null;
  const [mins, setMins] = useState(custom ? p.mins : 45);
  const setCustom = (m: number) => { const v = Math.max(5, Math.min(120, m)); setMins(v); pick({ mins: v, who: null, job: 0 }); };
  return (
    <div className="dim"><div className="card panel">
      <div className="row"><Head id={COMPANIES[s.company].host} size={76} /><div><b>{COWORKERS[COMPANIES[s.company].host].name}</b> <span className="sub">{COWORKERS[COMPANIES[s.company].host].role}</span>
        <div>{ZH ? `${s.firstOrder ? '你的第一张工作单在等着了。' : '新的工作单来了。'}你在现实里专注多久，在公司里就算作做了多久。` : `${s.firstOrder ? 'Your first work order is waiting.' : 'Fresh orders for you.'} However long you focus in real life counts as that much work here.`}</div></div></div>
      <div className="between"><div className="pix h1">{t('Pick a work order', '挑一张工作单')}</div><div className="sub">{t('The length is how long you focus in real life. The task is what it counts as at work.', '时长就是你在现实里专注的时间，任务是它在公司里算作的事。')}</div></div>
      <div className="slips">
        {s.tray.map((t) => { const c = COWORKERS[t.who], on = !custom && p.mins === t.mins; return (
          <button key={t.mins} className={on ? 'slip on' : 'slip'} onClick={() => pick({ mins: t.mins, who: t.who, job: t.job })}>
            {suitsMins(s) === t.mins && <span className="suits">{tr('Suits you', '适合你')}</span>}
            <div className="mins"><span className="pix">{t.mins}</span> {tr('min', '分钟')}</div>
            <div className="for"><Head id={t.who} size={30} /><b>{tr('For ', '帮')}{c.name}</b></div>
            <div className="job">{c.jobs[t.job].title}</div>
            <div className="reward"><Coin /> +{coinsAt(pay(t.mins), s.xp)} {tr('coins', '金币')} · +{xpAt(pay(t.mins), s.xp)} {tr('XP', '经验')}</div>
          </button>); })}
      </div>
      <div className={custom ? 'custom on' : 'custom'}>
        <div><b>{t('Or set your own time', '或者自己定时间')}</b><div className="sub">{t('5 to 120 minutes · no coworker, so no heart', '5 到 120 分钟 · 不帮同事，所以没有心')}</div></div>
        <button className="sq" onClick={() => setCustom(mins - 5)}>−</button><div className="val">{mins} {t('min', '分钟')}</div><button className="sq" onClick={() => setCustom(mins + 5)}>+</button>
        {[10, 20, 45].map((q) => <button key={q} className={custom && mins === q ? 'chip on' : 'chip'} onClick={() => setCustom(q)}>{q} {t('min', '分钟')}</button>)}
        {custom && <div className="reward"><Coin /> +{coinsAt(pay(mins), s.xp)} {t('coins', '金币')} · +{xpAt(pay(mins), s.xp)} {t('XP', '经验')}</div>}
      </div>
      <div className="between foot"><div><div className="note">{t('Longer orders pay a little extra.', '越长的工作单，报酬多一点点。')}</div><div className="sub">{t('Stopping early still pays for the time worked, but adds no heart.', '提前结束也按已工作时间付钱，只是不加心。')}</div></div>
        <div className="row"><button className="btn ghost" onClick={back}>{t('Back to the office', '回到办公室')}</button><button className="btn primary" onClick={next}>{t('Take this order', '接这张工作单')}</button></div></div>
    </div></div>
  );
}

function Focus({ s, name, back, start }: { s: Save; name: string; back: () => void; start: (focus: string, type: TaskType, steps: string[]) => void }) {
  const p = s.picked!; const c = p.who ? COWORKERS[p.who] : null;
  const [focus, setFocus] = useState(''); const [type, setType] = useState<TaskType>('Reading'); const [steps, setSteps] = useState(['', '', '']);
  // one tap for what you did recently (or tiny ideas for the 1-minute practice order)
  const recent = useMemo(() => p.practice ? [t('Tidy my desk', '收拾一下桌子'), t('Drink some water', '喝口水'), t('Stretch', '伸个懒腰')]
    : [...new Set([...s.history].reverse().map((h) => h.focus.trim()).filter(Boolean))].slice(0, 4), [s.history, p.practice]);
  return (
    <div className="dim"><div className="card panel">
      <div className="row"><Head id={COMPANIES[s.company].host} size={76} /><div><b>{COWORKERS[COMPANIES[s.company].host].name}</b> <span className="sub">{COWORKERS[COMPANIES[s.company].host].role}</span><div>{t('Nice pick. What will you do in real life for this stretch?', '选得好。这段时间，你现实里要做什么？')}</div></div></div>
      <div className="pix h1">{t('Set your focus', '设定你的专注')}</div>
      <div className="cols">
        <div className="slip on fixed"><div className="counts">{t('At work, this counts as', '在公司里，这段专注算作')}</div><div className="mins"><span className="pix">{p.mins}</span> {t('min', '分钟')}</div>
          {c ? <><div className="for"><Head id={c.id} size={30} /><b>{t('For ', '帮')}{c.name}</b></div><div className="job">{c.jobs[p.job].title}</div></> : <div className="job">{t('Custom time', '自定时间')}</div>}
          <div className="reward"><Coin /> +{p.practice ? PRACTICE_PAY : coinsAt(pay(p.mins), s.xp)} {t('coins', '金币')} · +{p.practice ? PRACTICE_PAY : xpAt(pay(p.mins), s.xp)} {t('XP', '经验')}</div></div>
        <div className="form">
          <div className="real-box"><b className="real-tag">{t('In real life', '现实里')}</b>
            <span className="real-q">{t('What will you do for these minutes?', '这段时间，你现实里要做什么？')}</span>
            <input className="field hand" autoFocus maxLength={60} placeholder={p.practice ? t('Tidy my desk', '收拾一下桌子') : t('Read chapter 3', '读第三章')} value={focus} onChange={(e) => setFocus(e.target.value)} />
            {recent.length > 0 && <div className="chips real-chips">{recent.map((x) => <button key={x} className={x === focus ? 'chip on hand' : 'chip hand'} onClick={() => setFocus(x)}>{x}</button>)}</div>}</div>
          <b>{t('What kind of task is it?', '这是哪类任务？')}</b>
          <div className="chips">{TASK_TYPES.map((t) => <button key={t} className={t === type ? 'chip on' : 'chip'} onClick={() => setType(t)}>{TYPE_LABEL[t]}</button>)}</div>
          <div className="info">{c ? <><Head id={c.id} size={32} /> {ZH ? `做完后，${c.name}会谢谢你花的这段时间，+1/10 颗心。` : `When you finish, ${c.name} will thank you for your time: +1/10 heart.`}</> : <>{t('A custom-time order has no coworker, so it adds no heart.', '自定时间的工作单不帮同事，所以不加心。')}</>}</div>
          <b>{t('Small steps', '小步骤')} <span className="sub">{t('optional', '可选')}</span></b>
          {steps.map((st, i) => <input key={i} className="field small" maxLength={50} placeholder={t('Add a step', '添加一步')} value={st} onChange={(e) => setSteps(steps.map((x, j) => (j === i ? e.target.value : x)))} />)}
        </div>
      </div>
      <div className="between foot"><button className="btn ghost" onClick={back}>{t('Back to orders', '回到工作单')}</button><button className="btn primary" onClick={() => start(focus, type, steps)}>{t('Start focusing', '开始专注')}</button></div>
    </div></div>
  );
}
