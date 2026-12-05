import { t } from './lang';
const A = `${import.meta.env.BASE_URL}assets/`;

// ---------------- "time's up" as a system notification, for when the game is in a background tab ----------------
// Off by default. Turning it on in Settings asks the browser for permission. A notification only shows when the
// player can't see the game (another tab or app is in front); when the game is in view, its own chime and card do it.
let on = false;
export const setNotifyOn = (v: boolean) => { on = v; };
export const canNotify = () => typeof window !== 'undefined' && 'Notification' in window;
export const notifyBlocked = () => canNotify() && Notification.permission === 'denied';
export async function askNotify(): Promise<boolean> {
  if (!canNotify()) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try { return (await Notification.requestPermission()) === 'granted'; } catch { return false; }
}
export function notify(title: string, body: string) {
  if (!on || !canNotify() || Notification.permission !== 'granted') return;
  if (!document.hidden && document.hasFocus()) return;
  try {
    const n = new Notification(title, { body, icon: `${A}heads/odette.png`, tag: 'corner-office-timer' });
    n.onclick = () => { window.focus(); n.close(); };
  } catch { /* some browsers only allow notifications from a service worker */ }
}
export const timesUp = (what: string) => notify(t("Time's up!", '时间到！'), what);
