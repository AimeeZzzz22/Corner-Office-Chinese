// Background music: two loops made for the game (tools/bgm.py). "Morning Desk" at the office, "Lamp Light" at home.
// Changing place cross-fades from one to the other. Browsers only start audio after a click or key press, so nothing
// plays until the player's first interaction.
type Track = 'office' | 'home';
const FULL = 0.55;                      // the loudest the music gets (the slider scales within this)
const els: Partial<Record<Track, HTMLAudioElement>> = {};
let want: Track | null = null, vol = 0.6, unlocked = false, timer: number | null = null;

function el(name: Track) {
  let a = els[name];
  if (!a) { a = new Audio(`${import.meta.env.BASE_URL}assets/bgm/${name}.mp3`); a.loop = true; a.volume = 0; a.preload = 'auto'; els[name] = a; }
  return a;
}
function step() {
  let busy = false;
  for (const name of ['office', 'home'] as Track[]) {
    const target = unlocked && want === name ? vol * FULL : 0;
    const a = name === want ? el(name) : els[name]; if (!a) continue;
    if (target > 0 && a.paused) void a.play().catch(() => {});
    const d = target - a.volume, v = Math.abs(d) < 0.012 ? target : a.volume + Math.sign(d) * 0.012;   // about a second and a half to fade
    a.volume = Math.max(0, Math.min(1, v));
    if (a.volume === 0 && target === 0 && !a.paused) a.pause();
    if (a.volume !== target) busy = true;
  }
  if (!busy && timer !== null) { clearInterval(timer); timer = null; }
}
function kick() { if (timer === null) timer = window.setInterval(step, 30); step(); }

/** Which loop should play (null for silence), whether music is on, and its volume 0-1. Safe to call on every render. */
export function setMusic(track: Track | null, on: boolean, volume: number) {
  const w = on ? track : null;
  if (w === want && volume === vol) return;
  want = w; vol = volume; kick();
}
if (typeof window !== 'undefined') {
  const unlock = () => { unlocked = true; kick(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
}
