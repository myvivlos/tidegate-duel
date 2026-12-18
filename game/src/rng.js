const DEFAULT_SEED = 9042;

/**
 * Normalizes a numeric or string seed into an unsigned 32-bit integer.
 */
export function normalizeSeed(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return (Math.floor(raw) >>> 0) || DEFAULT_SEED;
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    const trimmed = raw.trim();
    if (/^-?\d+$/.test(trimmed)) {
      const parsed = Number.parseInt(trimmed, 10);
      return (parsed >>> 0) || DEFAULT_SEED;
    }
    let h = 2166136261;
    for (let i = 0; i < trimmed.length; i++) {
      h ^= trimmed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) || DEFAULT_SEED;
  }
  return DEFAULT_SEED;
}

/**
 * Deterministic mulberry32 PRNG returning floats in [0, 1).
 */
export function createRng(seed) {
  let state = normalizeSeed(seed);
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher-Yates shuffle returning a new array without mutating the input.
 */
export function shuffleWithRng(items, rng) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Derives an independent deterministic sub-seed from a root seed and salt.
 */
export function forkSeed(seed, salt) {
  const base = normalizeSeed(seed);
  const s = String(salt);
  let h = base ^ 0x9e3779b9;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x85ebca6b);
  }
  return (h >>> 0) || 1;
}
