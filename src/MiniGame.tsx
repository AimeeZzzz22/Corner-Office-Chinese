// The first mini-game (design doc 4.5): Closet Rush at Stitchlight, Bug Triage at Moonpuff.
// One game, two looks. Things slide along a rail; drag each one to the right bin (or tap it, then tap a bin).
// Now and then a phone rings (a chat ping at Moonpuff): answer only your own line. Nothing is ever lost:
// a thing that slides off the rail just goes back on the pile, and a wrong bin sends it back to the rail.
import { useEffect, useRef, useState } from 'react';
import { CompanyId, CoworkerId } from './data';
import { Save } from './state';
import { phoneBuzz, play } from './sfx';
import { ZH, t } from './lang';
import { Head } from './ui';

const ROUND = 120;          // seconds in a round
const COIN = `${import.meta.env.BASE_URL}assets/coin.png`;
export const gamePay = (n: number) => (n < 10 ? 5 : n < 20 ? 10 : n < 30 ? 15 : 20);   // design doc 4.5
export const gameUnlocked = (s: Save) => s.history.some((h) => h.finished && h.mins > 1);   // after the first real order (the 1-minute practice doesn't count)
export const GAME_HOST: Record<CompanyId, CoworkerId> = { stitchlight: 'camille', moonpuff: 'sam' };

type Bin = { label: string; mark: string; color: string };
type Look = { title: string; verb: string; howTo: string; bins: Bin[]; lines: string[]; mine: string; ring: string; answer: string; things: string[][] };
const LOOKS: Record<CompanyId, () => Look> = {
  stitchlight: () => ({
    title: t('Closet Rush', '样衣间大作战'),
    verb: t('sorted', '已归还'),
    howTo: t('Samples are back from the shoot. Drag each one to the designer whose tag it wears. Pick up the phone only when your PR line rings.', '拍摄用的样衣回来了。看吊牌，把每件拖到对应设计师的箱子里。电话响了，只接你自己的公关线。'),
    bins: [
      { label: t('Rosewell', '玫瑰工坊'), mark: '●', color: '#ec6f84' },
      { label: t('Mossline', '苔原'), mark: '▲', color: '#6fb57f' },
      { label: t('Bluehour', '晚蓝'), mark: '■', color: '#6d8fd8' },
    ],
    lines: [t('PR line', '公关线'), t('Editorial', '编辑部'), t('Art desk', '美术部')], mine: t('PR line', '公关线'),
    ring: t('Ring ring!', '叮铃铃！'), answer: t('Pick up', '接听'),
    things: [['👗', '👚', '🧣', '👒'], ['🧥', '👕', '🧤', '👜'], ['👖', '👔', '🩱', '👟']],
  }),
  moonpuff: () => ({
    title: t('Bug Triage', 'Bug 分拣'),
    verb: t('triaged', '已分派'),
    howTo: t('Bug reports from the playtest pile up. Read each one and drag it to the team that should fix it. Answer a chat ping only when it is in your QA channel.', '试玩的 bug 单堆起来了。看清每张写的什么，拖给该修它的组。有消息响了，只回你自己的测试频道。'),
    bins: [
      { label: t('Art', '美术组'), mark: '🎨', color: '#ec6f84' },
      { label: t('Code', '程序组'), mark: '💻', color: '#6d8fd8' },
      { label: t('Sound', '音效组'), mark: '🔊', color: '#6fb57f' },
    ],
    lines: ['#qa', '#art', '#random'], mine: '#qa',
    ring: t('New message', '新消息'), answer: t('Reply', '回复'),
    things: [
      [t('Blurry hero', '主角贴图糊了'), t('Wrong button colour', '按钮颜色不对'), t('Leaves clip through', '树叶穿模了'), t('Shadow points up', '影子朝天了'), t('Slime is see-through', '史莱姆透明了')],
      [t('Jump does nothing', '跳跃键没反应'), t("Save won't load", '存档读不出来'), t('Score went negative', '分数变成负数'), t('Fell out of the map', '掉出地图了'), t('Pause menu freezes', '暂停菜单卡死')],
      [t('Music cuts out', '音乐突然停了'), t('Footsteps too loud', '脚步声太响'), t('Coins are silent', '金币没声音'), t('Click sound doubles', '按键音响两次'), t('Rain is too quiet', '雨声听不见')],
    ],
  }),
};

type Thing = { id: number; bin: number; face: string; x: number; held?: boolean; shake?: number };
type Call = { line: number; until: number; said?: string };

export default function MiniGame({ s, up, close }: { s: Save; up: (p: Partial<Save>) => void; close: () => void }) {
  const look = LOOKS[s.company](), bug = s.company === 'moonpuff';
  const [stage, setStage] = useState<'start' | 'play' | 'done'>('start');
  const [, tick] = useState(0);
  const g = useRef({ things: [] as Thing[], next: 0, id: 1, t: 0, score: 0, calls: 0, call: null as Call | null, nextCall: 14, note: '', noteUntil: 0, flash: -1, flashOk: true, flashUntil: 0, paid: 0, quit: false });
  const [sel, setSel] = useState<number | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const area = useRef<HTMLDivElement>(null);

  const start = () => {
    play('order_start', 0.5);
    g.current = { things: [], next: 0.4, id: 1, t: 0, score: 0, calls: 0, call: null, nextCall: 12 + Math.random() * 6, note: '', noteUntil: 0, flash: -1, flashOk: true, flashUntil: 0, paid: 0, quit: false };
    setSel(null); setStage('play');
  };
  const finish = (quit: boolean) => {
    const G = g.current, n = G.score + G.calls, coins = quit ? 0 : gamePay(n);
    G.paid = coins; G.quit = quit;
    const best = Math.max(s.games.best, quit ? 0 : n);
    up({ coins: s.coins + coins, games: { ...s.games, plays: s.games.plays + (quit ? 0 : 1), best } });
    if (coins) { play('order_finished', 0.5); setTimeout(() => play('coins_many', 0.5), 350); }
    setStage('done');
  };

  // the game clock
  useEffect(() => {
    if (stage !== 'play') return;
    let raf = 0, last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const G = g.current; G.t += dt;
      const speed = 100 / (9 - 2 * Math.min(1, G.t / ROUND));        // % of the rail per second: 9 s across, 7 s by the end
      for (const it of G.things) if (!it.held && it.id !== drag.current?.id) it.x += speed * dt;
      G.things = G.things.filter((it) => it.x < 106 || it.held);       // slid off the end: back on the pile, no harm done
      G.next -= dt;
      if (G.next <= 0 && G.things.length < 6) {
        const bin = Math.floor(Math.random() * 3), pool = look.things[bin];
        G.things.push({ id: G.id++, bin, face: pool[Math.floor(Math.random() * pool.length)], x: -8 });
        G.next = 2.6 - 0.8 * Math.min(1, G.t / ROUND);
      }
      G.nextCall -= dt;
      if (!G.call && G.nextCall <= 0) {
        G.call = { line: Math.random() < 0.45 ? 0 : 1 + Math.floor(Math.random() * 2), until: G.t + 4.5 };
        if (bug) play('heart_pop', 0.4); else phoneBuzz();
      }
      if (G.call && !G.call.said && G.t > G.call.until) { G.call = null; G.nextCall = 12 + Math.random() * 8; }
      if (G.call?.said && G.t > G.call.until) { G.call = null; G.nextCall = 12 + Math.random() * 8; }
      if (G.t >= ROUND) { finish(false); return; }
      tick((x) => x + 1);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const drop = (id: number, bin: number) => {
    const G = g.current, it = G.things.find((x) => x.id === id); if (!it) return;
    it.held = false; setSel(null);
    G.flash = bin; G.flashUntil = G.t + 0.35;
    if (it.bin === bin) { G.score++; G.flashOk = true; G.things = G.things.filter((x) => x.id !== id); play('coin', 0.35); }
    else { G.flashOk = false; it.shake = G.t + 0.4; play('ui_tap', 0.3); }   // wrong bin: it just goes back on the rail
  };
  const answer = () => {
    const G = g.current, c = G.call; if (!c || c.said) return;
    if (c.line === 0) { G.calls++; c.said = bug ? t('Thanks! On it.', '收到，马上看！') : t('Thanks, I’ll pass it on!', '好的，我转告她！'); play('coin', 0.45); }
    else c.said = bug ? t('Not my channel. Back to it!', '不是我的频道，继续～') : t('Not my line. Back to it!', '不是我的线，继续～');
    c.until = G.t + 1.4;
  };

  // dragging: the thing follows the pointer; let go over a bin to drop it there
  const down = (e: React.PointerEvent, id: number) => {
    e.preventDefault(); (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    const r = area.current!.getBoundingClientRect();
    drag.current = { id, x: e.clientX - r.left, y: e.clientY - r.top, moved: false };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const r = area.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (Math.hypot(x - d.x, y - d.y) > 6) d.moved = true;
    d.x = x; d.y = y;
  };
  const upPtr = (e: React.PointerEvent) => {
    const d = drag.current; drag.current = null; if (!d) return;
    if (!d.moved) { setSel((v) => (v === d.id ? null : d.id)); return; }   // a tap picks it up; tap a bin to drop it
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-bin]') as HTMLElement | null;
    if (el) drop(d.id, Number(el.dataset.bin));
  };

  const G = g.current, left = Math.max(0, Math.ceil(ROUND - G.t)), n = G.score + G.calls;
  return (
    <div className="dim"><div className={`card mg ${bug ? 'mg-bug' : 'mg-closet'}`}>
      <div className="between"><div className="pix h1">{look.title}</div>{stage !== 'play' && <button className="bb-x" onClick={() => { play('ui_tap', 0.4); close(); }} aria-label={t('Close', '关闭')}>✕</button>}</div>

      {stage === 'start' && <div className="mg-start">
        <p>{look.howTo}</p>
        <div className="mg-bins mini">{look.bins.map((b, i) => <div key={i} className="mg-bin" style={{ ['--c' as string]: b.color }}><i>{b.mark}</i><b>{b.label}</b></div>)}</div>
        <ul className="mg-rules">
          <li>{t('About 2 minutes. Drag, or tap a thing and then tap a bin.', '大约 2 分钟。可以拖，也可以先点一下东西，再点箱子。')}</li>
          <li>{t('Missed one? No problem, it goes back on the pile.', '漏掉了也没关系，它会回到堆里。')}</li>
          <li>{ZH ? `按完成的数量给 5–20 金币（电话也算）。${s.games.best ? `最好成绩：${s.games.best}` : ''}` : `Pays 5–20 coins by how many you do (calls count too).${s.games.best ? ` Best: ${s.games.best}` : ''}`}</li>
        </ul>
        <div className="row"><button className="btn" onClick={start}>{t('Start', '开始')}</button><button className="btn ghost" onClick={() => { play('ui_tap', 0.4); close(); }}>{t('Not now', '先不了')}</button></div>
      </div>}

      {stage === 'play' && <>
        <div className="mg-hud">
          <div className="mg-time"><i style={{ width: `${(left / ROUND) * 100}%` }} /><span>{left}s</span></div>
          <b className="mg-score">{look.verb} {n}</b>
          <button className="btn ghost small" onClick={() => finish(true)}>{t('Stop', '结束')}</button>
        </div>
        <div className="mg-area" ref={area} onPointerMove={move} onPointerUp={upPtr} onPointerCancel={() => { drag.current = null; }}>
          <div className="mg-rail" />
          {G.things.map((it) => {
            const d = drag.current?.id === it.id && drag.current.moved ? drag.current : null, sh = it.shake && G.t < it.shake;
            const b = look.bins[it.bin];
            return <div key={it.id} className={`mg-thing${sel === it.id ? ' sel' : ''}${d ? ' drag' : ''}${sh ? ' shake' : ''}`}
              style={d ? { left: d.x, top: d.y } : { left: `calc((100% - 180px) * ${it.x / 100})` }} onPointerDown={(e) => down(e, it.id)}>
              {bug ? <><em>🐞</em><span>{it.face}</span></> : <><span className="mg-hanger" /><em>{it.face}</em><i className="mg-tag" style={{ background: b.color }}>{b.mark}</i></>}
            </div>;
          })}
          <div className={`mg-call${G.call ? ' on' : ''}${G.call?.said ? ' said' : ''}`}>
            <div className="mg-phone">{bug ? '💬' : '☎️'}</div>
            {G.call ? (G.call.said ? <span>{G.call.said}</span> : <><small>{look.ring}</small><b>{look.lines[G.call.line]}</b><button className="btn small" onClick={answer}>{look.answer}</button></>)
              : <small>{ZH ? `只接：${look.mine}` : `Only: ${look.mine}`}</small>}
          </div>
        </div>
        <div className="mg-bins">{look.bins.map((b, i) => (
          <button key={i} data-bin={i} className={`mg-bin${G.flash === i && G.t < G.flashUntil ? (G.flashOk ? ' ok' : ' no') : ''}${sel !== null ? ' ready' : ''}`} style={{ ['--c' as string]: b.color }}
            onClick={() => { if (sel !== null) drop(sel, i); }}><i>{b.mark}</i><b>{b.label}</b></button>))}
        </div>
      </>}

      {stage === 'done' && <div className="mg-start">
        <div className="mg-result">
          <Head id={GAME_HOST[s.company]} size={56} />
          <div className="mg-said">
            <b className="pix">{ZH ? `${look.verb} ${n} 件` : `${n} ${look.verb}`}</b>
            <span>{G.quit ? t('Ended early, so no coins this round. Come back any time.', '提前结束了，这局没有金币。随时可以再来。') : bug ? t('The bug board looks so much tidier. Thank you!', 'bug 看板清爽多了，谢谢你！') : t('The closet is back in order. Thank you!', '衣橱又整整齐齐了，谢谢你！')}</span>
          </div>
          {!!G.paid && <div className="reward"><img src={COIN} alt="" className="coin" /> +{G.paid}</div>}
        </div>
        <div className="row"><button className="btn" onClick={start}>{t('Play again', '再来一局')}</button><button className="btn ghost" onClick={() => { play('ui_tap', 0.4); close(); }}>{t('Back to the office', '回办公室')}</button></div>
      </div>}
    </div></div>
  );
}

// The first time the game unlocks, its coworker asks for a hand (design doc 4.5). Once only.
export function GameIntro({ s, play: go, later }: { s: Save; play: () => void; later: () => void }) {
  const look = LOOKS[s.company](), who = GAME_HOST[s.company];
  return (
    <div className="dim"><div className="card mg-intro">
      <Head id={who} size={64} />
      <div className="chat">{s.company === 'moonpuff'
        ? t('Got 3 minutes to help? The playtest bug reports are piling up and need sorting to the right teams.', '有空帮个忙吗？大概 3 分钟。试玩的 bug 单堆成山了，得分给对应的组。')
        : t('Got 3 minutes to help? The shoot samples are back and need to go home to their designers.', '有空帮个忙吗？大概 3 分钟。拍摄的样衣回来了，得还给各个设计师。')}</div>
      <div className="sub">{ZH ? `「${look.title}」解锁了。以后走到它的位置就能玩。` : `${look.title} is unlocked. Walk to its spot any time to play.`}</div>
      <div className="row"><button className="btn" onClick={go}>{t('Sure!', '好呀！')}</button><button className="btn ghost" onClick={later}>{t('Not now', '先不了')}</button></div>
    </div></div>
  );
}
