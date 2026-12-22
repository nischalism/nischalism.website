/* hairline kernel sha256:346b48bdef2cdfafd5343eba01494255cf75f9c078e6fcd1aafc62bab62980a1 */
/*
 * HL: everything a figure may call. Read this index; the code under it is the
 * package's src/core, unchanged, and a figure should not need to read it.
 *
 * Every figure is drawn in a 400 × 320 viewBox. World space is x/y on the
 * ground and z up. Plates are filled with the ground colour and painted back
 * to front, so a nearer one covers a farther one: append in that order. At
 * the default camera, Cam(45, 0.5, S), +x runs down to the right and +y down
 * to the left, so the corner with the largest x and y is nearest the viewer:
 * append by ascending x + y, from the far corner (smallest x and y) to it.
 *
 * Camera
 *   Cam(azDeg, k, S)                       a camera: azimuth in degrees, k = sin(elevation) (0.5 is the 2:1 view), S = scale
 *   fit(C, points, cx, cy)                 centres the box of [x, y, z] points on (cx, cy); call it once, before proj
 *                                          it only centres, it never scales: choose S by trying values, with the most extreme pose in points.
 *                                          The six figures use S 1.42 to 2.12; the boxes they fit come out 230 to 310 wide and 180 to 245 tall
 *   proj(C)                                returns P(x, y, z), which gives [sx, sy]
 *   unproj(C, sx, sy, z)                   the world [x, y] under a screen point, on the plane at height z
 *   facing(C)                              returns front(sample): whether a ring sample faces the camera
 * Rounded solids
 *   rrect(u0, v0, u1, v1, r, n)            a rounded rectangle, as a ring of samples {u, v, nu, nv}
 *   circ(R, n)                             a circle, as a ring
 *   rings(x0, y0, x1, y1, r, b)            [ring, inner]: a rounded footprint and its crease ring, inset by b
 *                                          r, the corner radius, is cut to half the shorter side. b, the crease's inset in world units
 *                                          (0.6 to 2.2 in the figures), must stay under half the shorter side or the crease turns inside out
 *   prism(P, front, ring, inner, z0, z1)   {sil, crease}: a solid standing from z0 to z1, as two path strings
 *   ringAt(P, ring, z)                     the ring's points, projected at height z
 *   run(ring, keep)                        the one cyclic run of samples that pass keep
 *   hull(points)                           the convex hull of screen points
 *   extremes(P, ring)                      [left, right, nearest] samples: where dashed drops fall from
 *   fillet(points, radii, n)               rounds every vertex of a closed polygon; returns the new points
 *                                          radii is an array, one radius per vertex, each cut to half its shorter edge; a single number gives NaN.
 *                                          n is the steps round each corner, default 4: each vertex becomes n + 1 points
 *   ghost(P, front, ring, z0, depth)       a reflection's path {d, y0, y1}; reflect() draws it for you
 * Paths and numbers
 *   poly(points)                           a closed path string
 *   open(points)                           an open polyline string
 *   seg(a, b)                              one segment between two screen points [sx, sy], as its own subpath; project world points with P first
 *   clamp(v, a, b)
 *   lerp(a, b, t)
 *   rad(deg)
 *   r2(n)                                  two decimals
 * The continuous clock: one spring per moving number
 *   spring(x, opts)                        at rest on x; write .t to retarget; opts {k, c, m, eps}, default k 100, c 18, m 1
 *   stepS(sp, dt)                          advances by dt seconds; returns whether it is still moving
 * The discrete clock: a 700ms tween on (.32, .72, 0, 1)
 *   tween(v, dur)                          at rest on v; dur defaults to 700 (ms)
 *   tset(tw, to, now, delay)               retargets from where it is, after delay ms: the stagger
 *                                          the same target again does nothing, so calling it on every pointer move is safe
 *   tval(tw, now)                          its value at now
 *   tdone(tw, now)                         whether it has landed
 *   bezier(x1, y1, x2, y2)                 a CSS cubic-bezier, as a function of progress
 *   EASE_LIFT                              the lift curve itself
 *   reducedMotion()                        true when the reader asked for less motion; springs and tweens already land at once
 *   setReducedMotion(on)                   the loop's business, not a figure's
 * Drawing
 *   mk(tag, attrs, parent)                 one svg element: the only way a figure makes a node
 *   solid(parent)                          {g, sil, cr}: a group holding a silhouette path and a crease path
 *   put(solid, paths)                      writes prism()'s {sil, crease} into solid()'s {sil, cr}: sil into sil, crease into cr
 *   flatDot(parent, C, r, cls)             a dot lying on the ground plane; cls is "dot", "dot m" or "dot off"
 *   place(el, point)                       moves a dot or a circle to [sx, sy]
 *   reflect(svg, parent, P, front, ring, z0, depth)   a fading mirror under a solid
 *   fade(svg, y0, y1, a0)                  a vertical fade, as a mask; returns the value for a mask attribute
 * Life
 *   register(stage, tick)                  joins the one frame loop; tick(dt in seconds, now in ms) returns true to ask for another frame; gives {wake, unregister}
 *   pointer(stage, handlers)               {move(point), down(point), leave()}, points in viewBox units; returns its disposer
 *   disposer()                             {add, on, dispose}: collects tear-down, so destroy is bag.dispose
 * The bench's business, not a figure's
 *   css(lightDark)
 *   inject(root)
 *   tour(stage, stops, onStop)             an unseen pointer that walks the stops, [x, y] in viewBox units or null to leave, and gives way to a real one; onStop(i) on each arrival; returns {stop}
 *   LAP                                    the default stops: a diamond around the centre, then a leave
 *
 * Classes, on path, polygon, ellipse and line. They are the whole palette; a
 * figure sets no colour, width or fill of its own.
 *     (none)   filled with the ground colour, medium stroke
 *     sil      the silhouette's stroke        hi    the bright stroke: the only highlight
 *     lo       the dim stroke                 nf    no fill        fo   fill only, no stroke
 *     dash     a dashed guide
 *     dot      a bright dot                   dot m   a medium dot     dot off   a dim dot
 */
var HL = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // packages/hairline/src/core/kernel.ts
  var kernel_exports = {};
  __export(kernel_exports, {
    Cam: () => Cam,
    EASE_LIFT: () => EASE_LIFT,
    LAP: () => LAP,
    bezier: () => bezier,
    circ: () => circ,
    clamp: () => clamp,
    css: () => css,
    disposer: () => disposer,
    extremes: () => extremes,
    facing: () => facing,
    fade: () => fade,
    fillet: () => fillet,
    fit: () => fit,
    flatDot: () => flatDot,
    ghost: () => ghost,
    hull: () => hull,
    inject: () => inject,
    lerp: () => lerp,
    mk: () => mk,
    open: () => open,
    place: () => place,
    pointer: () => pointer,
    poly: () => poly,
    prism: () => prism,
    proj: () => proj,
    put: () => put,
    r2: () => r2,
    rad: () => rad,
    reducedMotion: () => reducedMotion,
    reflect: () => reflect,
    register: () => register,
    ringAt: () => ringAt,
    rings: () => rings,
    rrect: () => rrect,
    run: () => run,
    seg: () => seg,
    setReducedMotion: () => setReducedMotion,
    solid: () => solid,
    spring: () => spring,
    stepS: () => stepS,
    tdone: () => tdone,
    tour: () => tour,
    tset: () => tset,
    tval: () => tval,
    tween: () => tween,
    unproj: () => unproj
  });

  // packages/hairline/src/core/iso.ts
  var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  var lerp = (a, b, t) => a + (b - a) * t;
  var rad = (d) => d * Math.PI / 180;
  var r2 = (n) => Math.round(n * 100) / 100;
  var poly = (pts) => "M" + pts.map((p) => r2(p[0]) + " " + r2(p[1])).join("L") + "Z";
  var seg = (a, b) => `M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}`;
  var open = (pts) => pts.length < 2 ? "" : "M" + pts.map((p) => r2(p[0]) + " " + r2(p[1])).join("L");
  var Cam = (azDeg, k, S) => ({ az: rad(azDeg), k, S, ox: 0, oy: 0 });
  function proj(C) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    return (x, y, z) => {
      const X = x * c - y * s, Y = x * s + y * c;
      return [C.ox + C.S * X, C.oy + C.S * (Y * C.k - z * zf)];
    };
  }
  function unproj(C, sx, sy, z) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const X = (sx - C.ox) / C.S, Y = ((sy - C.oy) / C.S + z * zf) / C.k;
    return [X * c + Y * s, -X * s + Y * c];
  }
  function fit(C, pts, cx, cy) {
    C.ox = 0;
    C.oy = 0;
    const P = proj(C);
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (const p of pts) {
      const q = P(p[0], p[1], p[2]);
      a = Math.min(a, q[0]);
      b = Math.max(b, q[0]);
      c = Math.min(c, q[1]);
      d = Math.max(d, q[1]);
    }
    C.ox = cx - (a + b) / 2;
    C.oy = cy - (c + d) / 2;
  }
  function rrect(u0, v0, u1, v1, r, n = 4) {
    r = Math.max(0, Math.min(r, (u1 - u0) / 2, (v1 - v0) / 2));
    const out = [];
    for (const [cu, cv, a0] of [[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180], [u1 - r, v0 + r, 270]])
      for (let k = 0; k <= n; k++) {
        const a = rad(a0 + 90 * k / n), ca = Math.cos(a), sa = Math.sin(a);
        out.push({ u: cu + r * ca, v: cv + r * sa, nu: ca, nv: sa });
      }
    return out;
  }
  function circ(R, n = 96) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      out.push({ u: R * ca, v: R * sa, nu: ca, nv: sa });
    }
    return out;
  }
  function hull(input) {
    const pts = input.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) {
      while (lo.length > 1 && x(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
      lo.push(p);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      while (up.length > 1 && x(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
      up.push(p);
    }
    lo.pop();
    up.pop();
    return lo.concat(up);
  }
  var ringAt = (P, ring, z) => ring.map((q) => P(q.u, q.v, z));
  var facing = (C) => {
    const s = Math.sin(C.az), c = Math.cos(C.az);
    return (q) => q.nu * s + q.nv * c >= -1e-6;
  };
  function run(ring, keep) {
    const n = ring.length;
    let s = -1;
    for (let i = 0; i < n; i++) if (keep(ring[i]) && !keep(ring[(i + n - 1) % n])) {
      s = i;
      break;
    }
    if (s < 0) return keep(ring[0]) ? ring.slice() : [];
    const out = [];
    for (let k = 0; k < n && keep(ring[(s + k) % n]); k++) out.push(ring[(s + k) % n]);
    return out;
  }
  function prism(P, front, ring, inner, z0, z1) {
    return {
      sil: poly(hull(ringAt(P, ring, z1).concat(ringAt(P, ring, z0)))),
      crease: inner ? open(ringAt(P, run(inner, front), z1)) : ""
    };
  }
  var rings = (x0, y0, x1, y1, r, b) => [
    rrect(x0, y0, x1, y1, r),
    rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(0.3, r - b))
  ];
  function extremes(P, ring) {
    const pr = ring.map((q) => P(q.u, q.v, 0));
    let a = 0, b = 0, c = 0;
    pr.forEach((p, k) => {
      if (p[0] < pr[a][0]) a = k;
      if (p[0] > pr[b][0]) b = k;
      if (p[1] > pr[c][1]) c = k;
    });
    return [ring[a], ring[b], ring[c]];
  }
  function fillet(pts, rs, n = 4) {
    const m = pts.length, out = [];
    for (let i = 0; i < m; i++) {
      const a = pts[(i + m - 1) % m], p = pts[i], b = pts[(i + 1) % m];
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const t = Math.min(rs[i], la / 2, lb / 2);
      const p1 = [p[0] + (a[0] - p[0]) / la * t, p[1] + (a[1] - p[1]) / la * t];
      const p2 = [p[0] + (b[0] - p[0]) / lb * t, p[1] + (b[1] - p[1]) / lb * t];
      for (let k = 0; k <= n; k++) {
        const s = k / n, w = 1 - s;
        out.push([w * w * p1[0] + 2 * w * s * p[0] + s * s * p2[0], w * w * p1[1] + 2 * w * s * p[1] + s * s * p2[1]]);
      }
    }
    return out;
  }
  function ghost(P, front, ring, z0, depth) {
    const f = run(ring, front), lowP = ringAt(P, f, z0 - depth);
    return {
      d: open(lowP) + [f[0], f[f.length - 1]].map((q) => seg(P(q.u, q.v, z0), P(q.u, q.v, z0 - depth))).join(""),
      y0: Math.min(...ringAt(P, f, z0).map((p) => p[1])),
      y1: Math.max(...lowP.map((p) => p[1])) + 2
    };
  }

  // packages/hairline/src/core/motion.ts
  var reduced = false;
  var setReducedMotion = (on) => {
    reduced = on;
  };
  var reducedMotion = () => reduced;
  function spring(x, o = {}) {
    return { x, v: 0, t: x, k: o.k ?? 100, c: o.c ?? 18, m: o.m ?? 1, eps: o.eps ?? 0.01 };
  }
  function stepS(sp, dt) {
    if (reduced) {
      sp.x = sp.t;
      sp.v = 0;
      return false;
    }
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = (-sp.k * (sp.x - sp.t) - sp.c * sp.v) / sp.m;
      sp.v += a * h;
      sp.x += sp.v * h;
    }
    if (Math.abs(sp.x - sp.t) < sp.eps && Math.abs(sp.v) < sp.eps * 10) {
      sp.x = sp.t;
      sp.v = 0;
      return false;
    }
    return true;
  }
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (u) => ((ax * u + bx) * u + cx) * u;
    const Y = (u) => ((ay * u + by) * u + cy) * u;
    const dX = (u) => (3 * ax * u + 2 * bx) * u + cx;
    return (t) => {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      let u = t;
      for (let i = 0; i < 8; i++) {
        const e = X(u) - t;
        if (Math.abs(e) < 1e-5) break;
        const d = dX(u);
        if (Math.abs(d) < 1e-6) break;
        u -= e / d;
      }
      if (!(u >= 0 && u <= 1) || Math.abs(X(u) - t) > 1e-4) {
        let lo = 0, hi = 1;
        u = t;
        for (let i = 0; i < 24; i++) {
          if (X(u) < t) lo = u;
          else hi = u;
          u = (lo + hi) / 2;
        }
      }
      return Y(u);
    };
  }
  var EASE_LIFT = bezier(0.32, 0.72, 0, 1);
  var tween = (v, dur = 700) => ({ from: v, to: v, t0: -1e9, dur });
  var tval = (tw, now) => {
    const p = clamp((now - tw.t0) / tw.dur, 0, 1);
    return tw.from + (tw.to - tw.from) * (reduced ? 1 : EASE_LIFT(p));
  };
  var tset = (tw, to, now, delay) => {
    if (tw.to === to) return;
    tw.from = tval(tw, now);
    tw.to = to;
    tw.t0 = now + delay;
  };
  var tdone = (tw, now) => reduced || now >= tw.t0 + tw.dur;

  // packages/hairline/src/core/stage.ts
  var NS = "http://www.w3.org/2000/svg";
  function mk(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, String(attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }
  function solid(parent) {
    const g = mk("g", {}, parent);
    return { g, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) };
  }
  var put = (el, s) => {
    el.sil.setAttribute("d", s.sil);
    el.cr.setAttribute("d", s.crease);
  };
  var flatDot = (parent, C, r, cls) => mk("ellipse", { rx: r2(r * C.S), ry: r2(r * C.S * C.k), class: cls }, parent);
  var place = (el, q) => {
    el.setAttribute("cx", String(r2(q[0])));
    el.setAttribute("cy", String(r2(q[1])));
  };
  var fid = 0;
  function fade(svg, y0, y1, a0 = 0.7) {
    const id = "hl-fd" + ++fid, defs = mk("defs", {}, svg);
    const lg = mk("linearGradient", { id: id + "g", gradientUnits: "userSpaceOnUse", x1: 0, y1: r2(y0), x2: 0, y2: r2(y1) }, defs);
    mk("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": a0 }, lg);
    mk("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }, lg);
    const m = mk("mask", { id, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 400, height: 320 }, defs);
    mk("rect", { x: 0, y: 0, width: 400, height: 320, fill: `url(#${id}g)` }, m);
    return `url(#${id})`;
  }
  function reflect(svg, parent, P, front, ring, z0, depth) {
    const r = ghost(P, front, ring, z0, depth);
    const gh = mk("g", { class: "ghost", mask: fade(svg, r.y0, r.y1) }, parent);
    mk("path", { d: r.d }, gh);
  }
  var boards = [];
  var byStage = /* @__PURE__ */ new Map();
  var raf = 0;
  var last = 0;
  var io = null;
  var rm = null;
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1e3));
    last = now;
    let any = false;
    for (const b of boards.slice()) if (b.vis && b.awake) {
      try {
        b.awake = !!b.tick(dt, now);
      } catch (err) {
        b.awake = false;
        setTimeout(() => {
          throw err;
        });
      }
      any = any || b.awake;
    }
    raf = any ? requestAnimationFrame(frame) : 0;
  }
  function wake(b) {
    b.awake = true;
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  var onMotion = () => {
    setReducedMotion(!!rm?.matches);
    boards.forEach(wake);
  };
  function start() {
    if (io) return;
    io = new IntersectionObserver((es) => {
      for (const e of es) {
        const set = byStage.get(e.target);
        if (!set) continue;
        for (const b of set) {
          b.vis = e.isIntersecting;
          if (b.vis) wake(b);
        }
      }
    }, { rootMargin: "80px" });
    rm = matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(rm.matches);
    rm.addEventListener("change", onMotion);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    io?.disconnect();
    io = null;
    rm?.removeEventListener("change", onMotion);
    rm = null;
  }
  function register(stage, tick) {
    start();
    const b = { stage, tick, vis: false, awake: true };
    boards.push(b);
    const peers = byStage.get(stage);
    if (peers) {
      for (const p of peers) b.vis = p.vis;
      peers.add(b);
      if (b.vis) wake(b);
    } else {
      byStage.set(stage, /* @__PURE__ */ new Set([b]));
      io.observe(stage);
    }
    tick(0, performance.now());
    let gone = false;
    return {
      wake: () => {
        if (!gone) wake(b);
      },
      unregister: () => {
        if (gone) return;
        gone = true;
        boards = boards.filter((x) => x !== b);
        const set = byStage.get(stage);
        if (set) {
          set.delete(b);
          if (!set.size) {
            byStage.delete(stage);
            io?.unobserve(stage);
          }
        }
        if (!boards.length) stop();
      }
    };
  }
  var handlers = /* @__PURE__ */ new WeakMap();
  var touring = /* @__PURE__ */ new WeakMap();
  function pointer(stage, on) {
    handlers.set(stage, on);
    let tm = 0;
    const pt = (e) => {
      const r = stage.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * 400, (e.clientY - r.top) / r.height * 320];
    };
    const move = (e) => {
      clearTimeout(tm);
      touring.get(stage)?.hold();
      on.move(pt(e), e);
    };
    const down = (e) => {
      clearTimeout(tm);
      touring.get(stage)?.hold();
      if (e.pointerType !== "mouse") stage.releasePointerCapture?.(e.pointerId);
      if (on.down) on.down(pt(e), e);
      else on.move(pt(e), e);
    };
    const leave = (e) => {
      clearTimeout(tm);
      tm = window.setTimeout(() => {
        on.leave(e);
        touring.get(stage)?.release();
      }, e.pointerType === "mouse" ? 0 : 1400);
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointerleave", leave);
    return () => {
      clearTimeout(tm);
      if (handlers.get(stage) === on) handlers.delete(stage);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointerleave", leave);
    };
  }
  var LAP = [[128, 150], [200, 118], [272, 150], [200, 206], null];
  var TRAVEL = 900;
  var DWELL = 1200;
  var REST = 1800;
  var RESUME = 1200;
  var STAGGER = 450;
  var GHOST = { pointerType: "ghost" };
  var started = 0;
  function entry([x, y]) {
    const dx = x - 200, dy = y - 160;
    if (!dx && !dy) return [200, 320];
    const k = Math.min(dx ? (dx > 0 ? 200 : -200) / dx : Infinity, dy ? (dy > 0 ? 160 : -160) / dy : Infinity);
    return [200 + dx * k, 160 + dy * k];
  }
  function tour(stage, stops, onStop) {
    let i = 0;
    let wait = RESUME + STAGGER * (started++ % 4);
    let t = -1;
    let at = null;
    let origin = [200, 320];
    let hand = false, keys = stage.contains(stage.ownerDocument.activeElement);
    let gone = false;
    const leave = () => {
      at = null;
      t = -1;
      handlers.get(stage)?.leave(GHOST);
    };
    const tick = (dt) => {
      if (hand || keys || !stops.length) return false;
      if (reducedMotion()) {
        if (at) leave();
        return false;
      }
      if (wait > 0) {
        wait -= dt * 1e3;
        return true;
      }
      const stop2 = stops[i];
      if (stop2 === null) {
        if (at) leave();
        onStop?.(i);
        i = (i + 1) % stops.length;
        wait = REST;
        return true;
      }
      const h = handlers.get(stage);
      if (!h) return true;
      if (t < 0) {
        origin = at ?? entry(stop2);
        t = 0;
      }
      t = Math.min(TRAVEL, t + dt * 1e3);
      const k = EASE_LIFT(t / TRAVEL);
      at = [origin[0] + (stop2[0] - origin[0]) * k, origin[1] + (stop2[1] - origin[1]) * k];
      h.move(at, GHOST);
      if (t < TRAVEL) return true;
      onStop?.(i);
      i = (i + 1) % stops.length;
      t = -1;
      wait = DWELL;
      return true;
    };
    const take = () => {
      at = null;
      t = -1;
    };
    const give = () => {
      if (hand || keys) return;
      i = 0;
      t = -1;
      wait = RESUME;
      board.wake();
    };
    const me = {
      hold: () => {
        hand = true;
        take();
      },
      release: () => {
        if (!hand) return;
        hand = false;
        give();
      }
    };
    const focusIn = () => {
      keys = true;
      take();
    };
    const focusOut = (e) => {
      if (keys && !stage.contains(e.relatedTarget)) {
        keys = false;
        give();
      }
    };
    stage.addEventListener("focusin", focusIn);
    stage.addEventListener("focusout", focusOut);
    touring.set(stage, me);
    const board = register(stage, tick);
    return {
      stop: () => {
        if (gone) return;
        gone = true;
        board.unregister();
        stage.removeEventListener("focusin", focusIn);
        stage.removeEventListener("focusout", focusOut);
        if (touring.get(stage) === me) touring.delete(stage);
        if (at) leave();
      }
    };
  }
  function disposer() {
    let fns = [];
    return {
      add: (fn) => {
        fns.push(fn);
      },
      on: (target, type, fn, opts) => {
        const h = fn;
        target.addEventListener(type, h, opts);
        fns.push(() => target.removeEventListener(type, h, opts));
      },
      dispose: () => {
        const run2 = fns;
        fns = [];
        for (let i = run2.length - 1; i >= 0; i--) run2[i]();
      }
    };
  }

  // packages/hairline/src/core/styles.ts
  var LIGHT = { plate: "#ffffff", hi: "#232327", edge: "#a4a4ac", mid: "#c3c3c9", lo: "#e0e0e4" };
  var DARK = { plate: "#08090a", hi: "#d0d6e0", edge: "#5b5d64", mid: "#3e3e44", lo: "#29292d" };
  var KEYS = ["plate", "hi", "edge", "mid", "lo"];
  var vars = (p) => KEYS.map((k) => `--hl-${k}:var(--hairline-${k},${p[k]});`).join("");
  var EASE = "cubic-bezier(0.5,0,0.1,1)";
  var SVG = ":where([data-hairline]>svg)";
  function css(lightDark) {
    const both = Object.fromEntries(KEYS.map((k) => [k, `light-dark(${LIGHT[k]},${DARK[k]})`]));
    return [
      // the box, and the palette: light unless something below says otherwise
      `:where([data-hairline]){display:block;position:relative;aspect-ratio:5/4;touch-action:pan-y;user-select:none;-webkit-user-select:none;--hl-sw:var(--hairline-stroke,0.9);${vars(LIGHT)}}`,
      // the page's color-scheme
      lightDark ? `:where([data-hairline]){${vars(both)}}` : "",
      // an ancestor that says dark
      `:where(.dark,[data-theme="dark"]) :where([data-hairline]){${vars(DARK)}}`,
      // the figure's own theme option
      `:where([data-hairline][data-hairline-theme="light"]){${vars(LIGHT)}}`,
      `:where([data-hairline][data-hairline-theme="dark"]){${vars(DARK)}}`,
      `:where([data-hairline]:focus-visible){outline:1.5px solid var(--hl-hi);outline-offset:2px}`,
      `${SVG}{position:absolute;inset:0;width:100%;height:100%;display:block}`,
      // Riffle's live region: read, not seen
      `:where([data-hairline]>[data-hairline-live]){position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`,
      // the drawing: plates are filled with the plate colour and painted back to front
      `${SVG} :where(path,polygon,ellipse,line){fill:var(--hl-plate);stroke:var(--hl-mid);stroke-width:var(--hl-sw);vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round;transition:stroke 260ms ${EASE}}`,
      `${SVG} :where(.nf){fill:none}`,
      `${SVG} :where(.fo){stroke:none}`,
      `${SVG} :where(.sil){stroke:var(--hl-edge)}`,
      `${SVG} :where(.hi){stroke:var(--hl-hi)}`,
      `${SVG} :where(.lo){stroke:var(--hl-lo)}`,
      `${SVG} :where(.dash){stroke-dasharray:1 3}`,
      `${SVG} :where(.dot){stroke:none;fill:var(--hl-hi);transition:fill 260ms ${EASE}}`,
      `${SVG} :where(.dot.m){fill:var(--hl-edge)}`,
      `${SVG} :where(.dot.off){fill:var(--hl-lo)}`,
      `${SVG} :where(.ghost path){fill:none;stroke:var(--hl-mid)}`
    ].join("");
  }
  var done = /* @__PURE__ */ new WeakSet();
  function inject(root) {
    if (done.has(root)) return;
    done.add(root);
    const doc = root.nodeType === 9 ? root : root.ownerDocument;
    const win = doc.defaultView;
    const text = css(!!win?.CSS?.supports?.("color", "light-dark(#000,#fff)"));
    if (win && "adoptedStyleSheets" in root) {
      try {
        const sheet = new win.CSSStyleSheet();
        sheet.replaceSync(text);
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        return;
      } catch {
      }
    }
    const style = doc.createElement("style");
    style.setAttribute("data-hairline-style", "");
    style.textContent = text;
    (root.nodeType === 9 ? doc.head ?? doc.documentElement : root).appendChild(style);
  }
  return __toCommonJS(kernel_exports);
})();
/* /hairline kernel */

/* One stage per project. A drawing is built the first time its project is opened.
   Line drawing engine: @lucasmarkes/hairline. */
const HINTS = {
  "pangolin": "Chinese pangolin. Run your pointer over the scales.",
  "gharial": "Gharial. Bring your pointer near the snout.",
  "fishing-cat": "Fishing cat. Move around and it watches you.",
  "third-pole": "Himalayan peaks. Move across to shift the snowline. A drawing, not data."
};
const FIGURES = {};
function hairline(figure) { FIGURES[figure.name] = figure; }
function startFigures() {
  const play = document.getElementById("pango-play");
  const out = document.getElementById("pango-read");
  const hint = document.getElementById("fig-hint");
  const built = {};
  let current = null, walk = null;
  HL.inject(document);
  function stop() {
    if (walk) walk.stop();
    walk = null;
    play.setAttribute("aria-pressed", "false");
    play.textContent = "Play it for me";
  }
  function show(name) {
    if (name === current || !FIGURES[name]) return;
    stop();
    current = name;
    document.querySelectorAll("[data-fig]").forEach((el) => { el.hidden = el.dataset.fig !== name; });
    hint.textContent = HINTS[name];
    const figure = FIGURES[name];
    const stage = document.querySelector('[data-fig="' + name + '"]');
    if (!built[name]) {
      stage.setAttribute("data-hairline", name);
      stage.setAttribute("role", "img");
      stage.setAttribute("aria-label", figure.means);
      const svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, stage);
      const b = built[name] = { text: "rest" };
      const read = { set textContent(v) { b.text = v; if (current === name) out.textContent = v; } };
      figure.mount({ stage, svg, read }, figure.range[1]);
    }
    out.textContent = built[name].text;
  }
  play.hidden = false;
  play.addEventListener("click", () => {
    if (walk) return stop();
    walk = HL.tour(document.querySelector('[data-fig="' + current + '"]'), FIGURES[current].tour, () => {});
    play.setAttribute("aria-pressed", "true");
    play.textContent = "Stop the pointer";
  });
  document.querySelectorAll("details[data-show]").forEach((d) => {
    d.addEventListener("toggle", () => { if (d.open) show(d.dataset.show); });
  });
  const open = document.querySelector("details[data-show][open]");
  show(open ? open.dataset.show : "pangolin");
}
(() => {
/** Pangolin: rows of overlapping scales on an arched back; those near the pointer stand up. */
const { Cam, clamp, facing, fillet, fit, hull, poly, open, proj, rrect, prism, rings, solid, put, lerp,
  spring, stepS, disposer, mk, place, pointer, register } = HL;

const ROWS = 17, X0 = -92, DX = 10.6, TH = [-48, -21, 6, 33, 60, 87];
/** Half-width, height and belly height of the body at x: thick at the hips, thin at the tail tip. */
const KEY = [[-106, 3, 3, 1], [-80, 9, 9, 3], [-48, 17, 19, 7], [-10, 30, 36, 12], [34, 29, 34, 12], [72, 18, 21, 11], [96, 11, 13, 10]];
function body(x) {
  let i = 0;
  while (i < KEY.length - 2 && x > KEY[i + 1][0]) i++;
  const a = KEY[i], b = KEY[i + 1], t = clamp((x - a[0]) / (b[0] - a[0]), 0, 1);
  return { w: lerp(a[1], b[1], t), h: lerp(a[2], b[2], t), z: lerp(a[3], b[3], t) };
}
/** A point on the hide, th degrees from the spine, raised `up` off it. */
function hide(P, x, th, up) {
  const s = body(x), a = th * Math.PI / 180;
  return P(x, (s.w + up) * Math.sin(a), s.z + (s.h + up) * Math.cos(a));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-108, -12, 0], [126, 12, 0], [-10, -32, 62], [-10, 32, 0], [34, 30, 58], [100, 14, 0]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const leg = (x, y) => {
    const [ring, inner] = rings(x - 7, y - 6, x + 7, y + 6, 5, 1.4);
    const s = solid(g);
    put(s, prism(P, front, ring, inner, -12, 5));
    for (const d of [-3, 2]) mk("path", { class: "nf lo", d: open([P(x + 7, y + d, -8), P(x + 13, y + d, -13)]) }, g);
  };
  leg(-32, -24); leg(46, -24);

  // the hide under the scales, so nothing shows through between them
  const under = [];
  for (let x = -106; x <= 96; x += 6) for (let th = -100; th <= 100; th += 20) under.push(hide(P, x, th, -1));
  mk("path", { d: poly(hull(under)), class: "lo" }, g);

  // scales, painted tail to head and far side to near, so each overlaps the one behind it
  const scales = [];
  for (let i = 0; i < ROWS; i++) {
    const x = X0 + i * DX;
    TH.forEach((base, j) => {
      const th = base + (i % 2 ? 13.5 : 0);
      const el = mk("path", { class: "sil" }, g), rib = mk("path", { class: "nf lo" }, g);
      const c = hide(P, x - 3, th, 0);
      scales.push({ i, j, x, th, c, el, rib, s: spring(0), drawn: null });
    });
  }

  // head: a narrow cone to the snout
  const ringX = (x, w, h, z) => Array.from({ length: 20 }, (_, k) => {
    const a = (k / 20) * Math.PI * 2;
    return P(x, w * Math.cos(a), z + h * Math.sin(a));
  });
  const head = ringX(90, 12, 12, 21), mid = ringX(108, 7, 7, 16), tip = ringX(125, 2.4, 2.4, 9);
  mk("path", { d: poly(hull([...head, ...mid, ...tip])), class: "sil" }, g);
  mk("path", { d: open([P(94, 9, 27), P(108, 5.5, 21), P(123, 2, 10.5)]), class: "nf lo" }, g);
  place(mk("circle", { r: 1.7, class: "dot" }, g), P(103, 8, 19));
  mk("path", { d: poly(fillet([P(93, 9, 29), P(90, 14, 36), P(97, 11, 27)], [1.5, 2, 1.5])), class: "sil" }, g);

  leg(-32, 25); leg(46, 25);

  function draw(sc) {
    const up = sc.s.x;
    if (sc.drawn !== null && Math.abs(up - sc.drawn) < 0.02) return;
    sc.drawn = up;
    const { x, th } = sc;
    const q = [
      hide(P, x + 6, th - 15, 0.5), hide(P, x + 6, th + 15, 0.5), hide(P, x - 3, th + 16, 1.5 + up * 0.4),
      hide(P, x - 11, th, 2.5 + up), hide(P, x - 3, th - 16, 1.5 + up * 0.4),
    ];
    sc.el.setAttribute("d", poly(fillet(q, [2, 2, 5, 3, 5])));
    sc.rib.setAttribute("d", open([hide(P, x + 2, th, 1 + up * 0.3), hide(P, x - 7, th, 2.5 + up * 0.8)]));
  }

  /** Lifts the scales round a screen point; `lit` gets the one bright edge. */
  let lit = null;
  function raise([px, py], height, lit2) {
    for (const sc of scales) {
      const d = Math.hypot(sc.c[0] - px, sc.c[1] - py), f = clamp(1 - d / reach, 0, 1);
      sc.s.t = height * f * f * (3 - 2 * f);
    }
    if (lit !== lit2) {
      if (lit) lit.el.classList.remove("hi");
      lit2.el.classList.add("hi");
      lit = lit2;
    }
  }
  const home = scales.find((s) => s.i === 10 && s.j === 3);
  const rest = () => { raise(home.c, 7, home); read.textContent = "rest"; };

  const B = register(stage, (dt) => {
    let moving = false;
    for (const sc of scales) { if (stepS(sc.s, dt)) moving = true; draw(sc); }
    return moving;
  });
  bag.add(B.unregister);
  scales.forEach(draw);
  rest();
  B.wake();

  bag.add(pointer(stage, {
    move: ([px, py]) => {
      let best = null, bd = 34;
      for (const sc of scales) { const d = Math.hypot(sc.c[0] - px, sc.c[1] - py); if (d < bd) { bd = d; best = sc; } }
      if (!best) rest();
      else { raise(best.c, 22, best); read.textContent = `scale ${ROWS - best.i}·${best.j + 1}`; }
      B.wake();
    },
    leave: () => { rest(); B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());

  return { set: (v) => { reach = v; rest(); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "pangolin",
  means: "A pangolin in profile: the scales under the pointer stand up, and the ones further off stay flat.",
  rules: [1, 3, 4, 8],
  range: [30, 52, 90],
  tour: [[150, 135], [215, 150], [260, 195], null],
  mount,
});
})();
(() => {
/** Gharial: a long low body; the narrow jaws open as the pointer nears the snout. */
const { Cam, clamp, fit, hull, poly, open, proj, spring, stepS, disposer, mk, place, pointer, register } = HL;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gape = value;
  const C = Cam(45, 0.5, 1.28);
  fit(C, [[-128, -20, 0], [128, 20, 0], [120, 0, 44], [-40, -34, 0], [-40, 34, 0], [20, 0, 36]], 200, 162);
  const P = proj(C);
  const g = mk("g", {}, svg);
  /** An upright ellipse across the body: half-width w, half-height h, centred at height z. */
  const cross = (x, w, h, z) => Array.from({ length: 16 }, (_, k) => {
    const a = (k / 16) * Math.PI * 2;
    return [x, w * Math.cos(a), z + h * Math.sin(a)];
  });
  const shape = (pts, cls) => mk("path", { d: poly(hull(pts.map((p) => P(...p)))), class: cls }, g);
  const leg = (x, side) => {
    shape([...cross(x, 6, 5, 9).map(([a, b, c]) => [a, b + side * 16, c]), ...cross(x + 6, 6, 3, 3).map(([a, b, c]) => [a, b + side * 25, c])], "sil");
    for (const d of [-4, 0, 4]) mk("path", { class: "nf", d: open([P(x + 9, side * 26 + d, 2), P(x + 17, side * 27 + d * 1.6, 0)]) }, g);
  };
  leg(-36, -1); leg(26, -1);
  shape([...cross(-128, 1, 3, 4), ...cross(-90, 6, 8, 8), ...cross(-50, 14, 11, 11)], "sil");
  shape([...cross(-56, 14, 11, 11), ...cross(-20, 20, 14, 14), ...cross(20, 19, 14, 14), ...cross(46, 11, 10, 13)], "sil");
  for (let x = -112; x <= 30; x += 9) {
    const top = x < -90 ? 14 : x < -55 ? 18 : x < -30 ? 24 : 27.5, k = x < -55 ? 0.7 : 1;
    for (const y of [-5, 5]) shape([[x - 4, y, top - 2], [x + 4, y, top - 2], [x - 4, y, top + 5 * k]], "");
  }
  shape([...cross(42, 11, 10, 13), ...cross(56, 9, 8, 13), ...cross(66, 5, 5, 11)], "sil");
  shape([...cross(62, 4.5, 2.5, 8), ...cross(122, 3, 2, 7)], "sil");
  const teeth = mk("path", { class: "nf" }, g);
  const jaw = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil hi" }, g);
  const eye = mk("path", { class: "sil" }, g), pupil = mk("circle", { r: 1.6, class: "dot" }, g);
  eye.setAttribute("d", poly(hull([...cross(50, 4, 4, 21), ...cross(56, 3, 3, 21)].map(([x, y, z]) => P(x, y + 4, z)))));
  place(pupil, P(56, 6, 22));
  leg(-36, 1); leg(26, 1);

  const open1 = spring(7);
  let drawn = null;
  function draw() {
    const d = open1.x;
    if (drawn !== null && Math.abs(d - drawn) < 0.02) return;
    drawn = d;
    const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const turn = ([x, y, z]) => P(62 + (x - 62) * c - (z - 11) * s, y, 11 + (x - 62) * s + (z - 11) * c);
    jaw.setAttribute("d", poly(hull([...cross(60, 5, 3.5, 13), ...cross(121, 3, 2, 11)].map(turn))));
    knob.setAttribute("d", poly(hull([...cross(115, 2, 1, 13), ...cross(120, 4.5, 4, 14), ...cross(124, 2, 1, 13)].map(turn))));
    let t = "";
    for (let x = 72; x <= 112; x += 8) t += open([turn([x, 3.5, 11]), turn([x + 1, 4, 7])]) + open([P(x + 4, 3.5, 9.5), P(x + 4, 4, 13)]);
    teeth.setAttribute("d", t);
  }
  const rest = () => { open1.t = 7; knob.classList.add("hi"); jaw.classList.remove("hi"); read.textContent = "rest"; };
  const B = register(stage, (dt) => { const m = stepS(open1, dt); draw(); return m; });
  bag.add(B.unregister);
  draw();
  const tip = P(105, 0, 14);
  bag.add(pointer(stage, {
    move: ([px, py]) => {
      const near = clamp(1 - (Math.hypot(px - tip[0], py - tip[1]) - 25) / 220, 0, 1);
      open1.t = 3 + (gape - 3) * near;
      jaw.classList.add("hi"); knob.classList.remove("hi");
      read.textContent = `jaws ${Math.round(open1.t)}°`;
      B.wake();
    },
    leave: () => { rest(); B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gape = v; rest(); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "gharial",
  means: "A gharial: its long narrow jaws open wider as the pointer comes near the snout.",
  rules: [1, 3, 4, 8],
  range: [14, 26, 36],
  tour: [[120, 130], [220, 190], [320, 200], null],
  mount,
});
})();
(() => {
/** Fishing cat: crouched on a bank over water; its head turns to follow the pointer. */
const { Cam, clamp, fit, hull, poly, open, proj, spring, stepS, disposer, mk, place, pointer, register } = HL;

/** Points over an ellipsoid; their projected hull is its outline. */
function ball(cx, cy, cz, rx, ry, rz) {
  const out = [];
  for (let i = 0; i <= 8; i++) for (let j = 0; j < 20; j++) {
    const t = -Math.PI / 2 + (i / 8) * Math.PI, a = (j / 20) * Math.PI * 2;
    out.push([cx + rx * Math.cos(t) * Math.cos(a), cy + ry * Math.cos(t) * Math.sin(a), cz + rz * Math.sin(t)]);
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[-78, 0, 0], [100, 0, 0], [30, -46, 0], [30, 46, 0], [28, 0, 78]], 200, 164);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const shape = (pts, cls) => mk("path", { d: poly(hull(pts.map((p) => P(...p)))), class: cls }, g);
  const line = (pts, cls) => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, g);

  // water ahead of the bank, with rings and a fish
  const ring = (cx, cy, r) => Array.from({ length: 33 }, (_, k) => [cx + r * Math.cos(k / 32 * Math.PI * 2), cy + r * Math.sin(k / 32 * Math.PI * 2), -8]);
  for (const r of [9, 17, 25]) line(ring(72, 8, r), "nf lo");
  line([[86, -28, -8], [78, -33, -8], [68, -28, -8], [62, -33, -8], [63, -28, -8], [62, -23, -8], [68, -28, -8], [78, -23, -8], [86, -28, -8]], "nf");

  // the bank it crouches on
  const slab = (z) => [[-66, -28, z], [38, -28, z], [42, -20, z], [42, 26, z], [36, 32, z], [-66, 32, z]];
  shape([...slab(-8), ...slab(0)], "sil");
  line([[38, -28, 0], [42, -20, 0], [42, 26, 0], [36, 32, 0], [-66, 32, 0]], "nf lo");

  // tail, haunches, chest, legs
  shape([...ball(-44, 6, 9, 9, 9, 8), ...ball(-70, 22, 6, 5, 5, 4)], "sil");
  line([[-58, 18, 14], [-55, 14, 6]], "nf"); line([[-66, 23, 11], [-63, 18, 3]], "nf");
  shape(ball(-24, 0, 20, 24, 20, 20), "sil");
  shape([...ball(-20, 0, 22, 20, 17, 17), ...ball(12, 0, 28, 17, 16, 18)], "sil");
  for (const [x, y] of [[-34, 14], [-24, 18], [-13, 17], [-28, 7], [-16, 9], [-3, 14], [6, 14], [-6, 5]]) line([[x, y, 36 - y * 0.5], [x + 4, y + 1, 35 - y * 0.5]], "nf sil");
  for (const y of [-11, 11]) {
    shape([...ball(14, y, 22, 6, 6, 8), ...ball(30, y, 4, 7, 5.5, 4)], "sil");
    for (const d of [-2, 2]) line([[34, y + d, 6], [38, y + d, 2]], "nf lo");
  }
  shape(ball(-14, 17, 9, 14, 7, 9), "sil");

  // head: the outline is still, the face turns on it
  const H = [28, 0, 52], R = 17;
  shape(ball(...H, R, R, R - 1), "sil");
  const earA = mk("path", { class: "sil" }, g), earB = mk("path", { class: "sil" }, g);
  const skull = shape(ball(...H, R, R, R - 1), "sil hi");
  const marks = mk("path", { class: "nf" }, g), muzzle = mk("path", { class: "sil" }, g), nose = mk("path", { class: "sil" }, g);
  const eyes = [-1, 1].map(() => mk("circle", { r: 2.6, class: "dot" }, g));

  const yaw = spring(34), pitch = spring(0);
  let drawn = "";
  function draw() {
    const key = yaw.x.toFixed(2) + "," + pitch.x.toFixed(2);
    if (key === drawn) return;
    drawn = key;
    const a = yaw.x * Math.PI / 180, b = pitch.x * Math.PI / 180;
    /** A point given ahead/left/up of the head's centre, turned with the head. */
    const at = (f, l, u) => {
      const x = f * Math.cos(b) - u * Math.sin(b), z = f * Math.sin(b) + u * Math.cos(b);
      return P(H[0] + x * Math.cos(a) - l * Math.sin(a), H[1] + x * Math.sin(a) + l * Math.cos(a), H[2] + z);
    };
    [earA, earB].forEach((el, i) => {
      const s = i ? 1 : -1;
      el.setAttribute("d", poly([at(0, s * 5, 14), at(-1, s * 8, 23), at(-1, s * 13, 24), at(0, s * 16, 19), at(1, s * 15, 9)]));
    });
    let m = "";
    for (const l of [-6, -2, 2, 6]) m += open([at(13, l * 0.8, 8), at(10, l, 13), at(3, l * 1.2, 16)]);
    for (const s of [-1, 1]) {
      m += open([at(14, s * 9, 0), at(10, s * 14, -2)]);
      for (const u of [-5, -8]) m += open([at(19, s * 4, u), at(17, s * 20, u - 1)]);
    }
    marks.setAttribute("d", m);
    const oval = (f, w, h, u) => Array.from({ length: 14 }, (_, k) => at(f, w * Math.cos(k / 14 * Math.PI * 2), u + h * Math.sin(k / 14 * Math.PI * 2)));
    muzzle.setAttribute("d", poly(hull([...oval(14, 8, 5, -6), ...oval(20, 5, 3, -6)])));
    nose.setAttribute("d", poly([at(21, -2.5, -3), at(21, 2.5, -3), at(21, 0, -6)]));
    eyes.forEach((el, i) => place(el, at(15.5, i ? 6.5 : -6.5, 2)));
  }
  const rest = () => { yaw.t = 34; pitch.t = 0; skull.classList.add("hi"); read.textContent = "rest"; };
  const B = register(stage, (dt) => { const m1 = stepS(yaw, dt), m2 = stepS(pitch, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);
  draw();
  const c = P(...H);
  bag.add(pointer(stage, {
    move: ([px, py]) => {
      const u = clamp((px - c[0]) / 130, -1, 1), v = clamp((py - c[1]) / 110, -1, 1);
      yaw.t = 45 - u * swing; pitch.t = -v * 24;
      read.textContent = v > 0.45 ? "watching the water" : u < -0.25 ? "looking left" : u > 0.25 ? "looking right" : "looking at you";
      B.wake();
    },
    leave: () => { rest(); B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { swing = v; rest(); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "fishing-cat",
  means: "A fishing cat crouched above the water, turning its head to follow the pointer.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 55],
  tour: [[90, 130], [320, 120], [270, 260], null],
  mount,
});
})();
(() => {
/** Third Pole: a group of peaks; moving across them raises or lowers the snowline. */
const { Cam, clamp, lerp, fit, hull, poly, open, proj, spring, stepS, disposer, mk, pointer, register } = HL;

/** [x, y, radius, height], listed from the far corner to the near one. */
const PEAKS = [[-44, -40, 40, 72], [8, -50, 34, 56], [-52, 16, 34, 50], [-4, -4, 52, 112], [48, -8, 36, 66], [0, 48, 34, 46], [44, 40, 30, 38]];
const JIT = [1, 0.82, 1.08, 0.9, 1.05, 0.85, 1.1, 0.92];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let travel = value;
  const C = Cam(45, 0.5, 1.35);
  fit(C, [[-90, 20, 0], [20, -84, 0], [80, 40, 0], [0, 84, 0], [-4, -4, 112]], 200, 164);
  const P = proj(C);
  const g = mk("g", {}, svg);

  const peaks = PEAKS.map(([x, y, r, h], n) => {
    const base = JIT.map((_, k) => {
      const a = (k / 8) * Math.PI * 2 + n, j = JIT[(k + n) % 8] * r;
      return [x + j * Math.cos(a), y + j * Math.sin(a), 0];
    });
    const top = [x, y, h];
    mk("path", { d: poly(hull([...base, top].map((p) => P(...p)))), class: "sil" }, g);
    // the corners facing the camera, ordered left to right on screen
    const near = base.filter((p) => (p[0] - x) + (p[1] - y) > -r * 0.5).sort((p, q) => P(...p)[0] - P(...q)[0]);
    mk("path", { d: near.map((p) => open([P(...top), P(...p)])).join(""), class: "nf lo" }, g);
    const cap = mk("path", { class: "sil" }, g);
    return { top, near, cap, big: h > 100 };
  });

  /** How far down each summit the snow reaches, 0 to 1. */
  const depth = spring(0.42);
  let drawn = null;
  function draw() {
    const d = depth.x;
    if (drawn !== null && Math.abs(d - drawn) < 0.001) return;
    drawn = d;
    for (const pk of peaks) {
      const down = (p, f) => [lerp(pk.top[0], p[0], f), lerp(pk.top[1], p[1], f), lerp(pk.top[2], p[2], f)];
      const edge = [];
      pk.near.forEach((p, i) => {
        edge.push(down(p, d));
        const q = pk.near[i + 1];
        if (q) edge.push(down([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], d * 0.66));
      });
      pk.cap.setAttribute("d", poly([pk.top, ...edge].map((p) => P(...p))));
    }
  }
  const big = peaks.find((p) => p.big);
  big.cap.classList.add("hi");
  const rest = () => { depth.t = 0.42; read.textContent = "rest"; };
  const B = register(stage, (dt) => { const m = stepS(depth, dt); draw(); return m; });
  bag.add(B.unregister);
  draw();
  bag.add(pointer(stage, {
    move: ([px]) => {
      const u = clamp((px - 90) / 220, 0, 1);
      depth.t = clamp(0.42 + travel * (1 - 2 * u), 0.06, 0.86);
      read.textContent = depth.t > 0.52 ? "snow low" : depth.t < 0.3 ? "snow high" : "snow midway";
      B.wake();
    },
    leave: () => { rest(); B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { travel = v; rest(); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "third-pole",
  means: "Himalayan peaks: move left or right across them to bring the snowline down or push it up.",
  rules: [3, 4, 5, 8],
  range: [0.2, 0.34, 0.44],
  tour: [[100, 160], [200, 150], [320, 160], null],
  mount,
});
})();
startFigures();
