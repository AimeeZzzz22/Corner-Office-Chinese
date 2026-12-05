// At home, outside office hours (8:00 to 17:00): walk around the flat and do things that make you better at
// your life rather than your job. They earn XP only: no coins, no friendship, no piggy-bank minutes.
import { useEffect, useState } from 'react';
import { ZH, t } from './lang';
import { CLOSE_H, HomeAct, OPEN_H, pay, xpAt } from './data';
import { HomeTask, Save } from './state';
import { treat, treatsToday } from './treats';
const A = `${import.meta.env.BASE_URL}assets/`;
import { play } from './sfx';

export type Act = 'cook' | 'read' | 'study' | 'workout';   // the timed things you do at home (XP only)
export const ACTS: Record<Act, { emoji: string; title: string; doing: string; ideas: string[] }> = {
  cook: { emoji: '🍳', title: t('Cook something', '做个菜'), doing: t('Cooking', '在做饭'),
    ideas: [t('Try a new recipe', '试一道新菜'), t('Meal-prep tomorrow\'s lunch', '准备明天的午饭'), t('Bake something sweet', '烤点甜的'), t('A proper breakfast', '好好吃个早餐')] },
  read: { emoji: '📖', title: t('Read a book', '看会儿书'), doing: t('Reading', '在看书'),
    ideas: [t('A chapter of a novel', '小说读一章'), t('A book for work', '和工作有关的书'), t('Something in another language', '读点外语'), t('Poems before bed', '睡前读诗')] },
  study: { emoji: '📚', title: t('Learn something', '学点新东西'), doing: t('Studying', '在学习'),
    ideas: [t('An online course', '上一节网课'), t('Language practice', '练外语'), t('Drawing practice', '练习画画'), t('Plan the week', '规划这一周')] },
  workout: { emoji: '💪', title: t('Work out', '健身'), doing: t('Working out', '在健身'),
    ideas: [t('Yoga', '瑜伽'), t('Strength training', '力量训练'), t('A stretch session', '拉伸放松'), t('Dance it out', '跟着音乐跳舞')] },
};
export const isAct = (k: HomeAct | string): k is Act => k === 'cook' || k === 'read' || k === 'study' || k === 'workout';
export const actButton = (k: HomeAct) => (k === 'door' ? t('Head out', '出门') : isAct(k) ? ACTS[k].title : '');
export const MINS = [10, 20, 30, 45];
export const homeXp = (mins: number, xp: number) => xpAt(pay(mins), xp);
export const fmtHM = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// the little card for one activity: what to do and for how long
export function ActSheet({ k, s, start, close }: { k: Act; s: Save; start: (task: HomeTask) => void; close: () => void }) {
  const a = ACTS[k]; const [what, setWhat] = useState(a.ideas[0]); const [own, setOwn] = useState(''); const [mins, setMins] = useState(20);
  const [custom, setCustom] = useState(false);   // your own length, 5 to 120 minutes in steps of 5
  const step = (d: number) => { play('ui_tap', 0.4); if (!custom) { setCustom(true); setMins(25); } else setMins((m) => Math.max(5, Math.min(120, m + d))); };
  const doing = own.trim() || what;
  return (
    <div className="card home-sheet" onClick={(e) => e.stopPropagation()}>
      <div className="hs-head"><i>{a.emoji}</i><div><b className="pix">{a.title}</b><span>{t('At home · for yourself', '在家 · 为自己')}</span></div></div>
      <div className="hs-label">{t('What will you do?', '做什么？')}</div>
      <div className="hs-chips">{a.ideas.map((x) => <button key={x} className={x === what && !own.trim() ? 'on' : ''} onClick={() => { play('ui_tap', 0.4); setWhat(x); setOwn(''); }}>{x}</button>)}</div>
      <input className="hs-own" value={own} maxLength={40} onChange={(e) => setOwn(e.target.value)} placeholder={t('…or write your own', '……或者写下你自己的')} />
      <div className="hs-label">{t('For how long?', '多长时间？')}</div>
      <div className="hs-chips mins">{MINS.map((m) => <button key={m} className={m === mins && !custom ? 'on' : ''} onClick={() => { play('ui_tap', 0.4); setCustom(false); setMins(m); }}>{m} {t('min', '分钟')}</button>)}
        <span className={custom ? 'hs-step on' : 'hs-step'}><button onClick={() => step(-5)} aria-label={t('Less', '少一点')}>−</button><b onClick={() => { if (!custom) step(0); }}>{custom ? `${mins} ${t('min', '分钟')}` : t('Own time', '自定')}</b><button onClick={() => step(5)} aria-label={t('More', '多一点')}>+</button></span></div>
      <div className="hs-reward"><span>⭐ +{homeXp(mins, s.xp)} {t('XP', '经验')} · 🐷 +{mins} {t('min', '分钟')}</span><small>{t('At home: XP and piggy-bank minutes (a blind pack every 60). Coins and friendship come from the office.', '在家：加经验，也攒存钱罐（每 60 分钟一个盲包）。金币和好感度在公司赚。')}</small></div>
      <div className="hs-btns"><button className="btn ghost" onClick={() => { play('ui_tap', 0.4); close(); }}>{t('Not now', '先不了')}</button>
        <button className="btn primary" onClick={() => { const now = Date.now(); start({ key: k, what: doing, mins, startedAt: now, endsAt: now + (mins * 60000) / (s.fast ? 60 : 1) }); }}>{t('Start', '开始')}</button></div>
    </div>
  );
}

// the running task, as a strip at the bottom of the flat; when time is up (or you stop) it shows the XP
export function HomeTimer({ s, finish }: { s: Save; finish: (finished: boolean) => void }) {
  const task = s.homeTask!; const a = ACTS[task.key as Act]; const [now, setNow] = useState(Date.now());
  const [asking, setAsking] = useState(false);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id); }, []);
  const left = task.endsAt - now, done = left <= 0, total = task.endsAt - task.startedAt;
  useEffect(() => { if (done) play('times_up', 0.5); }, [done]);
  const worked = Math.min(task.mins, Math.floor(((Math.min(now, task.endsAt) - task.startedAt) / total) * task.mins));
  const partial = Math.floor((homeXp(task.mins, s.xp) * worked) / task.mins);
  return (
    <div className={'card home-timer' + (done ? ' done' : '')}>
      <i className="ht-emoji">{a.emoji}</i>
      <div className="ht-body">
        <b>{done ? t('Done!', '完成啦！') : `${a.doing}${ZH ? '：' : ': '}${task.what}`}</b>
        {done ? <span>{ZH ? `${task.what}，${task.mins} 分钟。` : `${task.what}, ${task.mins} min.`}</span>
          : <div className="ht-bar" style={{ ['--pct' as string]: `${Math.min(100, ((now - task.startedAt) / total) * 100)}%` }}><em className="pix">{mmss(left * (s.fast ? 60 : 1))}</em></div>}
        {asking && !done && <small className="ht-warn">{ZH ? `现在结束只拿已做时间的经验：+${partial}。` : `Stop now and you keep the XP for the time done: +${partial}.`}</small>}
      </div>
      {done ? <button className="btn primary" onClick={() => finish(true)}>⭐ +{homeXp(task.mins, s.xp)} {t('XP', '经验')}</button>
        : asking ? <div className="ht-btns"><button className="btn ghost" onClick={() => { play('ui_tap', 0.4); setAsking(false); }}>{t('Keep going', '继续')}</button><button className="btn primary" onClick={() => finish(false)}>{t('Stop', '结束')}</button></div>
        : <button className="btn ghost" onClick={() => { play('ui_tap', 0.4); setAsking(true); }}>{t('Stop early', '提前结束')}</button>}
    </div>
  );
}

// the line under "Home" in the corner card
export const homeStatus = (d = new Date()) => {
  const h = d.getHours();
  if (h >= OPEN_H && h < CLOSE_H) return t('The office is open. Head out the front door when you\'re ready.', '公司开门了，准备好就从大门出发吧。');
  return h < OPEN_H ? (ZH ? `公司 ${OPEN_H}:00 开门` : `The office opens at ${OPEN_H}:00`) : (ZH ? `下班时间 · 公司明早 ${OPEN_H}:00 开门` : `Off the clock · the office opens at ${OPEN_H}:00`);
};

// ---- the fridge: today's snacks from the office bakery (and the office fridge). Take one to eat at the table.
export function FridgeCard({ s, take, close }: { s: Save; take: (key: string) => void; close: () => void }) {
  const have = treatsToday(s.treats).have.filter((k) => !treatsToday(s.treats).used.includes(k) || true);
  return (
    <div className="card home-sheet" onClick={(e) => e.stopPropagation()}>
      <div className="hs-head"><i>🧊</i><div><b className="pix">{t('The fridge', '冰箱')}</b><span>{t("What you brought home from the office today", '今天从公司带回来的')}</span></div></div>
      {have.length ? <div className="fr-grid">{have.map((k) => (
        <button key={k} className={'fr-item' + (s.snack === k ? ' on' : '')} onClick={() => take(k)}>
          <img src={`${A}ob/treats/${k}.png`} alt="" /><span>{treat(k)?.name ?? k}</span>
        </button>))}</div>
        : <div className="hs-reward"><span>{t('Just some milk and a lemon.', '只有一盒牛奶和一个柠檬。')}</span><small>{t("Buy a treat at the office bakery and it'll be here when you get home.", '在公司面包房买点吃的，回家就能在冰箱里找到。')}</small></div>}
      {s.snack && <div className="muted fr-note">{ZH ? `手里拿着：${treat(s.snack)?.name}。去小圆桌坐下吃吧。` : `In hand: ${treat(s.snack)?.name}. Sit at the table to eat it.`}</div>}
      <div className="hs-btns"><button className="btn ghost" onClick={close}>{t('Close the fridge', '关上冰箱')}</button></div>
    </div>
  );
}
// ---- sleep, in real time. Lights out at night; the game keeps you asleep until the morning (7:00), or until you get up.
export const SLEEP_FROM = 21, WAKE_AT = 7;
export const RESTED_H = 8;   // a night's sleep this long makes you well rested for the day
export const nightNow = (d = new Date()) => d.getHours() >= SLEEP_FROM || d.getHours() < WAKE_AT;
const dur = (ms: number) => { const m = Math.max(0, Math.round(ms / 60000)); return ZH ? `${Math.floor(m / 60)} 小时 ${m % 60} 分` : `${Math.floor(m / 60)} h ${m % 60} min`; };
export function SleepCard({ s, wake }: { s: Save; wake: (rested: boolean) => void }) {
  const [now, setNow] = useState(Date.now()); useEffect(() => { const id = setInterval(() => setNow(Date.now()), 20000); return () => clearInterval(id); }, []);
  const sl = s.sleep!, night = nightNow(new Date(now)), slept = now - sl.since;
  const morning = !sl.nap && !night && slept > 3 * 3600000;
  return (
    <div className="card sleep-card">
      {sl.nap ? <><b>{t('Having a lie-down', '躺一会儿')}</b><span>{ZH ? `已经躺了 ${dur(slept)}` : `Lying down for ${dur(slept)}`}</span>
        <button className="btn primary" onClick={() => wake(false)}>{t('Get up', '起来')}</button></>
      : morning ? <><b>{t('Good morning!', '早上好！')}</b><span>{slept > 16 * 3600000 ? (ZH ? `${fmtHM(new Date(now))} · 这一觉睡得可真久` : `${fmtHM(new Date(now))} · That was a long sleep`) : ZH ? `${fmtHM(new Date(now))} · 你睡了 ${dur(slept)}` : `${fmtHM(new Date(now))} · You slept ${dur(slept)}`}</span>
        {slept >= RESTED_H * 3600000 ? <span className="rested-line">☀️ {t('8 hours or more: well rested! Work orders today give +20% XP.', '睡够 8 小时，精神饱满！今天完成工作单经验 +20%。')}</span>
          : <small>{t('Under 8 hours. Sleep 8 hours for a well-rested bonus tomorrow.', '不到 8 小时。睡够 8 小时，第二天会有精神饱满加成。')}</small>}
        <button className="btn primary" onClick={() => wake(true)}>{t('Get up', '起床')}</button></>
      : <><b>{t('Asleep', '睡着了')} 💤</b><span>{ZH ? `现在 ${fmtHM(new Date(now))} · 明早 ${WAKE_AT}:00 叫你起床` : `It's ${fmtHM(new Date(now))} · You'll be woken at ${WAKE_AT}:00`}</span>
        <small>{t('Close the game and come back in the morning, or get up now.', '可以关掉游戏，明早再回来；也可以现在起来。')}</small>
        <button className="btn ghost" onClick={() => wake(false)}>{t('Get up now', '现在起床')}</button></>}
    </div>
  );
}

// ---- the workout calendar on the bedroom wall: a tick for every day you worked out. Counts only add up; a gap never
// resets anything. Your own words for each workout are kept in the log below the month.
export const workoutLog = (s: Save) => s.homeLog.filter((h) => h.key === 'workout' && h.worked >= 5);
export const workoutDaysIn = (s: Save, y: number, m: number) => [...new Set(workoutLog(s).filter((h) => { const d = new Date(h.at); return d.getFullYear() === y && d.getMonth() === m; }).map((h) => new Date(h.at).getDate()))];
export function CalendarCard({ s, close }: { s: Save; close: () => void }) {
  const [off, setOff] = useState(0);
  const now = new Date(), view = new Date(now.getFullYear(), now.getMonth() + off, 1), y = view.getFullYear(), m = view.getMonth();
  const days = new Date(y, m + 1, 0).getDate(), first = (view.getDay() + 6) % 7, done = new Set(workoutDaysIn(s, y, m));
  const log = workoutLog(s), mins = log.reduce((a, h) => a + h.worked, 0), allDays = new Set(log.map((h) => new Date(h.at).toDateString())).size;
  const title = ZH ? `${y}年${m + 1}月` : view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const wk = ZH ? ['一', '二', '三', '四', '五', '六', '日'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const isToday = (d: number) => off === 0 && d === now.getDate();
  return (
    <div className="home-shade" onClick={close}><div className="card cal-card" onClick={(e) => e.stopPropagation()}>
      <div className="between"><div className="pix h1">{t('Workout calendar', '健身日历')}</div><button className="bb-x" onClick={() => { play('ui_tap', 0.4); close(); }} aria-label={t('Close', '关闭')}>✕</button></div>
      <div className="sub">{t('A tick for every day you moved. It only adds up: a gap never resets anything.', '动过的日子打个勾。只算累计，中间断了也没关系。')}</div>
      <div className="cal-nav"><button className="btn ghost small" onClick={() => { play('ui_tap', 0.4); setOff(off - 1); }}>←</button><b>{title}</b><button className="btn ghost small" disabled={off >= 0} onClick={() => { play('ui_tap', 0.4); setOff(off + 1); }}>→</button></div>
      <div className="cal-grid">
        {wk.map((w, i) => <span key={'w' + i} className="cal-wk">{w}</span>)}
        {Array.from({ length: first }, (_, i) => <span key={'e' + i} />)}
        {Array.from({ length: days }, (_, i) => i + 1).map((d) => <span key={d} className={`cal-day${done.has(d) ? ' done' : ''}${isToday(d) ? ' today' : ''}`}><small>{d}</small>{done.has(d) && <i>✓</i>}</span>)}
      </div>
      <div className="cal-sum"><span><b className="pix">{done.size}</b>{t(' days this month', ' 天 · 这个月')}</span><span><b className="pix">{allDays}</b>{t(' days in all', ' 天 · 一共')}</span><span><b className="pix">{mins}</b>{t(' min in all', ' 分钟 · 一共')}</span></div>
      {log.length > 0
        ? <div className="cal-log">{[...log].reverse().slice(0, 4).map((h) => <div key={h.at}><span>{new Date(h.at).toLocaleDateString(ZH ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric' })}</span><b>{h.what}</b><em>{h.worked} {t('min', '分钟')}</em></div>)}</div>
        : <div className="cal-empty">{t('Nothing yet. Work out on the yoga mat and the first tick appears here.', '还没有记录。去瑜伽垫上动一动，这里就会出现第一个勾。')}</div>}
    </div></div>
  );
}

// the laptop on the home desk: only things for life at home (work orders and Chat stay at the office)
export function HomePc({ packs, open, close }: { packs: number; open: (what: 'shop' | 'blind' | 'study' | 'read' | 'cal') => void; close: () => void }) {
  const go = (w: Parameters<typeof open>[0]) => { play('ui_tap', 0.4); open(w); };
  return (
    <div className="home-shade" onClick={close}><div className="card home-pc" onClick={(e) => e.stopPropagation()}>
      <div className="between"><div className="pix h1">{t('Laptop', '笔记本电脑')}</div><button className="bb-x" onClick={() => { play('ui_tap', 0.4); close(); }} aria-label={t('Close', '关闭')}>✕</button></div>
      <div className="sub">{t('No work orders here. Home is for your own things.', '这里没有工作单。在家就做自己的事。')}</div>
      <div className="home-pc-apps">
        <button className="opt" onClick={() => go('shop')}><b>🛒 {t('Shop', '网店')}</b><span>{t('Things for your desks', '给书桌和工位买点东西')}</span></button>
        <button className="opt" onClick={() => go('blind')}><b>🎁 {t('Blind packs', '盲包')}{packs > 0 && <i className="home-pc-n">{packs}</i>}</b><span>{packs > 0 ? t('A pack is ready to open', '有盲包可以拆') : t('Fill the piggy bank to earn one', '存钱罐满了就有一个')}</span></button>
        <button className="opt" onClick={() => go('study')}><b>📖 {ACTS.study.title}</b><span>{t('Focus time for yourself', '给自己的专注时间')}</span></button>
        <button className="opt" onClick={() => go('read')}><b>📚 {ACTS.read.title}</b><span>{t('Read for a while', '安安静静看会儿书')}</span></button>
        <button className="opt" onClick={() => go('cal')}><b>📅 {t('Workout calendar', '健身日历')}</b><span>{t('The days you moved', '看看哪天动过')}</span></button>
      </div>
    </div></div>
  );
}
