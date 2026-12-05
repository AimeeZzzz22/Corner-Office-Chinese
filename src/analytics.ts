import posthog from 'posthog-js';
import { ZH } from './lang';
import { VERSION } from './Feedback';

// ---------------- playtest analytics (PostHog), only for players who say yes ----------------
// Nothing is sent until the player agrees (Settings, or the one-time question after orientation). What is sent:
// anonymous clicks and screen changes, a screen recording of the game's panels (the pixel map is a canvas and isn't
// recorded), and a few named moments below. What never leaves: the player's name and anything they write about their
// real life. Those are masked in recordings, every text box is masked, and the named moments carry only counts and
// choices, never typed text. The project key is a public write-only key (it can't read anything back).
const KEY = 'phc_CrRpJ9EeJx544Pa9Zan47qbvrweeeCUqfqfe8GvfXPpm';
const HOST = 'https://us.i.posthog.com';

let ready = false, hide: string[] = [];
// words that must never show in a recording: the player's name and their real-life notes
export const privateWords = (words: string[]) => { hide = [...new Set(words.map((w) => w.trim()).filter((w) => w.length >= 2))].sort((a, b) => b.length - a.length); };
const scrub = (text: string) => { let out = text; for (const w of hide) if (out.includes(w)) out = out.split(w).join('•'.repeat(Math.min(6, w.length))); return out; };

export function startAnalytics(consent: boolean | null, props: Record<string, string | number>) {
  if (!ready && !consent) return;   // without a yes, PostHog isn't even loaded: no request leaves the browser
  if (!ready) {
    try {
      posthog.init(KEY, {
        api_host: HOST, person_profiles: 'identified_only', opt_out_capturing_by_default: true, persistence: 'localStorage',
        capture_pageview: true, autocapture: true,
        session_recording: {
          maskAllInputs: true,
          // the real-life sticky notes, the feedback box and the evening note are hidden whole
          blockSelector: '.real-note, .real-box, .split-doing, .rv-real, .real-chips, .fb-panel textarea, .ask-panel textarea, .pc-what',
          maskTextFn: (text: string) => scrub(text),
        },
      });
      ready = true;
    } catch { return; }
  }
  posthog.register({ ...props, lang: ZH ? 'zh' : 'en', version: VERSION });
  if (consent) posthog.opt_in_capturing(); else posthog.opt_out_capturing();
}

// a named moment, with plain properties only (counts, ids, choices; never typed text)
export function track(event: string, props: Record<string, string | number | boolean | null> = {}) {
  if (!ready) return;
  try { if (!posthog.has_opted_out_capturing()) posthog.capture(event, props); } catch { /* never let analytics break the game */ }
}
export const setTrackProps = (props: Record<string, string | number>) => { if (ready) try { posthog.register(props); } catch { /* ignore */ } };
