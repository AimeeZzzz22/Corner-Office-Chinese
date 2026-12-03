// The pet's card: how close you are (affection and its tiers) and today's care. Opened by tapping the pet, at the desk
// or at home.
import { t } from './lang';
import { useState } from 'react';
import { petName, petCall } from './Onboarding';
import { TIERS, tierOf, careToday, careUpdate, cleanName, PATS_A_DAY, CARE } from './pet';
import { PetCare } from './pet';

interface S { pet: string; petNick: string; petLove: number; petTierSeen: number; petCare: PetCare | null; pack: Record<string, number>; petToysSeen: string[] }
export default function PetCard({ s, up, close, heart, tap }: { s: S; up: (p: Partial<S>) => void; close: () => void; heart: () => void; tap: () => void }) {
  const [naming, setNaming] = useState(false);
  const tier = tierOf(s.petLove), next = TIERS[tier + 1], c = careToday(s.petCare);
  const from = TIERS[tier].at, pct = next ? Math.min(100, ((s.petLove - from) / (next.at - from)) * 100) : 100;
  const fresh = tier > s.petTierSeen;   // a tier reached since you last looked
  const doIt = (kind: 'water' | 'food' | 'clean' | 'pat') => { const u = careUpdate(s, kind); if (!u) return; tap(); up(u); heart(); };
  const acts = [
    { k: 'water' as const, icon: '💧', label: t('Water', '喂水'), done: c.water },
    { k: 'food' as const, icon: '🍚', label: t('Food', '喂粮'), done: c.food },
    { k: 'clean' as const, icon: '🧹', label: cleanName(s.pet), done: c.clean },
  ];
  return (
    <div className="pet-card card" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      <div className="pc-head">
        {naming ? <input className="pc-name-in" autoFocus maxLength={12} defaultValue={s.petNick} placeholder={petName(s.pet)}
            onBlur={(e) => { up({ petNick: e.target.value.trim() }); setNaming(false); }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setNaming(false); }} />
          : <button className="pc-name" title={t('Rename', '改名字')} onClick={() => { tap(); setNaming(true); }}><b>{petCall(s)}</b><i>✎</i></button>}
        {s.petNick.trim() && !naming && <span className="pc-kind">{petName(s.pet)}</span>}
        <span className="pc-tier">{TIERS[tier].name}</span>
        <button className="linkish" onClick={() => { if (fresh) up({ petTierSeen: tier }); close(); }}>✕</button></div>
      {fresh && <div className="pc-new">🎉 {t('New level: ', '好感升级：')}<b>{TIERS[tier].name}</b><br /><span>{t('Unlocked: ', '解锁了：')}{TIERS[tier].unlock}</span></div>}
      <div className="pc-bar"><i style={{ width: `${pct}%` }} /></div>
      <div className="pc-next">{next ? <>{t(`${next.at - s.petLove} more to `, `再 ${next.at - s.petLove} 点升到`)}<b>{next.name}</b>{t(': ', '：')}{next.unlock}</> : t('As close as can be ❤️', '已经是最亲密的啦 ❤️')}</div>
      <div className="pc-sub">{t('Today', '今天的照顾')}</div>
      <div className="pc-acts">
        {acts.map((a) => <button key={a.k} className={`pc-act${a.done ? ' done' : ''}`} disabled={a.done} onClick={() => doIt(a.k)}>
          <span className="ic">{a.done ? '✓' : a.icon}</span><span>{a.label}</span><small>{a.done ? t('Done today', '今天做过啦') : `+${CARE[a.k]}`}</small></button>)}
        <button className={`pc-act${tier < 1 ? ' locked' : c.pats >= PATS_A_DAY ? ' done' : ''}`} disabled={tier < 1 || c.pats >= PATS_A_DAY} onClick={() => doIt('pat')}>
          <span className="ic">{tier < 1 ? '🔒' : '🤚'}</span><span>{t('Pat', '摸摸')}</span>
          <small>{tier < 1 ? TIERS[1].name + t(' unlocks', '解锁') : `${c.pats}/${PATS_A_DAY}`}</small></button>
      </div>
      <div className="pc-sub">{t('Levels', '好感等级')}</div>
      <ol className="pc-tiers">{TIERS.map((x, i) => <li key={i} className={i <= tier ? 'on' : ''}><b>{x.name}</b><span>{x.unlock || t('Where it all starts', '一切的开始')}</span></li>)}</ol>
      <small className="pc-foot">{t('Toys put beside your pet at the desk make it happy too (the first time each one).', '在工位把玩具放到宠物旁边，它也会很开心（每件第一次放时）。')}</small>
    </div>
  );
}
