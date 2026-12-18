import { RULES, SUITS } from './config.js';

/**
 * Returns the maximum resin available on a given 1-based trick/turn number.
 */
export function maxResinForTurn(turn) {
  return Math.min(RULES.maxResin, RULES.startResin + Math.max(0, turn - 1));
}

/**
 * Compares two suits: returns 1 if suitA beats suitB, -1 if suitB beats suitA, 0 on wash.
 */
export function compareSuits(suitA, suitB) {
  if (suitA === suitB || suitA === 'stone' || suitB === 'stone') return 0;
  if (SUITS[suitA]?.beats === suitB) return 1;
  if (SUITS[suitB]?.beats === suitA) return -1;
  return 0;
}

/**
 * Evaluates all three combo rules for a candidate card against a side's combo tracker.
 */
export function evaluateCombos(card, sideTracker) {
  const streak =
    sideTracker.streakCount >= RULES.streakThreshold &&
    sideTracker.streakSuit === card.suit
      ? RULES.streakBonus
      : 0;
  const bulwark =
    sideTracker.lostLastTrick && card.suit === 'stone'
      ? RULES.bulwarkBonus
      : 0;
  const echo =
    sideTracker.lastPlayedValue !== null &&
    sideTracker.lastPlayedValue === card.value
      ? RULES.echoBonus
      : 0;

  const labels = [];
  if (streak > 0) labels.push(`STREAK +${streak}`);
  if (bulwark > 0) labels.push(`BULWARK +${bulwark}`);
  if (echo > 0) labels.push(`ECHO +${echo}`);

  return {
    streak,
    bulwark,
    echo,
    total: streak + bulwark + echo,
    labels,
  };
}

/**
 * Total resin cost for playing `card` with optional Stoke active.
 */
export function cardTotalCost(card, stoked) {
  return card.cost + (stoked ? RULES.stokeCost : 0);
}

/**
 * Checks whether a card is affordable with the current resin and stoke flag.
 */
export function canPlayCard(card, resin, stoked) {
  return resin >= cardTotalCost(card, stoked);
}

/**
 * Ensures toggling Stoke cannot leave the player unable to afford any card in hand.
 */
export function canToggleStoke(hand, resin, currentlyStoked) {
  if (currentlyStoked) return true;
  return hand.some((c) => resin >= c.cost + RULES.stokeCost);
}

/**
 * Ensures Mend is usable only below max Light, once per turn, and leaves enough resin for a card.
 */
export function canUseMend(side) {
  if (side.mendedThisTurn || side.light >= RULES.maxLight) return false;
  return side.hand.some((c) => side.resin - RULES.mendCost >= c.cost);
}

/**
 * Resolves a trick between Lampwright (`player`) and Tidecaller (`ai`).
 */
export function resolveTrick(playerCard, aiCard, playerTracker, aiTracker, playerStoked, aiStoked) {
  const suitCmp = compareSuits(playerCard.suit, aiCard.suit);
  const playerSuitBonus = suitCmp === 1 ? RULES.suitAdvantageBonus : 0;
  const aiSuitBonus = suitCmp === -1 ? RULES.suitAdvantageBonus : 0;

  const playerCombos = evaluateCombos(playerCard, playerTracker);
  const aiCombos = evaluateCombos(aiCard, aiTracker);

  const playerStokeBonus = playerStoked ? RULES.stokeBonus : 0;
  const aiStokeBonus = aiStoked ? RULES.stokeBonus : 0;

  const playerPower = playerCard.value + playerSuitBonus + playerCombos.total + playerStokeBonus;
  const aiPower = aiCard.value + aiSuitBonus + aiCombos.total + aiStokeBonus;

  const wasTie = playerPower === aiPower;
  const winner = playerPower >= aiPower ? 'player' : 'ai';
  const damage = wasTie ? RULES.tieDamage : Math.abs(playerPower - aiPower);

  const pLabel = `${SUITS[playerCard.suit].name} ${playerCard.value}`;
  const aLabel = `${SUITS[aiCard.suit].name} ${aiCard.value}`;
  let summary;
  if (wasTie) {
    summary = `GATE TILTS TO LAMP! ${pLabel} (${playerPower}) ties ${aLabel} (${aiPower}) · -${damage} Light`;
  } else if (winner === 'player') {
    summary = `LAMPWRIGHT WINS! ${pLabel} (${playerPower}) beats ${aLabel} (${aiPower}) · -${damage} Light`;
  } else {
    summary = `TIDECALLER WINS! ${aLabel} (${aiPower}) beats ${pLabel} (${playerPower}) · -${damage} Light`;
  }

  return {
    player: {
      card: playerCard,
      base: playerCard.value,
      suitBonus: playerSuitBonus,
      combos: playerCombos,
      stokeBonus: playerStokeBonus,
      power: playerPower,
    },
    ai: {
      card: aiCard,
      base: aiCard.value,
      suitBonus: aiSuitBonus,
      combos: aiCombos,
      stokeBonus: aiStokeBonus,
      power: aiPower,
    },
    winner,
    wasTie,
    damage,
    summary,
  };
}

/**
 * Updates a side's combo tracker after a trick finishes.
 */
export function nextSideTracker(prevTracker, playedCard, didWin) {
  let streakSuit = null;
  let streakCount = 0;
  if (didWin) {
    if (prevTracker.streakSuit === playedCard.suit) {
      streakSuit = playedCard.suit;
      streakCount = prevTracker.streakCount + 1;
    } else {
      streakSuit = playedCard.suit;
      streakCount = 1;
    }
  }
  return {
    streakSuit,
    streakCount,
    lostLastTrick: !didWin,
    lastPlayedValue: playedCard.value,
  };
}
