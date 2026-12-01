/**
 * A small force-directed layout in the spirit of Obsidian's graph view: groups
 * repel each other, people are tethered to their group, nodes never overlap, and
 * everything eases to rest. Positions are percentages of the canvas; the forces
 * work in pixels so spacing looks right at any size.
 */
export type SimKind = "hub" | "person" | "faculty";

export type SimNode = {
  id: string;
  kind: SimKind;
  /** percent of canvas width / height */
  x: number;
  y: number;
  vx: number;
  vy: number;
  pinned: boolean;
  /** where faculty drift back to (percent) */
  homeX?: number;
  homeY?: number;
  /** how firmly it is drawn back home (default 0.02) */
  homeK?: number;
  /** collision radius in px at full scale (defaults by kind) */
  r?: number;
};

export type SimLink = { a: string; b: string; len: number; k: number };

export class ForceSim {
  nodes: SimNode[];
  byId = new Map<string, SimNode>();
  links: SimLink[];
  alpha = 1;
  alphaTarget = 0;
  w = 900;
  h = 450;
  /** 1 on the full map; smaller on the little overview map */
  scale = 1;

  constructor(nodes: SimNode[], links: SimLink[], scale = 1) {
    this.nodes = nodes;
    this.links = links;
    this.scale = scale;
    nodes.forEach(n => this.byId.set(n.id, n));
  }

  reheat(a = 0.4) {
    this.alpha = Math.max(this.alpha, a);
  }

  get settled() {
    return this.alpha < 0.004 && this.alphaTarget === 0;
  }

  radius(n: SimNode) {
    const r = n.r ?? (n.kind === "hub" ? 34 : n.kind === "faculty" ? 36 : 30);
    return r * this.scale;
  }

  /** One step. */
  tick() {
    const { w, h, nodes, scale: s } = this;
    this.alpha += (this.alphaTarget - this.alpha) * 0.018;
    const a = this.alpha;
    const N = nodes.length;
    const px = new Float64Array(N);
    const py = new Float64Array(N);
    const fx = new Float64Array(N);
    const fy = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      px[i] = (nodes[i].x * w) / 100;
      py[i] = (nodes[i].y * h) / 100;
    }

    // gravity: hubs toward the middle, faculty back to their row
    for (let i = 0; i < N; i++) {
      const n = nodes[i];
      if (n.homeX !== undefined && n.homeY !== undefined) {
        const k = n.homeK ?? 0.02;
        fx[i] += ((n.homeX * w) / 100 - px[i]) * k * a;
        fy[i] += ((n.homeY * h) / 100 - py[i]) * k * a;
      } else {
        const g = n.kind === "hub" ? 0.02 : 0.006;
        fx[i] += (w / 2 - px[i]) * g * a;
        fy[i] += (h * 0.46 - py[i]) * g * a;
      }
    }

    // repulsion, stronger between groups than between people
    const reach = 520 * s;
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        let dx = px[i] - px[j];
        let dy = py[i] - py[j];
        let d2 = dx * dx + dy * dy;
        if (d2 > reach * reach) continue;
        if (d2 < 1) {
          dx = (Math.random() - 0.5) * 2;
          dy = (Math.random() - 0.5) * 2;
          d2 = dx * dx + dy * dy + 1;
        }
        const d = Math.sqrt(d2);
        const qi = nodes[i].kind === "hub" ? 9 : 1;
        const qj = nodes[j].kind === "hub" ? 9 : 1;
        const f = ((4200 * s * s * qi * qj) / (d2 + 400 * s * s)) * a;
        fx[i] += (dx / d) * f;
        fy[i] += (dy / d) * f;
        fx[j] -= (dx / d) * f;
        fy[j] -= (dy / d) * f;
      }
    }

    // springs
    for (const l of this.links) {
      const A = this.byId.get(l.a);
      const B = this.byId.get(l.b);
      if (!A || !B) continue;
      const i = nodes.indexOf(A);
      const j = nodes.indexOf(B);
      const dx = px[j] - px[i];
      const dy = py[j] - py[i];
      const d = Math.hypot(dx, dy) || 1;
      const f = (d - l.len * s) * l.k * a;
      fx[i] += (dx / d) * f;
      fy[i] += (dy / d) * f;
      fx[j] -= (dx / d) * f;
      fy[j] -= (dy / d) * f;
    }

    // integrate
    for (let i = 0; i < N; i++) {
      const n = nodes[i];
      if (n.pinned) {
        n.vx = 0;
        n.vy = 0;
        continue;
      }
      n.vx = (n.vx + fx[i]) * 0.6;
      n.vy = (n.vy + fy[i]) * 0.6;
      px[i] += n.vx;
      py[i] += n.vy;
    }

    // no overlaps: push apart anything closer than their radii
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const dx = px[i] - px[j];
          const dy = py[i] - py[j];
          const min = this.radius(nodes[i]) + this.radius(nodes[j]);
          if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
          const d = Math.hypot(dx, dy) || 0.01;
          if (d >= min) continue;
          const push = ((min - d) / d) * 0.5 * 0.7;
          const ix = nodes[i].pinned ? 0 : 1;
          const jx = nodes[j].pinned ? 0 : 1;
          const tot = ix + jx || 1;
          px[i] += ((dx * push * 2 * ix) / tot);
          py[i] += ((dy * push * 2 * ix) / tot);
          px[j] -= ((dx * push * 2 * jx) / tot);
          py[j] -= ((dy * push * 2 * jx) / tot);
        }
      }
    }

    // keep inside the canvas, leaving room for the name under each node
    const padX = 34 * s;
    const padTop = 30 * s;
    const padBottom = 52 * s;
    for (let i = 0; i < N; i++) {
      const n = nodes[i];
      if (n.pinned) continue;
      px[i] = Math.max(padX, Math.min(w - padX, px[i]));
      py[i] = Math.max(padTop, Math.min(h - padBottom, py[i]));
      n.x = (px[i] / w) * 100;
      n.y = (py[i] / h) * 100;
    }
  }
}
