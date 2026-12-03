# Corner Office background music, composed here and synthesised from scratch (no samples, no outside sources), so the
# tracks belong to the game outright. In the spirit of cosy farming-game soundtracks: plucked acoustic strings, a
# breathy flute, glockenspiel and music-box sparkles, soft string pads, and hardly any drums. Both loops share one small
# motif (5-3-5-6 of the scale).
#   office.mp3  "Morning Desk"  G major, 4/4, 108 bpm: light guitar picking, flute tune, a soft shaker, glock in the middle
#   home.mp3    "Lamp Light"    F major, 3/4 waltz, 80 bpm: a few harp notes, soft flute, music box
# Kept deliberately light: few notes at once, nothing deep or heavy, no drums, no pads.
# python3 tools/bgm.py [out_dir]
import sys, os, subprocess, wave, numpy as np
from scipy.signal import butter, lfilter, fftconvolve
SR = 44100
rng = np.random.default_rng(11)
mtof = lambda m: 440.0 * 2 ** ((m - 69) / 12)
def lp(x, fc, order=2): b, a = butter(order, fc / (SR / 2), 'low'); return lfilter(b, a, x)
def hp(x, fc, order=2): b, a = butter(order, fc / (SR / 2), 'high'); return lfilter(b, a, x)
def bp(x, lo, hi): b, a = butter(2, [lo / (SR / 2), min(hi, SR / 2 - 100) / (SR / 2)], 'band'); return lfilter(b, a, x)

# ---------------------------------------------------------------- instruments
def pluck(f, dur, v, bright=0.5, decay=0.996, ring=2.5):
  """A plucked string (Karplus-Strong): guitar, harp or pizzicato depending on brightness and how long it rings."""
  n0 = max(2, int(round(SR / f - 0.5)))
  n = int((dur + ring) * SR)
  x = np.zeros(n); x[:n0] = lp(rng.uniform(-1, 1, n0), 1500 + bright * 7000, 1)
  a = np.zeros(n0 + 2); a[0] = 1; a[n0] = -decay * 0.5; a[n0 + 1] = -decay * 0.5
  y = lfilter([1], a, x); y = lp(y, 1500 + bright * 6000, 1)
  t = np.arange(n) / SR
  y *= np.where(t < dur + 0.05, 1, np.exp(-(t - dur - 0.05) * (2.5 if ring > 1 else 12)))
  return y / (np.abs(y).max() + 1e-9) * v
def flute(f, dur, v):
  n = int((dur + 0.35) * SR); t = np.arange(n) / SR
  vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.25) / 0.3, 0, 1)
  ph = 2 * np.pi * f * np.cumsum(vib) / SR
  s = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph)
  breath = bp(rng.standard_normal(n), f * 0.8, f * 4) * 0.05
  e = np.minimum(1, t / 0.06) * np.where(t < dur, 1 - 0.12 * np.minimum(1, t / max(dur, .01)), np.exp(-(t - dur) * 14))
  chiff = np.exp(-t * 40) * bp(rng.standard_normal(n), 2000, 8000) * 0.15
  return (s + breath + chiff) * e * v
def glock(f, dur, v):
  n = int(2.2 * SR); t = np.arange(n) / SR
  return (np.sin(2 * np.pi * f * t) * np.exp(-t * 2.2) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 7)
          + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 14)) * v
def strings(f, dur, v):
  n = int((dur + 1.2) * SR); t = np.arange(n) / SR
  s = sum(np.sin(2 * np.pi * f * k * (1 + d) * t + rng.uniform(0, 6)) / k ** 1.3 for k in range(1, 9) for d in (-0.003, 0, 0.003)) / 3
  s = lp(s, 2500, 1) * (1 + 0.03 * np.sin(2 * np.pi * 5 * t))
  return s * np.minimum(1, t / 0.5) * np.where(t < dur, 1, np.exp(-(t - dur) * 3.5)) * v
def shaker(v):
  n = int(0.09 * SR); t = np.arange(n) / SR
  return hp(rng.standard_normal(n), 5000) * np.minimum(1, t / 0.015) * np.exp(-t * 45) * v
def soft_kick(v):
  n = int(0.3 * SR); t = np.arange(n) / SR
  f = 50 + 50 * np.exp(-t * 25); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 12) * v

# ---------------------------------------------------------------- mixer
class Mix:
  def __init__(s, bars, bpm, per_bar):
    s.beat = 60 / bpm; s.len = bars * per_bar * s.beat
    s.L = np.zeros(int((s.len + 5) * SR)); s.R = np.zeros_like(s.L); s.wL = np.zeros_like(s.L); s.wR = np.zeros_like(s.L)
  def add(s, sig, beat, pan=0.0, wet=0.3, human=0.008):
    i = int((beat * s.beat + rng.uniform(0, human)) * SR); j = min(len(s.L), i + len(sig)); sig = sig[:j - i]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    s.L[i:j] += sig * l; s.R[i:j] += sig * r; s.wL[i:j] += sig * l * wet; s.wR[i:j] += sig * r * wet
  def render(s, rev=2.0, rev_gain=0.06):
    n = int(rev * SR); t = np.arange(n) / SR; pre = np.zeros(int(0.025 * SR))
    irs = [np.concatenate([pre, lp(rng.standard_normal(n), 6000) * np.exp(-t * 6.9 / rev)]) for _ in range(2)]
    L = s.L + fftconvolve(s.wL, irs[0])[:len(s.L)] * rev_gain; R = s.R + fftconvolve(s.wR, irs[1])[:len(s.R)] * rev_gain
    N = int(s.len * SR); L[:len(L) - N] += L[N:]; R[:len(R) - N] += R[N:]     # fold the tail onto the start: a seamless loop
    out = np.stack([hp(L[:N], 110, 1), hp(R[:N], 110, 1)], 1); return out / np.abs(out).max() * 0.72   # light: no squashing, a little low cut

# ================================================================ OFFICE: "Morning Desk"
OCH = {   # bass, chord tones for the guitar
  'G': (43, [55, 59, 62, 67]), 'D/F#': (42, [57, 62, 66, 69]), 'Em7': (40, [55, 59, 62, 64]), 'Cadd9': (48, [55, 60, 62, 64]),
  'D': (38, [57, 62, 66, 69]), 'C': (48, [55, 60, 64, 67]), 'Am7': (45, [55, 57, 60, 64]), 'D7sus': (38, [57, 60, 62, 67]),
  'Em': (40, [55, 59, 64, 67]),
}
def office():
  A = ['G', 'D/F#', 'Em7', 'Cadd9', 'G', 'D', 'Cadd9', 'D']
  A2 = ['G', 'D/F#', 'Em7', 'Cadd9', 'G', 'D', 'Cadd9', 'G']
  B = ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am7', 'D7sus']
  A_m = [
    [(0, .5, 74), (.5, .5, 71), (1, .5, 74), (1.5, 1.5, 76), (3, 1, 74)],
    [(0, 1.5, 74), (1.5, .5, 72), (2, 1, 71), (3, 1, 69)],
    [(0, .5, 67), (.5, .5, 69), (1, 1, 71), (2, 1, 74), (3, 1, 71)],
    [(0, 3, 69), (3, .5, 67), (3.5, .5, 69)],
    [(0, .5, 74), (.5, .5, 71), (1, .5, 74), (1.5, 1.5, 79), (3, 1, 78)],
    [(0, 1.5, 76), (1.5, .5, 74), (2, 1, 74), (3, 1, 69)],
    [(0, 1, 76), (1, 1, 74), (2, 1, 72), (3, 1, 71)],
    [(0, 3, 69), (3, 1, 66)],
  ]
  A2_m = A_m[:7] + [[(0, 3.5, 67)]]
  B_m = [
    [(0, 1, 71), (1, 1, 74), (2, 2, 79)], [(0, 1.5, 76), (1.5, .5, 74), (2, 2, 72)],
    [(0, 1, 74), (1, 1, 71), (2, 1, 67), (3, 1, 71)], [(0, 3, 69), (3, 1, 74)],
    [(0, 1, 71), (1, 1, 74), (2, 1.5, 79), (3.5, .5, 81)], [(0, 2, 79), (2, 1, 76), (3, 1, 72)],
    [(0, 1, 72), (1, 1, 76), (2, 2, 74)], [(0, 2, 74), (2, 1, 72), (3, 1, 69)],
  ]
  chords, mel = A + A2 + B, A_m + A2_m + B_m
  m = Mix(len(chords), 108, 4)
  for bar, (c, notes) in enumerate(zip(chords, mel)):
    b0 = bar * 4; bass, tones = OCH[c]; inB = bar >= 16
    # fingerpicked guitar: alternating bass on the beat, chord tones rolling in between
    pat = {0: bass + 12, 1: tones[2], 3: tones[3] + 12, 4: (bass + 19 if bass + 19 < 64 else bass + 12), 5: tones[2], 7: tones[3] + 12}
    for e, nt in pat.items():
      low = e in (0, 4)
      m.add(pluck(mtof(nt), 0.4 * m.beat, 0.16 if low else 0.11, bright=0.6, decay=0.99, ring=0.5), b0 + e / 2, pan=-0.3 + 0.15 * (not low), wet=0.3)
    # pizzicato bass under it
    pb = bass - 12 if bass >= 43 else bass
    m.add(pluck(mtof(pb + 12), 0.4 * m.beat, 0.13, bright=0.25, decay=0.985, ring=0.3), b0, wet=0.1)
    # the tune: flute; in the B section a glockenspiel joins an octave up
    for st, du, nt in notes:
      m.add(flute(mtof(nt), du * m.beat * 0.9, 0.26), b0 + st, pan=0.15, wet=0.4, human=0.004)
      if inB: m.add(glock(mtof(nt + 12), du, 0.05), b0 + st, pan=0.35, wet=0.45)
    if not inB and bar % 2 == 0: m.add(glock(mtof(tones[3] + 12), 1, 0.07), b0 + 2.5, pan=0.4, wet=0.5)   # a little sparkle
    # shaker on the off-beats, a soft kick on 1 (only in the A sections)
    for e in (1, 3, 5, 7): m.add(shaker(0.025), b0 + e / 2, pan=0.45, wet=0.1)
  return m.render(1.3, 0.04)

# ================================================================ HOME: "Lamp Light"
HCH = {'F': (41, [57, 60, 65]), 'Dm': (38, [57, 62, 65]), 'Bb': (46, [58, 62, 65]), 'C': (48, [55, 60, 64]), 'Am': (45, [57, 60, 64]),
       'Gm': (43, [55, 58, 62]), 'F/C': (48, [57, 60, 65]), 'C7': (48, [55, 58, 64])}
def home():
  chords = ['F', 'F', 'Dm', 'Dm', 'Bb', 'C', 'F', 'C', 'F', 'Am', 'Bb', 'Gm', 'F/C', 'C', 'F', 'F',
            'Bb', 'C', 'Am', 'Dm', 'Gm', 'C', 'F', 'C7']
  mel = [
    [(0, 1, 72), (1, 1, 69), (2, 1, 72)], [(0, 3, 74)], [(0, 1, 77), (1, 1, 76), (2, 1, 74)], [(0, 3, 69)],
    [(0, 1, 70), (1, 1, 74), (2, 1, 77)], [(0, 2, 76), (2, 1, 72)], [(0, 1.5, 74), (1.5, .5, 72), (2, 1, 69)], [(0, 3, 67)],
    [(0, 1, 72), (1, 1, 69), (2, 1, 72)], [(0, 3, 76)], [(0, 1, 74), (1, 1, 72), (2, 1, 70)], [(0, 3, 67)],
    [(0, 1, 69), (1, 1, 72), (2, 1, 77)], [(0, 2, 76), (2, 1, 74)], [(0, 3, 72)], [],
    [(0, 1, 74), (1, 1, 77), (2, 1, 81)], [(0, 2, 79), (2, 1, 76)], [(0, 1, 72), (1, 1, 76), (2, 1, 72)], [(0, 3, 74)],
    [(0, 1, 70), (1, 1, 74), (2, 1, 70)], [(0, 2, 72), (2, 1, 67)], [(0, 1, 69), (1, 1, 65), (2, 1, 69)], [(0, 2, 67), (2, 1, 70)],
  ]
  m = Mix(len(chords), 80, 3)
  for bar, (c, notes) in enumerate(zip(chords, mel)):
    b0 = bar * 3; bass, tones = HCH[c]; second = bar >= 16
    # harp waltz: the bass on one, the chord rolling up and back down on two and three
    m.add(pluck(mtof(bass + 12), 0.8 * m.beat, 0.15, bright=0.45, decay=0.994, ring=1.0), b0, pan=-0.15, wet=0.35)
    for k, nt in enumerate([tones[1], tones[2] + 12 if tones[2] < 66 else tones[2]]):
      m.add(pluck(mtof(nt), 0.5 * m.beat, 0.1, bright=0.7, decay=0.994, ring=0.9), b0 + 1 + k, pan=-0.3 + 0.2 * k, wet=0.4)
    # flute tune (softer in the first half, a touch brighter in the second)
    for st, du, nt in notes:
      m.add(flute(mtof(nt), du * m.beat * 0.92, 0.2 if not second else 0.23), b0 + st, pan=0.15, wet=0.45, human=0.004)
    # music box sparkles every other bar, and whenever the tune rests
    if bar % 2 == 1 or not notes:
      for k, nt in enumerate(tones[::-1] if bar % 4 == 1 else tones):
        m.add(glock(mtof(nt + 24), 1, 0.035), b0 + 1 + k * 0.5, pan=0.4, wet=0.5)
  return m.render(1.8, 0.05)

def save(x, path):
  pcm = (x * 32767).astype('<i2'); w = wave.open(path + '.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()
  subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path + '.wav', '-b:a', '160k', path + '.mp3'], check=True)

if __name__ == '__main__':
  out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/bgm'; os.makedirs(out, exist_ok=True)
  save(office(), out + '/office'); save(home(), out + '/home'); print('ok')
