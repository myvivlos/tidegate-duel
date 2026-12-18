import { LAYOUT, PALETTE, RULES, SUITS, TIMING } from './config.js';
import { createRng, forkSeed, normalizeSeed } from './rng.js';
import { createDeck, drawCards, ensureOpeningHandPlayable, discardCard } from './deck.js';
import {
  maxResinForTurn,
  canPlayCard,
  canToggleStoke,
  canUseMend,
  cardTotalCost,
  resolveTrick,
  nextSideTracker,
} from './rules.js';
import { planTidecallerTurn } from './ai.js';

function createTracker() {
  return {
    streakSuit: null,
    streakCount: 0,
    lostLastTrick: false,
    lastPlayedValue: null,
  };
}

function createSideState(id) {
  return {
    id,
    light: RULES.startingLight,
    displayLight: RULES.startingLight,
    resin: RULES.startResin,
    maxResin: RULES.startResin,
    mendedThisTurn: false,
    draw: [],
    hand: [],
    discard: [],
    tracker: createTracker(),
  };
}

/**
 * Builds the initial match state on the title screen for a given seed.
 */
export function createMatchState(seed) {
  const normalized = normalizeSeed(seed);
  return {
    seed: normalized,
    phase: 'title',
    trick: 0,
    time: 0,
    frozenForShot: false,
    showHelp: false,
    muted: false,
    hoveredHandIndex: -1,
    selectedHandIndex: 0,
    playerStoked: false,
    player: createSideState('player'),
    ai: createSideState('ai'),
    aiPlan: null,
    lastClash: null,
    clashAnimT: 0,
    clashFlags: { flipAudio: false, impactAudio: false },
    clashStartRects: null,
    dealTweens: new Map(),
    shakeTime: 0,
    shakePower: 0,
    particles: [],
    popups: [],
    history: [],
    stats: {
      tricksWon: 0,
      tricksLost: 0,
      combosTriggered: 0,
      bestCombo: 0,
      totalDamageDealt: 0,
    },
    rngs: {
      playerDeck: createRng(forkSeed(normalized, 'player-deck')),
      aiDeck: createRng(forkSeed(normalized, 'ai-deck')),
      aiChoice: createRng(forkSeed(normalized, 'ai-choice')),
      fx: createRng(forkSeed(normalized, 'fx')),
    },
    audioQueue: [],
  };
}

function pushAudio(state, name, arg) {
  state.audioQueue.push({ name, arg });
}

function spawnBurst(state, x, y, color, count, speed = 160) {
  const rng = state.rngs.fx;
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const mag = speed * (0.35 + rng() * 0.85);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * mag,
      vy: Math.sin(angle) * mag - 25,
      r: 2.5 + rng() * 4,
      life: 0,
      maxLife: 0.45 + rng() * 0.45,
      color,
    });
  }
}

function spawnPopup(state, x, y, text, color) {
  state.popups.push({
    x,
    y,
    text,
    color,
    life: 0,
    maxLife: 1.05,
  });
}

/**
 * Starts or restarts a full duel from Trick 1 with a deterministic seed.
 */
export function startDuel(state, newSeed) {
  const seed = newSeed !== undefined ? normalizeSeed(newSeed) : state.seed;
  const fresh = createMatchState(seed);
  fresh.muted = state.muted;
  Object.assign(state, fresh);

  state.player.draw = createDeck('player', state.rngs.playerDeck);
  state.ai.draw = createDeck('ai', state.rngs.aiDeck);

  beginTurn(state);
}

/**
 * Begins the next trick: refills resin, draws back to 5, plans AI turn & emits Tell.
 */
export function beginTurn(state) {
  state.trick += 1;
  const maxResin = maxResinForTurn(state.trick);

  state.player.maxResin = maxResin;
  state.player.resin = maxResin;
  state.player.mendedThisTurn = false;

  state.ai.maxResin = maxResin;
  state.ai.resin = maxResin;
  state.ai.mendedThisTurn = false;

  state.playerStoked = false;
  state.lastClash = null;
  state.clashAnimT = 0;
  state.clashFlags = { flipAudio: false, impactAudio: false };
  state.clashStartRects = null;
  state.dealTweens.clear();
  state.popups = [];

  const pNeeded = Math.max(0, RULES.handSize - state.player.hand.length);
  const aNeeded = Math.max(0, RULES.handSize - state.ai.hand.length);

  const pDrawn = drawCards(state.player, pNeeded, state.rngs.playerDeck);
  drawCards(state.ai, aNeeded, state.rngs.aiDeck);

  if (state.trick === 1) {
    ensureOpeningHandPlayable(state.player, maxResin);
    ensureOpeningHandPlayable(state.ai, maxResin);
  }

  pDrawn.forEach((card, idx) => {
    state.dealTweens.set(card.id, {
      elapsed: -idx * TIMING.dealStagger,
      duration: TIMING.dealDuration,
    });
  });

  if (pDrawn.length > 0) {
    pushAudio(state, 'deal', pDrawn.length);
  }

  state.aiPlan = planTidecallerTurn(
    state.ai,
    state.player.tracker,
    state.player.light,
    state.rngs.aiChoice
  );

  if (state.selectedHandIndex >= state.player.hand.length) {
    state.selectedHandIndex = Math.max(0, state.player.hand.length - 1);
  }
  state.phase = 'choose';
}

/**
 * Toggles the Lampwright's Stoke Lantern (+2 power for 3 resin) before card play.
 */
export function togglePlayerStoke(state) {
  if (state.phase !== 'choose') return false;
  if (!canToggleStoke(state.player.hand, state.player.resin, state.playerStoked)) {
    return false;
  }
  state.playerStoked = !state.playerStoked;
  pushAudio(state, 'stoke', state.playerStoked);
  return true;
}

/**
 * Triggers Mend Lantern (+1 Light for 4 resin) once per turn while below max Light.
 */
export function triggerPlayerMend(state) {
  if (state.phase !== 'choose') return false;
  if (!canUseMend(state.player)) return false;

  state.player.resin -= RULES.mendCost;
  state.player.mendedThisTurn = true;
  state.player.light = Math.min(RULES.maxLight, state.player.light + RULES.mendHeal);

  if (state.playerStoked && !canToggleStoke(state.player.hand, state.player.resin, false)) {
    state.playerStoked = false;
  }

  const panel = LAYOUT.playerLightPanel;
  spawnBurst(state, panel.x + 110, panel.y + 98, PALETTE.lanternGold, 16, 130);
  spawnPopup(state, panel.x + 118, panel.y + 60, `+${RULES.mendHeal} LIGHT`, PALETTE.lanternCore);
  pushAudio(state, 'mend');
  return true;
}

/**
 * Plays a card from the Lampwright's hand onto the Gate Line and resolves the Tidecaller's reply.
 */
export function playPlayerCard(state, handIndex, options = {}) {
  const { instant = false, startRect = null } = options;
  if (state.phase !== 'choose') return false;

  const playerCard = state.player.hand[handIndex];
  if (!playerCard) return false;
  if (!canPlayCard(playerCard, state.player.resin, state.playerStoked)) return false;

  const aiPlan = state.aiPlan;
  const aiIdx = state.ai.hand.findIndex((c) => c.id === aiPlan.cardId);
  const aiCard = aiIdx >= 0 ? state.ai.hand.splice(aiIdx, 1)[0] : state.ai.hand.shift();

  state.player.hand.splice(handIndex, 1);

  const wasStoked = state.playerStoked;
  state.player.resin = Math.max(0, state.player.resin - cardTotalCost(playerCard, wasStoked));
  state.playerStoked = false;

  if (aiPlan.willMend && canUseMend(state.ai)) {
    state.ai.resin -= RULES.mendCost;
    state.ai.mendedThisTurn = true;
    state.ai.light = Math.min(RULES.maxLight, state.ai.light + RULES.mendHeal);
  }
  state.ai.resin = Math.max(0, state.ai.resin - cardTotalCost(aiCard, aiPlan.willStoke));

  const resolution = resolveTrick(
    playerCard,
    aiCard,
    state.player.tracker,
    state.ai.tracker,
    wasStoked,
    aiPlan.willStoke
  );

  if (resolution.winner === 'player') {
    state.ai.light = Math.max(0, state.ai.light - resolution.damage);
    state.stats.tricksWon += 1;
    state.stats.totalDamageDealt += resolution.damage;
  } else {
    state.player.light = Math.max(0, state.player.light - resolution.damage);
    state.stats.tricksLost += 1;
  }

  if (resolution.player.combos.total > 0) {
    state.stats.combosTriggered += 1;
    state.stats.bestCombo = Math.max(state.stats.bestCombo, resolution.player.combos.total);
  }

  state.player.tracker = nextSideTracker(
    state.player.tracker,
    playerCard,
    resolution.winner === 'player'
  );
  state.ai.tracker = nextSideTracker(
    state.ai.tracker,
    aiCard,
    resolution.winner === 'ai'
  );

  state.history.push({
    trick: state.trick,
    winner: resolution.winner,
    wasTie: resolution.wasTie,
    damage: resolution.damage,
    playerSuit: playerCard.suit,
    aiSuit: aiCard.suit,
  });

  state.lastClash = resolution;
  state.clashStartRects = {
    player: startRect ?? {
      cx: LAYOUT.playerHand.cx,
      cy: LAYOUT.playerHand.y + LAYOUT.playerHand.cardH / 2,
      w: LAYOUT.playerHand.cardW,
      h: LAYOUT.playerHand.cardH,
    },
    ai: {
      cx: LAYOUT.aiHandCenter.cx,
      cy: LAYOUT.aiHandCenter.y + LAYOUT.aiHandCenter.cardH / 2,
      w: LAYOUT.aiHandCenter.cardW,
      h: LAYOUT.aiHandCenter.cardH,
    },
  };

  if (instant) {
    state.clashAnimT = TIMING.totalClashAnim;
    state.clashFlags = { flipAudio: true, impactAudio: true };
    state.player.displayLight = state.player.light;
    state.ai.displayLight = state.ai.light;
    triggerClashImpactFx(state, resolution, false);
    if (state.ai.light <= 0) {
      state.phase = 'win';
    } else if (state.player.light <= 0) {
      state.phase = 'lose';
    } else {
      state.phase = 'resolve';
    }
  } else {
    state.clashAnimT = 0;
    state.clashFlags = { flipAudio: false, impactAudio: false };
    state.phase = 'clashAnim';
    pushAudio(state, 'snap');
  }

  if (state.selectedHandIndex >= state.player.hand.length) {
    state.selectedHandIndex = Math.max(0, state.player.hand.length - 1);
  }
  state.hoveredHandIndex = -1;
  return true;
}

function triggerClashImpactFx(state, resolution, showPopup = true) {
  const winColor = resolution.winner === 'player'
    ? SUITS[resolution.player.card.suit].light
    : SUITS[resolution.ai.card.suit].light;
  const targetCenter = resolution.winner === 'player'
    ? { x: LAYOUT.aiGateSlot.cx, y: LAYOUT.aiGateSlot.cy }
    : { x: LAYOUT.playerGateSlot.cx, y: LAYOUT.playerGateSlot.cy };

  spawnBurst(state, LAYOUT.clashMedallion.cx, LAYOUT.clashMedallion.cy, winColor, 18, 210);
  spawnBurst(state, targetCenter.x, targetCenter.y, PALETTE.lanternGold, 14, 150);

  if (showPopup) {
    const gaugeTarget = resolution.winner === 'player'
      ? LAYOUT.aiLightPanel
      : LAYOUT.playerLightPanel;
    spawnPopup(
      state,
      gaugeTarget.x + 160,
      gaugeTarget.y + 62,
      `-${resolution.damage} LIGHT`,
      resolution.winner === 'player' ? PALETTE.lanternCore : PALETTE.loseCrimson
    );
  }
  state.shakeTime = 0.24;
  state.shakePower = Math.min(8, 3 + resolution.damage * 0.8);
}

/**
 * Advances from the resolve state to either Win/Lose or the next trick.
 */
export function advanceFromResolve(state) {
  if (state.phase !== 'resolve') return false;
  if (state.lastClash) {
    discardCard(state.player, state.lastClash.player.card);
    discardCard(state.ai, state.lastClash.ai.card);
  }
  if (state.ai.light <= 0) {
    state.phase = 'win';
    pushAudio(state, 'victory');
    return true;
  }
  if (state.player.light <= 0) {
    state.phase = 'lose';
    pushAudio(state, 'defeat');
    return true;
  }
  beginTurn(state);
  return true;
}

/**
 * Advances animations, timers, particles, and state transitions by `dt` seconds.
 */
export function stepState(state, dt) {
  const clampedDt = Math.min(0.05, Math.max(0, dt));
  state.time += clampedDt;

  for (const [id, tween] of state.dealTweens.entries()) {
    tween.elapsed += clampedDt;
    if (tween.elapsed >= tween.duration) {
      state.dealTweens.delete(id);
    }
  }

  for (const side of [state.player, state.ai]) {
    const diff = side.light - side.displayLight;
    if (Math.abs(diff) < 0.04) {
      side.displayLight = side.light;
    } else {
      side.displayLight += diff * Math.min(1, clampedDt * 8);
    }
  }

  if (state.shakeTime > 0) {
    state.shakeTime = Math.max(0, state.shakeTime - clampedDt);
  }

  if (state.phase === 'clashAnim' && state.lastClash) {
    state.clashAnimT += clampedDt;
    const flipStart = TIMING.slideDuration;
    const impactAt = TIMING.slideDuration + TIMING.flipDuration;

    if (!state.clashFlags.flipAudio && state.clashAnimT >= flipStart) {
      state.clashFlags.flipAudio = true;
      pushAudio(state, 'flip');
    }

    if (!state.clashFlags.impactAudio && state.clashAnimT >= impactAt) {
      state.clashFlags.impactAudio = true;
      triggerClashImpactFx(state, state.lastClash);
      pushAudio(state, 'clash', state.lastClash.winner === 'player');
    }

    if (state.clashAnimT >= TIMING.totalClashAnim) {
      state.clashAnimT = TIMING.totalClashAnim;
      if (state.ai.light <= 0) {
        state.phase = 'win';
        pushAudio(state, 'victory');
      } else if (state.player.light <= 0) {
        state.phase = 'lose';
        pushAudio(state, 'defeat');
      } else {
        state.phase = 'resolve';
      }
    }
  }

  if (state.phase === 'win' && state.particles.length < 40 && state.rngs.fx() < clampedDt * 22) {
    state.particles.push({
      x: 240 + state.rngs.fx() * 800,
      y: 700,
      vx: (state.rngs.fx() - 0.5) * 35,
      vy: -(90 + state.rngs.fx() * 110),
      r: 2.5 + state.rngs.fx() * 3.5,
      life: 0,
      maxLife: 2.2 + state.rngs.fx() * 1.2,
      color: state.rngs.fx() > 0.35 ? PALETTE.lanternGold : PALETTE.lanternCore,
    });
  } else if (state.phase === 'lose' && state.particles.length < 45 && state.rngs.fx() < clampedDt * 28) {
    state.particles.push({
      x: 120 + state.rngs.fx() * 1040,
      y: -10,
      vx: -30,
      vy: 260 + state.rngs.fx() * 140,
      r: 1.8 + state.rngs.fx() * 1.5,
      life: 0,
      maxLife: 2.2,
      color: PALETTE.tidecallerGlow,
    });
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life += clampedDt;
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    if (state.phase !== 'win' && state.phase !== 'lose') {
      p.vy += 220 * clampedDt;
    }
    if (p.life >= p.maxLife) {
      state.particles.splice(i, 1);
    }
  }

  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.life += clampedDt;
    pop.y -= 34 * clampedDt;
    if (pop.life >= pop.maxLife) {
      state.popups.splice(i, 1);
    }
  }
}
