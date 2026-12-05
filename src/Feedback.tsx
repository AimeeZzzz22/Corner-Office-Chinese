import { useState } from 'react';
import { COMPANIES } from './data';
import { ZH, t } from './lang';
import { Save, importSave } from './state';
import { Head } from './ui';
import { play } from './sfx';
import { track } from './analytics';

// ---------------- for the demo's testers: a version line, a feedback box, a copy of the save, and one evening question ----------------
export const VERSION = `demo 0.9 · ${typeof __BUILD__ === 'string' ? __BUILD__ : 'dev'}`;
// Paste the questionnaire link here once it exists (a Google Form or Tally link); then a button opens it.
export const FEEDBACK_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfA3VThk6FDdIPDpx2bsx_SZyLYtFNmtu_lO2m5tBQ5DSav0Q/viewform';

const dayKey = (d = new Date()) => d.toDateString();
export const dayNo = (s: Save) => (s.day1 ? Math.max(1, Math.round((new Date(dayKey()).getTime() - new Date(s.day1).getTime()) / 864e5) + 1) : 1);
const ANSWERS = () => [t('Yes', '有'), t('A little', '有一点'), t('Not really', '没有')];

// the little block of facts that goes with any feedback, so it's clear what they played
const facts = (s: Save) => [
  `${t('Version', '版本')}: ${VERSION}`, `${t('Day', '第几天')}: ${dayNo(s)}`, `${t('Company', '公司')}: ${COMPANIES[s.company].name}`,
  `${t('Language', '语言')}: ${ZH ? '中文' : 'English'}`, `${t('Orders done', '完成的工作单')}: ${s.history.filter((h) => h.finished).length}`,
  `${t('Screen', '屏幕')}: ${window.innerWidth}×${window.innerHeight}`,
].join('\n');
const checkinLines = (s: Save) => s.checkins.slice(-7).map((c) => `${c.day}: ${c.a === null ? t('skipped', '跳过') : ANSWERS()[c.a]}${c.note ? ` · ${c.note}` : ''}`).join('\n');

async function copy(text: string) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }

// Settings → Feedback: write anything, then copy it (with the facts) to send to whoever invited you
export function FeedbackBox({ s, close }: { s: Save; close: () => void }) {
  const [text, setText] = useState(''); const [done, setDone] = useState<'' | 'copied' | 'manual'>('');
  const all = `${text.trim() || t('(no message)', '（没有写内容）')}\n\n— ${facts(s)}${s.checkins.length ? `\n\n${t('Evening answers', '每晚的小问题')}:\n${checkinLines(s)}` : ''}`;
  return (
    <div className="dim" onClick={close}><div className="card panel fb-panel" onClick={(e) => e.stopPropagation()}>
      <div className="h1 pix">{t('Feedback', '反馈')}</div>
      <p className="sub">{t('Anything helps: what was confusing, where you got stuck, what you liked, a bug. Write it the way you would say it to a friend.', '想说什么都可以：哪里看不懂、哪里卡住了、哪里喜欢、遇到的 bug。像跟朋友说话一样写就好。')}</p>
      <textarea className="field fb-text" rows={6} maxLength={2000} autoFocus value={text} onChange={(e) => setText(e.target.value)}
        placeholder={t('e.g. On day 2 I didn\'t know where the orders were…', '比如：第二天我找不到工作单在哪里……')} />
      <div className="fb-facts"><b>{t('Sent along with it', '会一起附上')}</b><pre>{facts(s)}</pre></div>
      {done === 'copied' && <div className="fb-ok">{t('Copied! Paste it into a message to the person who invited you to test.', '已复制！粘贴到消息里，发给邀请你测试的人就好。')}</div>}
      {done === 'manual' && <textarea className="field fb-text" rows={4} readOnly value={all} onFocus={(e) => e.currentTarget.select()} />}
      <div className="between foot">
        <button className="btn ghost" onClick={close}>{t('Close', '关闭')}</button>
        <div className="fb-btns">
          {FEEDBACK_URL && <a className="btn ghost" href={FEEDBACK_URL} target="_blank" rel="noreferrer">{t('Open the questionnaire', '打开问卷')}</a>}
          <button className="btn primary" onClick={async () => { play('ui_tap', 0.4); setDone((await copy(all)) ? 'copied' : 'manual'); track('feedback_copied', { length: text.trim().length }); }}>{t('Copy feedback', '复制反馈')}</button>
        </div>
      </div>
    </div></div>
  );
}

// Settings → Copy my save: the whole save as text, so a bug can be replayed exactly
export async function copySave(s: Save) { return copy(JSON.stringify({ version: VERSION, lang: ZH ? 'zh' : 'en', save: s })); }

// the evening question: once a day, back home after a day with some focus. Answering is optional, skipping is fine.
export const askTonight = (s: Save) => s.phase === 'house' && s.guide < 0 && !s.checkins.some((c) => c.day === dayKey())
  && s.history.some((h) => dayKey(new Date(h.at)) === dayKey());
export function DailyAsk({ s, answer }: { s: Save; answer: (a: 0 | 1 | 2 | null, note: string) => void }) {
  const [a, setA] = useState<0 | 1 | 2 | null>(null); const [note, setNote] = useState('');
  const host = COMPANIES[s.company].host;
  return (
    <div className="dim"><div className="card panel ask-panel">
      <div className="ask-top"><Head id={host} size={44} /><div><b>{t("Today's little question", '今天的小问题')}</b><span className="sub">{t('For the demo test · optional', '测试用 · 可以跳过')}</span></div></div>
      <div className="ask-q pix">{t('Was there a moment today when it felt like it was keeping you company?', '今天有没有哪一刻，觉得它在陪着你？')}</div>
      <div className="ask-opts">{ANSWERS().map((x, i) => <button key={i} className={a === i ? 'chip on' : 'chip'} onClick={() => { play('ui_tap', 0.4); setA(i as 0 | 1 | 2); }}>{x}</button>)}</div>
      <textarea className="field" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Want to say a bit more? (optional)', '想多说一句吗？（可选）')} />
      <div className="between foot">
        <button className="btn ghost" onClick={() => answer(null, '')}>{t('Skip', '跳过')}</button>
        <button className="btn primary" disabled={a === null && !note.trim()} onClick={() => { play('heart_pop', 0.4); answer(a, note.trim()); }}>{t('Done', '好了')}</button>
      </div>
    </div></div>
  );
}

// asked once, right after the offer letter (or once later, for saves from before this existed)
export function AnalyticsAsk({ s, answer }: { s: Save; answer: (yes: boolean) => void }) {
  const host = COMPANIES[s.company].host;
  return (
    <div className="dim"><div className="card panel ask-panel">
      <div className="ask-top"><Head id={host} size={44} /><div><b>{t('This is a test version', '这是测试版')}</b><span className="sub">{t('One question before you start', '开始前问你一件事')}</span></div></div>
      <div className="ask-q pix">{t('Can the game record how you use it, so I can see where people get stuck?', '可以让游戏记录你是怎么玩的吗？这样我能看出大家在哪里卡住。')}</div>
      <ul className="ask-list">
        <li>{t('Records: your clicks and the screens you see, without your name.', '会记录：你的点击和看到的画面，不带你的名字。')}</li>
        <li>{t("Never records: your name, or anything you write about your real life.", '不会记录：你的名字，以及你写下的任何现实里的事。')}</li>
        <li>{t('You can turn it off any time in Settings.', '随时可以在「设置」里关掉。')}</li>
      </ul>
      <div className="between foot">
        <button className="btn ghost" onClick={() => answer(false)}>{t('No thanks', '不用了')}</button>
        <button className="btn primary" onClick={() => { play('ui_tap', 0.4); answer(true); }}>{t('Sure, happy to help', '好，帮你一下')}</button>
      </div>
    </div></div>
  );
}

// Settings → Import a save: paste what "Copy my save" gave you (on another computer or browser), check, then load it
export function ImportBox({ close }: { close: () => void }) {
  const [text, setText] = useState(''); const [sure, setSure] = useState(false); const [bad, setBad] = useState(false);
  const go = () => { if (!importSave(text)) { setBad(true); setSure(false); return; } track('save_imported', {}); location.reload(); };
  return (
    <div className="dim" onClick={close}><div className="card panel fb-panel" onClick={(e) => e.stopPropagation()}>
      <div className="h1 pix">{t('Import a save', '导入存档')}</div>
      <p className="sub">{t('Paste a save you copied with "Copy my save" (from another computer or browser). It replaces the progress here.', '把用「复制存档」复制的内容粘贴进来（比如从另一台电脑或另一个浏览器），会替换掉这里现在的进度。')}</p>
      <textarea className="field fb-text" rows={6} autoFocus value={text} onChange={(e) => { setText(e.target.value); setBad(false); setSure(false); }} placeholder={t('Paste the save here', '在这里粘贴存档')} />
      {bad && <div className="fb-bad">{t("That doesn't look like a Corner Office save. Copy it again and paste the whole thing.", '这看起来不是 Corner Office 的存档。重新复制一次，把全部内容粘贴进来。')}</div>}
      {sure && <div className="fb-bad">{t('Your current progress here will be replaced. Press again to load the save.', '这里现在的进度会被替换掉。再点一次就导入。')}</div>}
      <div className="between foot">
        <button className="btn ghost" onClick={close}>{t('Cancel', '取消')}</button>
        <button className="btn primary" disabled={!text.trim()} onClick={() => { play('ui_tap', 0.4); if (sure) go(); else setSure(true); }}>{sure ? t('Replace and load', '替换并导入') : t('Load this save', '导入这个存档')}</button>
      </div>
    </div></div>
  );
}
