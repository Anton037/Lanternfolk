// Grid lookups for combat queries and obstacle-aware movement.
import { clamp } from "./util.js";

export const SpatialHash = class {
    constructor(halfW, halfH, cellSize = 2.5) {
      this.cell = cellSize;
      this.ox = -halfW - 2;
      this.oy = -halfH - 2;
      this.cols = Math.ceil((2 * halfW + 4) / cellSize);
      this.rows = Math.ceil((2 * halfH + 4) / cellSize);
      let cells = this.cols * this.rows;
      this.start = new Int32Array(cells + 1);
      this.count = new Int32Array(cells);
      this.items = [];
      this.cellOf = new Int32Array(0);
      this.list = null;
      this.maxR = 1;
    }
    _cell(x, y) {
      let col = clamp(Math.floor((x - this.ox) / this.cell), 0, this.cols - 1);
      return clamp(Math.floor((y - this.oy) / this.cell), 0, this.rows - 1) * this.cols + col;
    }
    build(list) {
      this.list = list;
      let len = list.length;
      if (this.cellOf.length < len) {
        this.cellOf = new Int32Array(Math.max(len, this.cellOf.length * 2, 64));
      }
      this.count.fill(0);
      let maxR = 0.5;
      for (let k = 0; k < len; k++) {
        let item = list[k],
          cell = this._cell(item.x, item.y);
        this.cellOf[k] = cell;
        this.count[cell]++;
        if (item.r > maxR) {
          maxR = item.r;
        }
      }
      this.maxR = maxR;
      let offset = 0;
      for (let k = 0; k < this.count.length; k++) {
        this.start[k] = offset;
        offset += this.count[k];
      }
      this.start[this.count.length] = offset;
      let fill = this.count;
      fill.fill(0);
      this.items.length = len;
      for (let k = 0; k < len; k++) {
        let cell = this.cellOf[k];
        this.items[this.start[cell] + fill[cell]++] = list[k];
      }
    }
    query(x, y, rad, visit) {
      let reach = rad + this.maxR,
        col0 = clamp(Math.floor((x - reach - this.ox) / this.cell), 0, this.cols - 1),
        col1 = clamp(Math.floor((x + reach - this.ox) / this.cell), 0, this.cols - 1),
        row0 = clamp(Math.floor((y - reach - this.oy) / this.cell), 0, this.rows - 1),
        row1 = clamp(Math.floor((y + reach - this.oy) / this.cell), 0, this.rows - 1);
      for (let row = row0; row <= row1; row++)
        for (let col = col0; col <= col1; col++) {
          let cell = row * this.cols + col;
          for (let k = this.start[cell], end = this.start[cell + 1]; k < end; k++) if (visit(this.items[k])) return;
        }
    }
  },
  FlowField = class {
    constructor(arena) {
      this.a = arena;
      this.cs = 1;
      this.cols = Math.ceil(arena.W * 2);
      this.rows = Math.ceil(arena.H * 2);
      let cells = this.cols * this.rows;
      this.block = new Uint8Array(cells);
      this.dist = new Int32Array(cells);
      this.dx = new Float32Array(cells);
      this.dy = new Float32Array(cells);
      this.queue = new Int32Array(cells);
      this.rebuildObstacles();
    }
    rebuildObstacles() {
      const arena = this.a;
      this.target = -1;
      for (let row = 0; row < this.rows; row++)
        for (let col = 0; col < this.cols; col++) {
          let x = -arena.W + (col + 0.5) * this.cs,
            y = -arena.H + (row + 0.5) * this.cs;
          this.block[row * this.cols + col] = arena.blocked(x, y, 0.55) ? 1 : 0;
        }
    }
    idx(x, y) {
      let col = clamp(Math.floor((x + this.a.W) / this.cs), 0, this.cols - 1);
      return clamp(Math.floor((y + this.a.H) / this.cs), 0, this.rows - 1) * this.cols + col;
    }
    update(x, y) {
      let goal = this.idx(x, y);
      if (goal === this.target) return;
      this.target = goal;
      let { cols, rows, dist, block, queue } = this;
      dist.fill(1 << 30);
      let head = 0,
        tail = 0;
      for (dist[goal] = 0, queue[tail++] = goal; head < tail;) {
        let cell = queue[head++],
          col = cell % cols,
          row = (cell / cols) | 0,
          nd = dist[cell] + 1,
          nb;
        if (col > 0 && !block[(nb = cell - 1)] && dist[nb] > nd) {
          dist[nb] = nd;
          queue[tail++] = nb;
        }
        if (col < cols - 1 && !block[(nb = cell + 1)] && dist[nb] > nd) {
          dist[nb] = nd;
          queue[tail++] = nb;
        }
        if (row > 0 && !block[(nb = cell - cols)] && dist[nb] > nd) {
          dist[nb] = nd;
          queue[tail++] = nb;
        }
        if (row < rows - 1 && !block[(nb = cell + cols)] && dist[nb] > nd) {
          dist[nb] = nd;
          queue[tail++] = nb;
        }
      }
      for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
          let cell = row * cols + col,
            best = dist[cell],
            bestX = 0,
            bestY = 0;
          for (let oy = -1; oy <= 1; oy++)
            for (let ox = -1; ox <= 1; ox++) {
              if (!ox && !oy) continue;
              let nc = col + ox,
                nr = row + oy;
              if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
              let ncell = nr * cols + nc;
              if (!(ox && oy && (block[row * cols + nc] || block[nr * cols + col]))) {
                if (dist[ncell] < best) {
                  best = dist[ncell];
                  bestX = ox;
                  bestY = oy;
                }
              }
            }
          let len = Math.hypot(bestX, bestY) || 1;
          this.dx[cell] = bestX / len;
          this.dy[cell] = bestY / len;
        }
    }
  };
