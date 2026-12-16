import { exponential, mulberry32, type Rng } from "./rng";

/**
 * M/M/c queue: Poisson arrivals (rate λ), exponential service (rate μ per server), c servers,
 * first-come-first-served, infinite waiting room. Simulated by a genuine discrete-event
 * simulation: an event calendar holding the next arrival and the pending departures.
 */
export interface QueueSim {
  lambda: number;
  mu: number;
  c: number;
  rng: Rng;
  t: number;
  nextArrival: number;
  /** Departure times of customers in service (min-heap). */
  departures: number[];
  /** Arrival times of customers waiting in line (FIFO). */
  waiting: number[];
  waitingHead: number;
  arrivals: number;
  served: number;
  sumWait: number;
  /** Customers whose wait was strictly positive (estimates P(W > 0), cf. Erlang C). */
  waited: number;
  sumSojourn: number;
  /** Time integrals ∫ L_q dt and ∫ L dt for time-average queue lengths. */
  areaQ: number;
  areaN: number;
  busyArea: number;
  /** Per-customer service start bookkeeping: sojourn = wait + service, service is drawn at start. */
  serviceOf: Map<number, number>;
  trace: { t: number; q: number; n: number }[];
  traceLimit: number;
}

function heapPush(h: number[], v: number) {
  h.push(v);
  let i = h.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (h[p] <= h[i]) break;
    [h[p], h[i]] = [h[i], h[p]];
    i = p;
  }
}
function heapPop(h: number[]): number {
  const top = h[0];
  const last = h.pop()!;
  if (h.length) {
    h[0] = last;
    let i = 0;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let m = i;
      if (l < h.length && h[l] < h[m]) m = l;
      if (r < h.length && h[r] < h[m]) m = r;
      if (m === i) break;
      [h[m], h[i]] = [h[i], h[m]];
      i = m;
    }
  }
  return top;
}

export function createQueueSim(lambda: number, mu: number, c: number, seed: number, traceLimit = 4000): QueueSim {
  const rng = mulberry32(seed);
  return {
    lambda, mu, c, rng, t: 0,
    nextArrival: exponential(rng, lambda),
    departures: [], waiting: [], waitingHead: 0,
    arrivals: 0, served: 0, sumWait: 0, waited: 0, sumSojourn: 0,
    areaQ: 0, areaN: 0, busyArea: 0,
    serviceOf: new Map(), trace: [], traceLimit,
  };
}

export function queueLength(s: QueueSim): number {
  return s.waiting.length - s.waitingHead;
}

function startService(s: QueueSim, arrivalTime: number) {
  const wait = s.t - arrivalTime;
  const service = exponential(s.rng, s.mu);
  s.sumWait += wait;
  if (wait > 0) s.waited++;
  s.sumSojourn += wait + service;
  s.served++;
  heapPush(s.departures, s.t + service);
}

/** Process the next event (arrival or departure). */
export function processEvent(s: QueueSim): void {
  const nextDep = s.departures.length ? s.departures[0] : Infinity;
  const tNext = Math.min(s.nextArrival, nextDep);
  const dt = tNext - s.t;
  const q = queueLength(s);
  const inService = s.departures.length;
  s.areaQ += q * dt;
  s.areaN += (q + inService) * dt;
  s.busyArea += inService * dt;
  s.t = tNext;
  if (s.nextArrival <= nextDep) {
    s.arrivals++;
    if (s.departures.length < s.c) startService(s, s.t);
    else s.waiting.push(s.t);
    s.nextArrival = s.t + exponential(s.rng, s.lambda);
  } else {
    heapPop(s.departures);
    if (queueLength(s) > 0) {
      const a = s.waiting[s.waitingHead++];
      if (s.waitingHead > 4096 && s.waitingHead * 2 > s.waiting.length) {
        s.waiting = s.waiting.slice(s.waitingHead);
        s.waitingHead = 0;
      }
      startService(s, a);
    }
  }
  s.trace.push({ t: s.t, q: queueLength(s), n: queueLength(s) + s.departures.length });
  if (s.trace.length > s.traceLimit) s.trace.splice(0, s.trace.length - s.traceLimit);
}

/** Advance the simulation until `count` more customers have *started* service. */
export function runCustomers(s: QueueSim, count: number): void {
  const target = s.served + count;
  while (s.served < target) processEvent(s);
}

/**
 * Advance the simulation clock to exactly `tEnd`, processing every event before it and
 * accumulating the time-weighted statistics over the final partial interval.
 */
export function runUntil(s: QueueSim, tEnd: number, maxEvents = 1e6): void {
  let e = 0;
  while (e++ < maxEvents) {
    const nextDep = s.departures.length ? s.departures[0] : Infinity;
    if (Math.min(s.nextArrival, nextDep) > tEnd) break;
    processEvent(s);
  }
  if (tEnd > s.t && e < maxEvents) {
    const dt = tEnd - s.t;
    const q = queueLength(s);
    s.areaQ += q * dt;
    s.areaN += (q + s.departures.length) * dt;
    s.busyArea += s.departures.length * dt;
    s.t = tEnd;
  }
}

export interface QueueStats {
  meanWait: number;
  meanSojourn: number;
  meanQueue: number;
  meanInSystem: number;
  utilization: number;
  throughput: number;
  probWait: number;
}

export function queueStats(s: QueueSim): QueueStats {
  const T = s.t || 1;
  return {
    meanWait: s.served ? s.sumWait / s.served : 0,
    meanSojourn: s.served ? s.sumSojourn / s.served : 0,
    meanQueue: s.areaQ / T,
    meanInSystem: s.areaN / T,
    utilization: s.busyArea / (T * s.c),
    throughput: s.arrivals / T,
    probWait: s.served ? s.waited / s.served : 0,
  };
}

/** One-shot simulation of `customers` customers. */
export function simulateMMc(opts: { lambda: number; mu: number; c: number; customers: number; seed: number }): QueueStats {
  const s = createQueueSim(opts.lambda, opts.mu, opts.c, opts.seed, 1);
  runCustomers(s, opts.customers);
  return queueStats(s);
}

/** Erlang B blocking probability via the stable recursion B(k) = a B(k−1) / (k + a B(k−1)). */
export function erlangB(c: number, a: number): number {
  let b = 1;
  for (let k = 1; k <= c; k++) b = (a * b) / (k + a * b);
  return b;
}

/** Erlang C: probability an arriving customer must wait, P(W > 0), with offered load a = λ/μ < c. */
export function erlangC(c: number, a: number): number {
  if (a >= c) return 1;
  const b = erlangB(c, a);
  return (c * b) / (c - a * (1 - b));
}

export interface QueueAnalytic {
  rho: number;
  stable: boolean;
  probWait: number;
  Wq: number;
  W: number;
  Lq: number;
  L: number;
}

/** Analytic steady-state M/M/c metrics (Erlang C + Little's law L = λW). */
export function mmcAnalytic(lambda: number, mu: number, c: number): QueueAnalytic {
  const a = lambda / mu;
  const rho = a / c;
  if (rho >= 1) return { rho, stable: false, probWait: 1, Wq: Infinity, W: Infinity, Lq: Infinity, L: Infinity };
  const C = erlangC(c, a);
  const Wq = C / (c * mu - lambda);
  const W = Wq + 1 / mu;
  return { rho, stable: true, probWait: C, Wq, W, Lq: lambda * Wq, L: lambda * W };
}

/** M/M/1 special case: Wq = ρ / (μ − λ). */
export function mm1Wq(lambda: number, mu: number): number {
  return lambda / mu / (mu - lambda);
}
