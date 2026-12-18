import { RULES } from './config.js';
import { compareSuits, evaluateCombos, canPlayCard, canToggleStoke, canUseMend } from './rules.js';
import { startDuel, togglePlayerStoke, triggerPlayerMend, playPlayerCard, advanceFromResolve } from './state.js';

/**
 * Parses devhook query parameters (`?scene=title|play|win|lose&seed=<n>&trick=<n>`).
 */
export function parseDevParams(search) {
  const params = new URLSearchParams(search || '');
  const rawScene = params.get('scene');
  const scene =
    rawScene === 'title' || rawScene === 'play' || rawScene === 'win' || rawScene === 'lose'
      ? rawScene
      : null;
  const rawSeed = params.get('seed');
  const seed = rawSeed !== null && rawSeed !== '' ? Number.parseInt(rawSeed, 10) : 9042;
  const rawTrick = params.get('trick');
  const trick = rawTrick !== null && rawTrick !== '' ? Math.max(1, Number.parseInt(rawTrick, 10)) : 4;
  return {
    scene,
    seed: Number.isFinite(seed) ? seed : 9042,
    trick: Number.isFinite(trick) ? trick : 4,
  };
}

/**
 * Picks a real legal player action using either `'smart'` (Tell-countering) or `'reckless'` policy.
 */
export function chooseSimulatedPlayerMove(state, mode = 'smart') {
  const hand = state.player.hand;
  const tellSuit = state.aiPlan?.tell?.suit ?? 'stone';
  let best = { index: 0, stoke: false, mend: false, score: mode === 'smart' ? -1e9 : 1e9 };

  const shouldMend =
    mode === 'smart' &&
    canUseMend(state.player) &&
    state.player.light <= 12;

  const availResin = state.player.resin - (shouldMend ? RULES.mendCost : 0);

  for (let i = 0; i < hand.length; i++) {
    const card = hand[i];
    if (!canPlayCard(card, availResin, false)) continue;

    const combos = evaluateCombos(card, state.player.tracker);
    const suitCmp = compareSuits(card.suit, tellSuit);
    const canStoke =
      mode === 'smart' &&
      canToggleStoke(hand, availResin, false) &&
      availResin >= card.cost + RULES.stokeCost;

    const stokeOptions = canStoke ? [false, true] : [false];
    for (const stoke of stokeOptions) {
      let score = card.value + combos.total + suitCmp * 2.5;
      if (stoke) score += RULES.stokeBonus + 0.5;

      if (mode === 'smart') {
        if (score > best.score) best = { index: i, stoke, mend: shouldMend, score };
      } else {
        if (score < best.score) best = { index: i, stoke: false, mend: false, score };
      }
    }
  }

  return best;
}

function stepOneSimulatedTrick(state, mode, keepResolve = false) {
  const move = chooseSimulatedPlayerMove(state, mode);
  if (move.mend) triggerPlayerMend(state);
  if (move.stoke) togglePlayerStoke(state);
  playPlayerCard(state, move.index, { instant: true });
  if (!keepResolve && state.phase === 'resolve') {
    advanceFromResolve(state);
  }
}

/**
 * Drives the real state machine deterministically to the requested devhook scene.
 */
export function applyDevScene(state, params) {
  if (!params || !params.scene) return;
  const { scene, seed, trick } = params;
  state.frozenForShot = true;

  if (scene === 'title') {
    state.phase = 'title';
    state.seed = seed;
    state.time = 2.4;
    return;
  }

  if (scene === 'play') {
    startDuel(state, seed);
    for (let t = 1; t < trick; t++) {
      if (state.phase !== 'choose') break;
      stepOneSimulatedTrick(state, 'smart', false);
    }
    if (state.phase === 'choose') {
      stepOneSimulatedTrick(state, 'smart', true);
    }
    state.time = 2.6;
    return;
  }

  if (scene === 'win' || scene === 'lose') {
    const mode = scene === 'win' ? 'smart' : 'reckless';
    for (let attempt = 0; attempt < 20; attempt++) {
      startDuel(state, seed + attempt);
      for (let t = 0; t < 40 && state.phase === 'choose'; t++) {
        stepOneSimulatedTrick(state, mode, false);
      }
      if (state.phase === scene) break;
    }
    state.time = 3.2;
    if (scene === 'win') {
      for (let i = 0; i < 24; i++) {
        state.particles.push({
          x: 240 + (i * 33) % 800,
          y: 120 + (i * 47) % 520,
          vx: ((i % 5) - 2) * 14,
          vy: -60 - (i % 4) * 20,
          r: 2.5 + (i % 3),
          life: 0.4,
          maxLife: 2.6,
          color: i % 2 === 0 ? '#f4b942' : '#fff3c8',
        });
      }
    } else {
      for (let i = 0; i < 28; i++) {
        state.particles.push({
          x: 160 + (i * 37) % 960,
          y: 60 + (i * 43) % 560,
          vx: -25,
          vy: 260,
          r: 2.2,
          life: 0.4,
          maxLife: 2.2,
          color: '#55c1f5',
        });
      }
    }
  }
}
