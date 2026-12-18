import { RULES, SUITS } from './config.js';
import { compareSuits, evaluateCombos, canUseMend } from './rules.js';

/**
 * Produces an honest, counterable Tell line describing the Tidecaller's chosen card/intent.
 */
export function generateTidecallerTell(hand, plannedCard, willStoke, plannedCombos) {
  const suitName = SUITS[plannedCard.suit].name;
  const suitCount = hand.filter((c) => c.suit === plannedCard.suit).length;
  let text;

  if (plannedCombos.bulwark > 0) {
    text = `Amber tremor: Tidecaller readies a Stone Bulwark (+${plannedCombos.bulwark})!`;
  } else if (plannedCombos.streak > 0) {
    text = `Surging ${suitName}: Tidecaller presses a ${suitName} Streak (+${plannedCombos.streak})!`;
  } else if (plannedCombos.echo > 0) {
    text = `Hollow echo: Tidecaller mirrors a ${plannedCard.value} (${suitName})!`;
  } else {
    const noun = suitCount === 1 ? suitName : `${suitName} cards`;
    const verbBySuit = {
      ember: 'burns red',
      tide: 'glows blue',
      reed: 'shimmers green',
      stone: 'hums amber',
    };
    text = `Tidecaller's lantern ${verbBySuit[plannedCard.suit]}: it holds ${suitCount} ${noun}`;
  }

  if (willStoke) {
    text += ` · STOKING (+${RULES.stokeBonus})!`;
  }

  return {
    suit: plannedCard.suit,
    text,
    badge: willStoke ? `STOKE +${RULES.stokeBonus}` : `${suitName.toUpperCase()} ×${suitCount}`,
  };
}

/**
 * Chooses the Tidecaller's Mend, Stoke, and card play for the current turn, then emits its Tell.
 */
export function planTidecallerTurn(aiSide, playerTracker, playerLight, rng) {
  const willMend =
    canUseMend(aiSide) &&
    aiSide.light <= 10 &&
    playerLight > 5;

  const usableResin = aiSide.resin - (willMend ? RULES.mendCost : 0);
  const candidates = aiSide.hand.filter((c) => c.cost <= usableResin);
  const pool = candidates.length > 0 ? candidates : aiSide.hand;

  let bestOption = null;

  for (const card of pool) {
    const combos = evaluateCombos(card, aiSide.tracker);
    const canStokeThis = usableResin >= card.cost + RULES.stokeCost;
    const stokeModes = canStokeThis ? [false, true] : [false];

    for (const willStoke of stokeModes) {
      let score = card.value + combos.total;

      if (
        playerTracker.streakCount >= RULES.streakThreshold &&
        playerTracker.streakSuit &&
        compareSuits(card.suit, playerTracker.streakSuit) === 1
      ) {
        score += 2.6;
      }

      if (playerTracker.lostLastTrick && card.value >= 5) {
        score += 1.2;
      }

      if (willStoke) {
        score += RULES.stokeBonus;
        if (aiSide.light <= 12 || playerLight <= 8 || combos.total > 0) {
          score += 0.8;
        } else if (usableResin < 6) {
          score -= 0.4;
        }
      }

      score += (rng() - 0.5) * 0.4;

      if (!bestOption || score > bestOption.score) {
        bestOption = {
          cardId: card.id,
          card,
          combos,
          willStoke,
          willMend,
          score,
        };
      }
    }
  }

  const tell = generateTidecallerTell(
    aiSide.hand,
    bestOption.card,
    bestOption.willStoke,
    bestOption.combos
  );

  return {
    cardId: bestOption.cardId,
    card: bestOption.card,
    willStoke: bestOption.willStoke,
    willMend: bestOption.willMend,
    tell,
  };
}
