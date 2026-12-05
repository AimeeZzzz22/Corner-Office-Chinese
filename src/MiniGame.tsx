// The first mini-game (design doc 4.5), built to the November design screens (assets/edited/minigames/mini1_*):
// Closet Rush at Stitchlight, Bug Triage at Moonpuff. One game, two looks.
// Four screens: the invite (a coworker asks for a hand), how to play, the game, the thank-you.
// Garments hang on a rail (bug reports wait in a list); each wears a tag (red circle, blue square, green triangle):
// drag it to the crate (team) with the same tag, or tap it and then tap the crate. A wrong one just goes back.
// Now and then the phone rings (a chat ping at Moonpuff): answer only your own line. No lives, no game over.
import { useEffect, useRef, useState } from 'react';
import { CompanyId, CoworkerId, COWORKERS } from './data';
import { Save } from './state';
import { phoneBuzz, play } from './sfx';
import { ZH, t } from './lang';
import { Head } from './ui';

const ROUND = 120;          // seconds in a round
const A = `${import.meta.env.BASE_URL}assets/`;
export const gamePay = (n: number) => (n < 10 ? 5 : n < 20 ? 10 : n < 30 ? 15 : 20);   // design doc 4.5: by how many were sorted
export const gameUnlocked = (s: Save) => s.history.some((h) => h.finished && h.mins > 1);   // after the first real order (the 1-minute practice doesn't count)
export const GAME_HOST: Record<CompanyId, CoworkerId> = { stitchlight: 'camille', moonpuff: 'sam' };

const TAGS = ['circle', 'square', 'triangle'] as const;   // red, blue, green
const GARMENTS = 9;                                        // in mini/garments.png
const HOOKS = [240, 376, 512, 648, 784, 920];              // where garments hang on the rail (stage px of 1280 x 720)
const BUG_ROWS = 4;
type Look = { title: string; offer: string; done: string; rule1: string; rule2: string; bins: string[]; mine: string; others: string[]; ring: string; answer: string; yes: string; no: string; bugs?: string[][] };
const LOOKS: Record<CompanyId, () => Look> = {
  stitchlight: () => ({
    title: t('Closet Rush', '样衣间大作战'),
    offer: t('Shoot day is chaos. Got 3 minutes to help sort the sample closet?', '拍摄日乱成一团。有 3 分钟帮忙整理样衣间吗？'),
    done: t('Closet sorted!', '样衣间整理好了!'),
    rule1: t('Drag each garment to the designer crate with the same tag.', '把每件衣服拖到标签相同的设计师箱子里。'),
    rule2: t("Only pick up the phone when it's the PR line.", '只有公关专线响时才接电话。'),
    bins: [t('Maison Vela', '薇拉之家'), t('Atelier Rue', '街角工坊'), t('Juniper & Co', '杜松与伙伴')],
    mine: t('PR line', '公关专线'), others: [t('Accounts', '财务部'), t('Front desk', '前台')],
    ring: t('Ringing:', '来电：'), answer: t('Answer', '接听'),
    yes: t('Thanks, I’ll pass it on!', '好的，我转告她！'), no: t('Not my line. Back to it!', '不是我的线，继续～'),
  }),
  moonpuff: () => ({
    title: t('Bug Triage', 'Bug 分拣'),
    offer: t('New build just landed. Got 3 minutes to help sort the bug reports?', '新版本刚出炉。有 3 分钟帮忙分拣 bug 报告吗？'),
    done: t('Build triaged!', '版本分拣完成!'),
    rule1: t('Drag each bug report to the team with the same tag.', '把每份 bug 报告拖到标签相同的小组。'),
    rule2: t("Only answer the ping when it's your channel.", '只有你的频道提醒时才回复。'),
    bins: [t('Art team', '美术组'), t('Code team', '程序组'), t('Sound team', '音效组')],
    mine: t('#playtest', '#试玩'), others: [t('#random', '#闲聊'), t('#lunch', '#午饭')],
    ring: '', answer: t('Reply', '回复'),
    yes: t('Thanks! On it.', '收到，马上看！'), no: t('Not my channel. Back to it!', '不是我的频道，继续～'),
    bugs: [
      [t('Slime sprite flickers on level 3', '第 3 关史莱姆贴图闪烁'), t('Pause menu text overlaps the button', '暂停菜单文字和按钮重叠'), t('Hero looks blurry when zoomed', '放大时主角贴图糊了'), t('Leaves clip through the fence', '树叶穿过了栅栏'), t('Shadow points the wrong way', '影子朝向反了')],
      [t('Player clips through cloud platform', '角色会穿过云朵平台'), t("Save file won't load", '存档读不出来'), t('Score goes negative', '分数变成负数'), t('Fell out of the map', '掉出地图了'), t('Jump button does nothing', '跳跃键没反应')],
      [t('Jump sound plays twice', '跳跃音效播放了两次'), t('Music cuts out on level 2', '第 2 关音乐突然停了'), t('Footsteps are too loud', '脚步声太响'), t('Coins make no sound', '捡金币没有声音'), t('Rain is too quiet', '雨声听不见')],
    ],
  }),
};
const PINGS = () => ({
  mine: [t('Rio: can you check build 0.4?', '里奥：能帮忙看看 0.4 版本吗？'), t('Ada: the new level is up, have a look?', '艾达：新关卡上传了，看一眼？')],
  others: [t('Kofi: who took my cloud mug?', '科菲：谁拿了我的云朵杯？'), t('Mei: pizza in the kitchen!', '小美：厨房有披萨！')],
});

type Item = { id: number; tag: number; face: number; text?: string; code?: number };
type Call = { mine: boolean; ch: string; who: string; until: number; said?: string };
type Stage = 'offer' | 'howto' | 'play' | 'done';

const Tag = ({ k, big }: { k: number; big?: boolean }) => <i className={`mg2-tag ${TAGS[k]}${big ? ' big' : ''}`} />;
const pct = (x: number, y: number, w?: number, h?: number): React.CSSProperties => ({ left: `${(x / 1280) * 100}%`, top: `${(y / 720) * 100}%`, ...(w ? { width: `${(w / 1280) * 100}%` } : {}), ...(h ? { height: `${(h / 720) * 100}%` } : {}) });
const Garment = ({ face }: { face: number }) => <span className="mg2-garment" style={{ backgroundImage: `url(${A}mini/garments.png)`, backgroundPosition: `${(face / (GARMENTS - 1)) * 100}% 0` }} />;

// first: the one-time invite when the game unlocks (Play hands over to the real game, opened straight at its rules)
export default function MiniGame({ s, up, close, first, onPlay, start = 'offer' }: { s: Save; up: (p: Partial<Save>) => void; close: () => void; first?: boolean; onPlay?: () => void; start?: 'offer' | 'howto' }) {
  const bug = s.company === 'moonpuff', look = LOOKS[s.company](), host = COWORKERS[GAME_HOST[s.company]];
  const [stage, setStage] = useState<Stage>(start);
  const [paused, setPaused] = useState(false);
  const [, tick] = useState(0);
  const fresh = () => ({ slots: [] as (Item | null)[], wait: [] as number[], id: 1, code: 230, t: 0, score: 0, per: [0, 0, 0], rang: 0, got: 0, call: null as Call | null, nextCall: 9, bump: -1, bumpOk: true, bumpUntil: 0, shake: 0, shakeUntil: 0, paid: 0, quit: false, best: 0 });
  const g = useRef(fresh());
  const [sel, setSel] = useState<number | null>(null);            // a tapped item (its slot)
  const [drag, setDrag] = useState<{ slot: number; x: number; y: number; moved: boolean; over: number } | null>(null);
  const dragRef = useRef(drag); dragRef.current = drag;
  const scene = useRef<HTMLDivElement>(null);
  const n = bug ? BUG_ROWS : HOOKS.length;
  const seen = () => (s.games.intro ? {} : { intro: true });     // the first-time invite counts as seen once it's answered

  const newItem = (G: ReturnType<typeof fresh>): Item => {
    const tag = Math.floor(Math.random() * 3);
    if (bug) { const shown = new Set(G.slots.map((x) => x?.text)), pool = look.bugs![tag].filter((x) => !shown.has(x)); return { id: G.id++, tag, face: 0, text: pool[Math.floor(Math.random() * pool.length)], code: G.code++ }; }
    return { id: G.id++, tag, face: Math.floor(Math.random() * GARMENTS) };
  };
  const begin = () => {
    play('order_start', 0.5); const G = fresh(); g.current = G;
    G.slots = Array.from({ length: n }, (_, i) => (i % 2 === 0 || bug ? newItem(G) : null)); G.wait = Array.from({ length: n }, (_, i) => 0.5 + i * 0.4);
    setSel(null); setDrag(null); setPaused(false); setStage('play'); up({ games: { ...s.games, ...seen() } });
  };
  const finish = (quit: boolean) => {
    const G = g.current, coins = quit ? 0 : gamePay(G.score);
    G.paid = coins; G.quit = quit; G.best = Math.max(s.games.best, quit ? 0 : G.score);
    up({ coins: s.coins + coins, games: { ...s.games, ...seen(), plays: s.games.plays + (quit ? 0 : 1), best: G.best } });
    if (coins) { play('order_finished', 0.5); setTimeout(() => play('coins_many', 0.5), 350); }
    setPaused(false); setStage('done');
  };

  // the game clock: refill empty hooks (rows), ring the phone now and then
  useEffect(() => {
    if (stage !== 'play' || paused) return;
    let raf = 0, last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const G = g.current; G.t += dt;
      G.slots.forEach((it, i) => { if (!it) { G.wait[i] -= dt; if (G.wait[i] <= 0) G.slots[i] = newItem(G); } });
      G.nextCall -= dt;
      if (!G.call && G.nextCall <= 0) {
        const mine = Math.random() < 0.55, p = PINGS(), k = Math.floor(Math.random() * 2), ch = mine ? look.mine : look.others[k];
        G.call = { mine, ch, who: bug ? (mine ? p.mine : p.others)[k] : ch, until: G.t + 5 };
        if (mine) G.rang++;
        if (bug) play('heart_pop', 0.4); else phoneBuzz();
      }
      if (G.call && G.t > G.call.until) { G.call = null; G.nextCall = 10 + Math.random() * 8; }
      if (G.t >= ROUND) { finish(false); return; }
      tick((x) => x + 1);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, paused]);

  const drop = (slot: number, bin: number) => {
    const G = g.current, it = G.slots[slot]; setSel(null); if (!it) return;
    G.bump = bin; G.bumpUntil = G.t + 0.35;
    if (it.tag === bin) { G.score++; G.per[bin]++; G.bumpOk = true; G.slots[slot] = null; G.wait[slot] = 0.5 + Math.random() * 1.1 - Math.min(0.4, G.t / ROUND * 0.4); play('coin', 0.35); }
    else { G.bumpOk = false; G.shake = slot; G.shakeUntil = G.t + 0.45; play('ui_tap', 0.3); }   // a wrong crate: it just goes back
  };
  const answer = () => {
    const G = g.current, c = G.call; if (!c || c.said) return;
    if (c.mine) { G.got++; c.said = look.yes; play('coin', 0.45); } else c.said = look.no;
    c.until = G.t + 1.4;
  };

  // dragging: the item follows the pointer; let go over a crate (team) to drop it there
  const toStage = (e: { clientX: number; clientY: number }) => { const r = scene.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 1280, y: ((e.clientY - r.top) / r.height) * 720 }; };
  const down = (e: React.PointerEvent, slot: number) => { if (paused) return; e.preventDefault(); const p = toStage(e); setDrag({ slot, ...p, moved: false, over: -1 }); };
  useEffect(() => {
    if (!drag) return;
    const sx = drag.x, sy = drag.y;
    const move = (e: PointerEvent) => { const p = toStage(e), el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-bin]') as HTMLElement | null;
      setDrag((d) => d && { ...d, ...p, over: el ? Number(el.dataset.bin) : -1, moved: d.moved || Math.hypot(p.x - sx, p.y - sy) > 8 }); };
    const upP = (e: PointerEvent) => {
      const d = dragRef.current; setDrag(null); if (!d) return;
      if (!d.moved) { setSel((v) => (v === d.slot ? null : d.slot)); return; }   // a tap picks it up; tap a crate to drop it
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-bin]') as HTMLElement | null;
      if (el) drop(d.slot, Number(el.dataset.bin));
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', upP, { once: true });
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', upP); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag?.slot, drag === null]);

  const G = g.current, left = Math.max(0, Math.ceil(ROUND - G.t));
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const over = drag?.moved ? drag.over : -1;
  const tap = () => play('ui_tap', 0.4);
  const name = s.name || t('Juniper', '朱妮');

  return (
    <div className={`mg2-wrap ${bug ? 'mg2-moon' : 'mg2-stitch'}`}>
      <div className="mg2" ref={scene}>
        <img className="mg2-bg" src={`${A}mini/${bug ? 'bugroom' : 'closet'}.png`} alt="" draggable={false} />

        {/* the game itself (also shown, dimmed, behind the invite, the rules and the thank-you) */}
        {!bug && <>
          {HOOKS.map((x, i) => { const it = G.slots[i], dragging = drag?.slot === i && drag.moved; if (!it) return null;
            return <button key={it.id} className={`mg2-hang${sel === i ? ' sel' : ''}${dragging ? ' lifted' : ''}${G.shake === i && G.t < G.shakeUntil ? ' shake' : ''}`} style={pct(x - 40, 196, 80, 150)}
              onPointerDown={(e) => down(e, i)} aria-label={look.bins[it.tag]}><Garment face={it.face} /><span className="mg2-string" /><Tag k={it.tag} /></button>; })}
          {[88, 424, 760].map((x, i) => (
            <button key={i} data-bin={i} className={`mg2-crate${over === i ? ' over' : ''}${sel !== null ? ' ready' : ''}${G.bump === i && G.t < G.bumpUntil ? (G.bumpOk ? ' ok' : ' no') : ''}`}
              style={pct(x - 8, 462, 244, 214)} onClick={() => { if (sel !== null) drop(sel, i); }}>
              <span className="mg2-label"><Tag k={i} big />{look.bins[i]}</span></button>))}
          <div className={`mg2-caller${G.call ? ' on' : ''}`} style={pct(1060, 262, 200, 74)}>
            {G.call ? (G.call.said ? <b>{G.call.said}</b> : <><small>{look.ring}</small><b>{G.call.who}</b></>) : <><small>{t('Only answer:', '只接：')}</small><b>{look.mine}</b></>}
          </div>
          {G.call && !G.call.said && <span className="mg2-rings" style={pct(1090, 332, 160, 70)} />}
          <button className={`mg2-answer${G.call && !G.call.said ? ' on' : ''}`} style={pct(1090, 616, 140, 46)} onClick={answer} disabled={!G.call || !!G.call.said}>{look.answer}</button>
        </>}

        {bug && <div className="mg2-app" style={pct(176, 120, 932, 420)}>
          <div className="mg2-titlebar"><i /><i /><i /><span>{t('Bugboard', 'Bug 看板')}</span></div>
          <div className="mg2-appbody">
            <div className="mg2-side"><b>moonpuff / cloud-hop</b><span className="on">{t('Issues', '问题')}</span><span>{t('Builds', '版本')}</span><span>{t('Wiki', '文档')}</span></div>
            <div className="mg2-main">
              <b className="mg2-h">{t('New bug reports', '新的 bug 报告')}</b>
              <div className="mg2-rows">{G.slots.map((it, i) => { const dragging = drag?.slot === i && drag.moved;
                return it ? <button key={it.id} className={`mg2-row${sel === i ? ' sel' : ''}${dragging ? ' lifted' : ''}${G.shake === i && G.t < G.shakeUntil ? ' shake' : ''}`} onPointerDown={(e) => down(e, i)}>
                  <Tag k={it.tag} /><em>#{it.code}</em><span>{it.text}</span></button> : <div key={`e${i}`} className="mg2-row empty" />; })}</div>
              <div className="mg2-teams">{look.bins.map((b, i) => (
                <button key={i} data-bin={i} className={`mg2-team${over === i ? ' over' : ''}${sel !== null ? ' ready' : ''}${G.bump === i && G.t < G.bumpUntil ? (G.bumpOk ? ' ok' : ' no') : ''}`} onClick={() => { if (sel !== null) drop(sel, i); }}>
                  <span><Tag k={i} big /><b>{b}</b><em>{G.per[i]}</em></span><i /></button>))}</div>
            </div>
          </div>
          {G.call && <div className={`mg2-ping${G.call.said ? ' said' : ''}`}>
            {G.call.said ? <span>{G.call.said}</span> : <><div><i className={G.call.mine ? 'mine' : ''} /><b>{G.call.ch}</b></div><span>{G.call.who}</span>
              <button onClick={answer}>{look.answer}</button></>}
          </div>}
        </div>}

        {/* the item being dragged */}
        {drag?.moved && G.slots[drag.slot] && (bug
          ? <div className="mg2-row ghost" style={pct(drag.x - 170, drag.y - 20, 370)}><Tag k={G.slots[drag.slot]!.tag} /><em>#{G.slots[drag.slot]!.code}</em><span>{G.slots[drag.slot]!.text}</span></div>
          : <div className="mg2-hang ghost" style={pct(drag.x - 40, drag.y - 50, 80, 150)}><Garment face={G.slots[drag.slot]!.face} /><span className="mg2-string" /><Tag k={G.slots[drag.slot]!.tag} /></div>)}

        {/* the top bar */}
        <div className="mg2-pill mg2-title pix" style={pct(24, 20, 300, 56)}>{look.title}</div>
        <div className="mg2-hud" style={pct(996, 20, 260, 56)}>
          <span className="mg2-pill">{ZH ? `已分拣 ${G.score}` : `Sorted ${G.score}`}</span>
          <span className="mg2-pill">{clock}</span>
          <button className="mg2-pill" disabled={stage !== 'play'} onClick={() => { tap(); setPaused(true); }}>{t('Pause', '暂停')}</button>
        </div>

        {stage !== 'play' && <div className="mg2-shade" />}
        {stage === 'play' && paused && <div className="mg2-shade" />}

        {stage === 'offer' && <div className="mg2-card offer" style={pct(290, 170, 700, 380)}>
          <span className="mg2-chip">{t('Break time', '休息时间')}</span>
          <div className="mg2-host"><Head id={host.id} size={56} /><div><b>{host.name}</b><span>{look.offer}</span></div></div>
          <div className="mg2-big pix">{look.title}</div>
          <div className="mg2-meta">{t('About 3 minutes · earns 5 to 20 coins · totally optional', '大约 3 分钟 · 可得 5 到 20 金币 · 完全自愿')}</div>
          <div className="mg2-note">{ZH ? `${name}的下一张工单会等着。` : `${name}'s next work order will wait.`}</div>
          <div className="mg2-btns"><button className="mg2-btn" onClick={() => { tap(); up({ games: { ...s.games, ...seen() } }); close(); }}>{t('Not now', '现在不了')}</button>
            <button className="mg2-btn primary" onClick={() => { tap(); if (first && onPlay) onPlay(); else setStage('howto'); }}>{t('Play', '开始玩')}</button></div>
        </div>}

        {stage === 'howto' && <div className="mg2-card howto" style={pct(220, 110, 840, 500)}>
          <div className="mg2-big sm pix">{ZH ? `${look.title}玩法` : `How to play ${look.title}`}</div>
          <div className="mg2-rule"><em>1</em>{look.rule1}</div>
          <div className="mg2-examples">{[0, 1, 2].map((i) => (
            <div key={i} className="mg2-ex">
              <div className="mg2-ex-top">{bug ? <span className="mg2-doc"><i /><i /><i /></span> : <Garment face={[0, 2, 4][i]} />}<Tag k={i} /></div>
              <span className="mg2-arrow">↓</span>
              <span className="mg2-exbin"><Tag k={i} />{look.bins[i]}</span>
            </div>))}</div>
          <div className="mg2-rule"><em>2</em>{look.rule2}</div>
          <div className="mg2-lines"><span className="yes">{ZH ? `${bug ? '回复' : '接听'}：${look.mine}` : `${bug ? 'Reply' : 'Answer'}: ${look.mine}`}</span><span>{ZH ? `忽略：${look.others[0]}` : `Ignore: ${look.others[0]}`}</span></div>
          <div className="mg2-small">{t('No lives, no game over. A wrong one just goes back. You can also tap an item, then tap where it goes.', '没有生命值，也不会游戏结束。放错的会自己回去。也可以先点一下，再点要放的地方。')}</div>
          <div className="mg2-btns end"><button className="mg2-btn primary" onClick={begin}>{t('Start', '开始')}</button></div>
        </div>}

        {stage === 'play' && paused && <div className="mg2-card pause" style={pct(440, 230, 400, 230)}>
          <div className="mg2-big sm pix">{t('Paused', '暂停中')}</div>
          <div className="mg2-small">{t('Ending now means no coins for this round.', '现在结束的话，这一局没有金币。')}</div>
          <div className="mg2-btns"><button className="mg2-btn" onClick={() => { tap(); finish(true); }}>{t('End the round', '结束这局')}</button>
            <button className="mg2-btn primary" onClick={() => { tap(); setPaused(false); }}>{t('Keep going', '继续')}</button></div>
        </div>}

        {stage === 'done' && <div className="mg2-card done" style={pct(300, 120, 680, 500)}>
          <div className="mg2-host"><Head id={host.id} size={56} /><div><b>{host.name}</b><span>{G.quit ? t('No worries, come back any time!', '没关系，随时再来！') : t('Thank you! That was a huge help.', '谢谢你！帮了大忙。')}</span></div></div>
          <div className="mg2-big pix">{G.quit ? t('That’s it for now', '这局先到这里') : look.done}</div>
          <div className="mg2-stats">
            <div><span>{t('Sorted', '已分拣')}</span><b>{G.score}</b></div>
            <div><span>{bug ? t('Pings answered', '回复消息') : t('Calls answered', '接听电话')}</span><b>{ZH ? `${G.rang} 次中 ${G.got} 次` : `${G.got} of ${G.rang}`}</b></div>
            <div><span>{t('Best score', '最高分')}</span><b>{G.best}</b></div>
          </div>
          <div className="mg2-coins">{G.paid ? <><img src={`${A}coin.png`} alt="" />{ZH ? `+${G.paid} 金币` : `+${G.paid} coins`}</> : <span>{t('Ended early: no coins this round.', '提前结束：这局没有金币。')}</span>}</div>
          <div className="mg2-btns"><button className="mg2-btn" onClick={begin}>{t('Play again', '再玩一次')}</button>
            <button className="mg2-btn primary" onClick={() => { tap(); close(); }}>{t('Back to work', '回去工作')}</button></div>
        </div>}
      </div>
    </div>
  );
}
