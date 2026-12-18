// Find a logo's main colour with a canvas, so invoices can be accented with it.
// Works for local files (blob:/data:) and for same-origin or CORS-enabled
// images; resolves null when the image can't be read or has no clear colour.

const toHex = (r, g, b) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

function hsl(r, g, b) {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const s = max === min ? 0 : l > 0.5 ? (max - min) / (2 - max - min) : (max - min) / (max + min);
  return { s, l };
}

// Darken until white text / a white page can sit next to it comfortably.
function readable([r, g, b]) {
  let rgb = [r, g, b];
  for (let i = 0; i < 8; i++) {
    const [R, G, B] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    const lum = 0.2126 * R + 0.7152 * G + 0.0722 * B;
    if (lum < 0.32) break;
    rgb = rgb.map((v) => v * 0.85);
  }
  return rgb;
}

export function sampleBrandColor(src) {
  return new Promise((resolve) => {
    if (!src || typeof window === "undefined") return resolve(null);
    const img = new Image();
    if (!/^(blob|data):/.test(src)) img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const size = 48;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const buckets = new Map();
        for (let i = 0; i < data.length; i += 4) {
          const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
          if (a < 200) continue;
          const { s, l } = hsl(r, g, b);
          if (s < 0.25 || l < 0.12 || l > 0.9) continue; // skip greys, near-black, near-white
          const key = `${r >> 4},${g >> 4},${b >> 4}`;
          const bk = buckets.get(key) || { n: 0, w: 0, r: 0, g: 0, b: 0 };
          bk.n += 1;
          bk.w += s;
          bk.r += r;
          bk.g += g;
          bk.b += b;
          buckets.set(key, bk);
        }
        let best = null;
        buckets.forEach((bk) => {
          if (!best || bk.w > best.w) best = bk;
        });
        if (!best || best.n < 6) return resolve(null);
        resolve(toHex(...readable([best.r / best.n, best.g / best.n, best.b / best.n])));
      } catch {
        resolve(null); // tainted canvas (no CORS) or decode problem
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
