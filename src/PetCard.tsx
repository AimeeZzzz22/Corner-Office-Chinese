// The pet's card: how close you are (affection and its tiers) and today's care. Opened by tapping the pet, at the desk
// or at home. Laid out like a little pet-shop profile: the pet on its cushion on the left; on the right its name, a
// "friendship road" of the five tiers, and today's care as pixel tiles that get a paw stamp once done.
import { t, ZH } from './lang';
import { useState } from 'react';
import { petName, petCall, PetSprite } from './Onboarding';
import { TIERS, tierOf, careToday, careUpdate, cleanName, PATS_A_DAY, CARE } from './pet';
import { PetCare } from './pet';

const A = `${import.meta.env.BASE_URL}assets/`;
// pet/ui.png: 0 water, 1 food, 2 scoop, 3 bedding, 4 pond, 5 pat, 6 lock, 7 paw
const Icon = ({ i, size = 40 }: { i: number; size?: number }) => (
  <span className="pi" aria-hidden="true" style={{ width: size, height: size, backgroundImage: `url(${A}pet/ui.png)`, backgroundSize: `${size * 8}px ${size}px`, backgroundPosition: `${-i * size}px 0` }} />
);
const cleanIcon = (pet: string) => (/cat|fox|corgi/.test(pet) ? 2 : /hamster|bunny/.test(pet) ? 3 : 4);
// a soft backdrop that suits the animal
const backdrop = (pet: string) => (/frog|duck/.test(pet) ? '#dcefe4' : /bunny|hamster/.test(pet) ? '#f8e6ee' : /fox|corgi/.test(pet) ? '#fbe8d4' : '#efe6f7');

interface S { pet: string; petNick: string; petLove: number; petTierSeen: number; petCare: PetCare | null; pack: Record<string, number>; petToysSeen: string[] }
export default function PetCard({ s, up, close, heart, tap }: { s: S; up: (p: Partial<S>) => void; close: () => void; heart: () => void; tap: () => void }) {
  const [naming, setNaming] = useState(false);
  const tier = tierOf(s.petLove), next = TIERS[tier + 1], c = careToday(s.petCare);
  const [look, setLook] = useState<number | null>(null);   // a stop on the road the player tapped to read about
  const from = TIERS[tier].at, pct = next ? Math.min(100, ((s.petLove - from) / (next.at - from)) * 100) : 100;
  const fresh = tier > s.petTierSeen;   // a tier reached since you last looked
  const doIt = (kind: 'water' | 'food' | 'clean' | 'pat') => { const u = careUpdate(s, kind); if (!u) return; tap(); up(u); heart(); };
  const shut = () => { if (fresh) up({ petTierSeen: tier }); close(); };
  const acts = [
    { k: 'water' as const, icon: 0, label: t('Water', '喂水'), done: c.water },
    { k: 'food' as const, icon: 1, label: t('Food', '喂粮'), done: c.food },
    { k: 'clean' as const, icon: cleanIcon(s.pet), label: cleanName(s.pet), done: c.clean },
  ];
  const patLocked = tier < 1, patDone = c.pats >= PATS_A_DAY;
  const shown = look ?? (next ? tier + 1 : tier);
  return (
    <div className="pet-card card" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      <button className="pc-close" aria-label={t('Close', '关闭')} onClick={shut}>✕</button>
      <div className="pc-left" style={{ background: backdrop(s.pet) }}>
        <span className="pc-tier-badge">{TIERS[tier].name}</span>
        <div className="pc-stage"><PetSprite pet={s.pet} scale={5} /><i className="pc-cushion" /></div>
        <div className="pc-love"><img src={`${A}heart.png`} alt="" /><b>{s.petLove}</b><span>{t('affection', '好感')}</span></div>
      </div>
      <div className="pc-right">
        <div className="pc-head">
          {naming ? <input className="pc-name-in" autoFocus maxLength={12} defaultValue={s.petNick} placeholder={petName(s.pet)}
              onBlur={(e) => { up({ petNick: e.target.value.trim() }); setNaming(false); }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setNaming(false); }} />
            : <button className="pc-name pix" title={t('Rename', '改名字')} onClick={() => { tap(); setNaming(true); }}><b>{petCall(s)}</b><i>✎</i></button>}
          {s.petNick.trim() && !naming && <span className="pc-kind">{petName(s.pet)}</span>}
        </div>
        {fresh && <div className="pc-new"><Icon i={7} size={24} /><span>{t('New level: ', '好感升级：')}<b>{TIERS[tier].name}</b>{TIERS[tier].unlock ? <>{t(' · Unlocked: ', ' · 解锁了：')}{TIERS[tier].unlock}</> : null}</span></div>}

        <div className="pc-road" role="list" aria-label={t('Friendship levels', '好感等级')}>
          <div className="pc-road-line"><i style={{ width: `${((tier + pct / 100) / (TIERS.length - 1)) * 100}%` }} /></div>
          {TIERS.map((x, i) => (
            <button key={i} role="listitem" className={`pc-stop${i <= tier ? ' on' : ''}${i === tier ? ' here' : ''}${i === shown ? ' shown' : ''}`} onClick={() => { tap(); setLook(i); }}
              aria-label={`${x.name}${x.unlock ? `: ${x.unlock}` : ''}`}>
              <img src={`${A}${i <= tier ? 'heart' : 'heart_empty'}.png`} alt="" /><span>{x.name}</span></button>))}
        </div>
        <div className="pc-next">
          {shown > tier
            ? <>{ZH ? `再 ${TIERS[shown].at - s.petLove} 点到「${TIERS[shown].name}」` : `${TIERS[shown].at - s.petLove} more to "${TIERS[shown].name}"`}{TIERS[shown].unlock ? <><br /><small>{t('Unlocks: ', '解锁：')}{TIERS[shown].unlock}</small></> : null}</>
            : shown === tier && !next ? t('As close as can be', '已经是最亲密的啦')
            : <>{ZH ? `「${TIERS[shown].name}」` : `"${TIERS[shown].name}"`}{t(' · reached', ' · 已达成')}{TIERS[shown].unlock ? <><br /><small>{TIERS[shown].unlock}</small></> : <><br /><small>{t('Where it all starts', '一切的开始')}</small></>}</>}
        </div>

        <div className="pc-sub">{t("Today's care", '今天的照顾')}</div>
        <div className="pc-acts">
          {acts.map((a) => <button key={a.k} className={`pc-act${a.done ? ' done' : ''}`} disabled={a.done} onClick={() => doIt(a.k)}>
            <Icon i={a.icon} /><span className="lb">{a.label}</span><small>{a.done ? t('Done today', '今天做过啦') : `+${CARE[a.k]}`}</small>
            {a.done && <span className="pc-stamp"><Icon i={7} size={28} /></span>}</button>)}
          <button className={`pc-act${patLocked ? ' locked' : patDone ? ' done' : ''}`} disabled={patLocked || patDone} onClick={() => doIt('pat')}>
            <Icon i={patLocked ? 6 : 5} /><span className="lb">{t('Pat', '摸摸')}</span>
            <small>{patLocked ? t('Not yet', '还没解锁') : `${c.pats}/${PATS_A_DAY}`}</small>
            {patDone && !patLocked && <span className="pc-stamp"><Icon i={7} size={28} /></span>}</button>
        </div>
        <small className="pc-foot">{t('Put a toy beside your pet at the desk: the first time for each toy makes it extra happy.', '在工位把玩具放到宠物旁边：每件玩具第一次放，它都会特别开心。')}</small>
      </div>
    </div>
  );
}
