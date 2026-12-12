// A tiny level-drawing kit: levels are drawn with calls (ground from x to x at a height, a pool of ink, a ledge...)
// and come out as the text grid the game reads (top row first). y = 0 is the bottom row.
export function page(w, h) {
  const g = Array.from({ length: h }, () => new Array(w).fill(" "));
  const set = (x, y, ch) => {
    if (x >= 0 && x < w && y >= 0 && y < h) g[y][x] = ch;
  };
  const api = {
    w,
    h,
    /** solid ground from x0 to x1 (exclusive) up to height `top` (the surface you stand on is at y = top). */
    ground(x0, x1, top, ch = "#") {
      for (let x = x0; x < x1; x++) for (let y = 0; y < top; y++) set(x, y, ch);
      return api;
    },
    /** a block of cells: x0..x1, y0..y1 exclusive */
    block(x0, y0, x1, y1, ch = "#") {
      for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) set(x, y, ch);
      return api;
    },
    clear(x0, y0, x1, y1) {
      return api.block(x0, y0, x1, y1, " ");
    },
    /** an ink pool: a pit whose bottom `depth` rows are ink */
    ink(x0, x1, depth = 2) {
      for (let x = x0; x < x1; x++) for (let y = 0; y < g.length; y++) if (y < depth) set(x, y, "w");
      return api;
    },
    /** a one-way ledge you can jump up through */
    ledge(x0, x1, y) {
      for (let x = x0; x < x1; x++) set(x, y, "=");
      return api;
    },
    at(x, y, ch) {
      set(x, y, ch);
      return api;
    },
    row(x0, x1, y, ch) {
      for (let x = x0; x < x1; x++) set(x, y, ch);
      return api;
    },
    /** glimmers along an arc from (x0, y0) to (x1, y1), rising by `lift` in the middle */
    arc(x0, y0, x1, y1, n, lift = 2) {
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0.5 : i / (n - 1);
        set(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * lift), "g");
      }
      return api;
    },
    draft(x0, x1, y0, y1) {
      return api.block(x0, y0, x1, y1, "^");
    },
    rows() {
      return g.map((r) => r.join("")).reverse();
    },
  };
  return api;
}
