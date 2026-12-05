// The pet-care atlas (tools/draw_pet_care.py): one picture plus where each piece sits in it. Loaded once.
type R = Record<string, [number, number, number, number]>;
const A = `${import.meta.env.BASE_URL}assets/`;
let img: HTMLImageElement | null = null, rects: R | null = null, asked = false;
export function careArt() {
  if (!asked) { asked = true; img = new Image(); img.src = `${A}pet/care.png`; fetch(`${A}pet/care.json`).then((r) => r.json()).then((j: R) => { rects = j; }).catch(() => { asked = false; }); }
  return img && img.complete && rects ? { img, rects } : null;
}
/** draw one piece at (x, y) in art pixels, k screen px per art px */
export function drawCare(x: CanvasRenderingContext2D, name: string, ax: number, ay: number, k: number) {
  const a = careArt(), r = a?.rects[name]; if (!a || !r) return;
  x.drawImage(a.img, r[0], r[1], r[2], r[3], Math.round(ax * k), Math.round(ay * k), r[2] * k, r[3] * k);
}
