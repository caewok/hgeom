/**
 * Point storage benchmark: three ways to store x, y, z, w in a plain-object point.
 *
 *   props   : this.x, this.y, this.z, this.w
 *   array   : this.a = [x, y, z, w]
 *   float64 : this.a = new Float64Array(4)
 *
 * All three expose the same public API (x/y/z/w accessors, add, transform, normalize, dot),
 * so the comparison includes the cost of accessors on the indexed variants.
 * Internal methods read and write storage directly (no accessors).
 *
 * Works in browsers and Node (ES module).
 */

// ---------------------------------------------------------------------------
// Implementations
// ---------------------------------------------------------------------------

export class PointProps {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }

  static build(x = 0, y = 0, z = 0, w = 1) {
    const out = new this();
    out.x = x; out.y = y; out.z = z; out.w = w;
    return out;
  }

  add(o, out) {
    out.x = this.x + o.x; out.y = this.y + o.y; out.z = this.z + o.z; out.w = this.w;
    return out;
  }

  dot(o) { return this.x * o.x + this.y * o.y + this.z * o.z; }

  normalize(out) {
    const { x, y, z, w } = this;
    const l2 = x * x + y * y + z * z;
    const s = l2 > 0 ? 1 / Math.sqrt(l2) : 0;
    out.x = x * s; out.y = y * s; out.z = z * s; out.w = w;
    return out;
  }

  // m: column-major 4x4 (Float64Array(16)); all reads happen before any write, so out === this is safe
  transform(m, out) {
    const { x, y, z, w } = this;
    const nx = m[0] * x + m[4] * y + m[8]  * z + m[12] * w;
    const ny = m[1] * x + m[5] * y + m[9]  * z + m[13] * w;
    const nz = m[2] * x + m[6] * y + m[10] * z + m[14] * w;
    const nw = m[3] * x + m[7] * y + m[11] * z + m[15] * w;
    out.x = nx; out.y = ny; out.z = nz; out.w = nw;
    return out;
  }
}

export class PointArray {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.a = [x, y, z, w]; }

  get x() { return this.a[0]; }  set x(v) { this.a[0] = v; }
  get y() { return this.a[1]; }  set y(v) { this.a[1] = v; }
  get z() { return this.a[2]; }  set z(v) { this.a[2] = v; }
  get w() { return this.a[3]; }  set w(v) { this.a[3] = v; }

  add(o, out) {
    const a = this.a, b = o.a, r = out.a;
    r[0] = a[0] + b[0]; r[1] = a[1] + b[1]; r[2] = a[2] + b[2]; r[3] = a[3];
    return out;
  }

  dot(o) { const a = this.a, b = o.a; return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  normalize(out) {
    const a = this.a, r = out.a;
    const x = a[0], y = a[1], z = a[2], w = a[3];
    const l2 = x * x + y * y + z * z;
    const s = l2 > 0 ? 1 / Math.sqrt(l2) : 0;
    r[0] = x * s; r[1] = y * s; r[2] = z * s; r[3] = w;
    return out;
  }

  transform(m, out) {
    const a = this.a, r = out.a;
    const x = a[0], y = a[1], z = a[2], w = a[3];
    const nx = m[0] * x + m[4] * y + m[8]  * z + m[12] * w;
    const ny = m[1] * x + m[5] * y + m[9]  * z + m[13] * w;
    const nz = m[2] * x + m[6] * y + m[10] * z + m[14] * w;
    const nw = m[3] * x + m[7] * y + m[11] * z + m[15] * w;
    r[0] = nx; r[1] = ny; r[2] = nz; r[3] = nw;
    return out;
  }
}

export class PointFloat64 {
  constructor(x = 0, y = 0, z = 0, w = 1) {
    const a = this.a = new Float64Array(4);
    a[0] = x; a[1] = y; a[2] = z; a[3] = w;
  }

  get x() { return this.a[0]; }  set x(v) { this.a[0] = v; }
  get y() { return this.a[1]; }  set y(v) { this.a[1] = v; }
  get z() { return this.a[2]; }  set z(v) { this.a[2] = v; }
  get w() { return this.a[3]; }  set w(v) { this.a[3] = v; }

  add(o, out) {
    const a = this.a, b = o.a, r = out.a;
    r[0] = a[0] + b[0]; r[1] = a[1] + b[1]; r[2] = a[2] + b[2]; r[3] = a[3];
    return out;
  }

  dot(o) { const a = this.a, b = o.a; return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  normalize(out) {
    const a = this.a, r = out.a;
    const x = a[0], y = a[1], z = a[2], w = a[3];
    const l2 = x * x + y * y + z * z;
    const s = l2 > 0 ? 1 / Math.sqrt(l2) : 0;
    r[0] = x * s; r[1] = y * s; r[2] = z * s; r[3] = w;
    return out;
  }

  transform(m, out) {
    const a = this.a, r = out.a;
    const x = a[0], y = a[1], z = a[2], w = a[3];
    const nx = m[0] * x + m[4] * y + m[8]  * z + m[12] * w;
    const ny = m[1] * x + m[5] * y + m[9]  * z + m[13] * w;
    const nz = m[2] * x + m[6] * y + m[10] * z + m[14] * w;
    const nw = m[3] * x + m[7] * y + m[11] * z + m[15] * w;
    r[0] = nx; r[1] = ny; r[2] = nz; r[3] = nw;
    return out;
  }
}

export const IMPLS = { props: PointProps, array: PointArray, float64: PointFloat64 };

// ---------------------------------------------------------------------------
// Scenarios
//
// Each `run` is self-contained (references only its arguments and Math) because the
// runner clones its source once per implementation. That gives every implementation its
// own compiled code and type feedback, so call sites stay monomorphic instead of seeing
// all three point classes and being measured while polymorphic.
//
// Signature: (Cls, ctx, reps) => number   (the number is a checksum that defeats dead-code elimination)
// ctx: { A, B, OUT, R, M, data, N }
//   A, B   : N input points      OUT, R : N output points      M : Float64Array(16)
//   data   : Float64Array(4N) of random values
// ---------------------------------------------------------------------------

export const scenarios = [
  {
    name: 'create + retain',
    desc: 'Allocate N points into an array that outlives the loop body (objects escape).',
    run: (Cls, c, reps) => {
      const { data, N } = c;
      let acc = 0;
      for (let r = 0; r < reps; r++) {
        const arr = new Array(N);
        for (let i = 0, j = 0; i < N; i++, j += 4) arr[i] = new Cls(data[j], data[j + 1], data[j + 2], data[j + 3]);
        acc += arr[N - 1].dot(arr[0]);
      }
      return acc;
    },
  },
  {
    name: 'create temp',
    desc: 'Allocate a point, use it, drop it. The props version may get its allocation optimized away.',
    run: (Cls, c, reps) => {
      const { data, N } = c;
      let acc = 0;
      for (let r = 0; r < reps; r++) {
        for (let i = 0, j = 0; i < N; i++, j += 4) {
          const p = new Cls(data[j], data[j + 1], data[j + 2], data[j + 3]);
          acc += p.dot(p);
        }
      }
      return acc;
    },
  },
  {
    name: 'add (out param)',
    desc: 'A[i].add(B[i], OUT[i]) over preallocated points. No allocation.',
    run: (Cls, c, reps) => {
      const { A, B, OUT, N } = c;
      for (let r = 0; r < reps; r++) for (let i = 0; i < N; i++) A[i].add(B[i], OUT[i]);
      return OUT[N - 1].dot(OUT[0]);
    },
  },
  {
    name: 'transform 4x4',
    desc: 'A[i].transform(M, OUT[i]) with a shared Float64Array matrix. No allocation.',
    run: (Cls, c, reps) => {
      const { A, OUT, M, N } = c;
      for (let r = 0; r < reps; r++) for (let i = 0; i < N; i++) A[i].transform(M, OUT[i]);
      return OUT[N - 1].dot(OUT[0]);
    },
  },
  {
    name: 'normalize',
    desc: 'A[i].normalize(OUT[i]). No allocation.',
    run: (Cls, c, reps) => {
      const { A, OUT, N } = c;
      for (let r = 0; r < reps; r++) for (let i = 0; i < N; i++) A[i].normalize(OUT[i]);
      return OUT[N - 1].dot(OUT[0]);
    },
  },
  {
    name: 'chain, allocating',
    desc: 'transform -> add -> normalize, three new points per element, result stored in R[i].',
    run: (Cls, c, reps) => {
      const { A, B, R, M, N } = c;
      for (let r = 0; r < reps; r++) {
        for (let i = 0; i < N; i++) {
          const t = A[i].transform(M, new Cls());
          const u = t.add(B[i], new Cls());
          R[i] = u.normalize(new Cls());
        }
      }
      return R[N - 1].dot(R[0]);
    },
  },
  {
    name: 'chain, in place',
    desc: 'transform -> add -> normalize all written into OUT[i]. Same math, zero allocation.',
    run: (Cls, c, reps) => {
      const { A, B, OUT, M, N } = c;
      for (let r = 0; r < reps; r++) {
        for (let i = 0; i < N; i++) {
          const o = OUT[i];
          A[i].transform(M, o);
          o.add(B[i], o);
          o.normalize(o);
        }
      }
      return OUT[N - 1].dot(OUT[0]);
    },
  },
  {
    name: 'read x,y,z,w',
    desc: 'Sum p.x + p.y + p.z + p.w from outside the class (accessors for the indexed variants).',
    run: (Cls, c, reps) => {
      const { A, N } = c;
      let acc = 0;
      for (let r = 0; r < reps; r++) {
        for (let i = 0; i < N; i++) { const p = A[i]; acc += p.x + p.y + p.z + p.w; }
      }
      return acc;
    },
  },
  {
    name: 'write x,y,z,w',
    desc: 'Assign p.x, p.y, p.z, p.w from outside the class (setters for the indexed variants).',
    run: (Cls, c, reps) => {
      const { A, N } = c;
      for (let r = 0; r < reps; r++) {
        const v = r * 0.5;
        for (let i = 0; i < N; i++) { const p = A[i]; p.x = v; p.y = v + 1; p.z = v + 2; p.w = v + 3; }
      }
      return A[N - 1].x + A[0].w;
    },
  },
];

// ---------------------------------------------------------------------------
// Harness
// ---------------------------------------------------------------------------

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeData(N, rnd) {
  const d = new Float64Array(N * 4);
  for (let i = 0; i < d.length; i += 4) {
    d[i] = rnd() * 20 - 10; d[i + 1] = rnd() * 20 - 10; d[i + 2] = rnd() * 20 - 10; d[i + 3] = 0.5 + rnd();
  }
  return d;
}

function makeMatrix(rnd) {
  const m = new Float64Array(16);
  for (let i = 0; i < 16; i++) m[i] = (i % 5 === 0 ? 1 : 0) + (rnd() - 0.5) * 0.2;
  return m;
}

function makeContext(Cls, N, data, M) {
  const A = new Array(N), B = new Array(N), OUT = new Array(N), R = new Array(N);
  for (let i = 0; i < N; i++) {
    const j = i * 4, k = ((i * 7 + 1) % N) * 4;
    A[i] = new Cls(data[j], data[j + 1], data[j + 2], data[j + 3]);
    B[i] = new Cls(data[k], data[k + 1], data[k + 2], data[k + 3]);
    OUT[i] = new Cls(0.5, 0.5, 0.5, 1.5);
    R[i] = new Cls(0.5, 0.5, 0.5, 1.5);
  }
  return { A, B, OUT, R, M, data, N };
}

// Recompile the function from source so each implementation gets separate type feedback.
// The tag makes the source string unique, which defeats V8's eval cache.
function cloneFn(fn, tag) {
  return (0, eval)(`'use strict';(${fn.toString()})/*${tag}*/`);
}

function stats(xs) {
  const s = [...xs].sort((a, b) => a - b);
  const q = p => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))];
  return { median: q(0.5), min: s[0], p25: q(0.25), p75: q(0.75) };
}

const nextTick = () => new Promise(r => setTimeout(r, 0));

/**
 * @param {object}   [opts]
 * @param {number}   [opts.N=10000]            points per array
 * @param {number}   [opts.opsPerSample=1e6]   element-operations per timed sample (sets repetitions)
 * @param {number}   [opts.samples=15]         timed samples per implementation
 * @param {number}   [opts.warmup=4]           untimed samples per implementation
 * @param {string[]} [opts.only]               scenario names to run (default: all)
 * @param {Function} [opts.onProgress]         ({scenario, done, total}) => void
 * @returns {Promise<{params, sink, results: Array<{name, desc, stats: {[impl]: {median,min,p25,p75}}}>}>}
 *          Times are nanoseconds per element-operation.
 */
export async function runBenchmarks(opts = {}) {
  const {
    N = 10000, opsPerSample = 1e6, samples = 15, warmup = 4, only = null, onProgress = () => {},
  } = opts;
  const reps = Math.max(1, Math.round(opsPerSample / N));
  const rnd = mulberry32(12345);
  const data = makeData(N, rnd);
  const M = makeMatrix(rnd);
  const implNames = Object.keys(IMPLS);
  const list = scenarios.filter(s => !only || only.includes(s.name));
  const results = [];
  let sink = 0;
  let done = 0;
  const total = list.length * (warmup + samples);

  for (const sc of list) {
    const ctxs = {}, fns = {}, times = {};
    for (const name of implNames) {
      ctxs[name] = makeContext(IMPLS[name], N, data, M);
      fns[name] = cloneFn(sc.run, name);
      times[name] = [];
    }
    for (let s = 0; s < warmup + samples; s++) {
      // Rotate run order each round so no implementation is always first or last.
      for (let k = 0; k < implNames.length; k++) {
        const name = implNames[(k + s) % implNames.length];
        const t0 = performance.now();
        sink += fns[name](IMPLS[name], ctxs[name], reps);
        const dt = performance.now() - t0;
        if (s >= warmup) times[name].push((dt * 1e6) / (reps * N));
      }
      onProgress({ scenario: sc.name, done: ++done, total });
      await nextTick(); // let the UI update and give GC a chance between samples
    }
    const st = {};
    for (const name of implNames) st[name] = stats(times[name]);
    results.push({ name: sc.name, desc: sc.desc, stats: st });
  }
  return { params: { N, reps, samples, warmup, opsPerSample }, sink, results };
}