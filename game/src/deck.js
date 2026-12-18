import { DECK_SPEC } from './config.js';
import { shuffleWithRng } from './rng.js';

/**
 * Creates a deterministically shuffled 28-card deck for a duel side.
 */
export function createDeck(ownerId, rng) {
  const cards = DECK_SPEC.map((spec) => ({
    id: `${ownerId}-${spec.suit}-${spec.value}`,
    owner: ownerId,
    suit: spec.suit,
    value: spec.value,
    cost: spec.cost,
    name: spec.name,
  }));
  return shuffleWithRng(cards, rng);
}

/**
 * Draws up to `count` cards into `pileState.hand`, recycling discard if draw runs dry.
 */
export function drawCards(pileState, count, rng) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (pileState.draw.length === 0) {
      if (pileState.discard.length === 0) break;
      pileState.draw = shuffleWithRng(pileState.discard, rng);
      pileState.discard = [];
    }
    const card = pileState.draw.pop();
    if (!card) break;
    pileState.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

/**
 * Ensures the Turn 1 opening hand always contains at least one playable card within Turn 1 resin.
 */
export function ensureOpeningHandPlayable(pileState, maxTurn1Cost) {
  if (pileState.hand.some((c) => c.cost <= maxTurn1Cost)) return;
  const idx = pileState.draw.findIndex((c) => c.cost <= maxTurn1Cost);
  if (idx === -1 || pileState.hand.length === 0) return;
  const swappedOut = pileState.hand[pileState.hand.length - 1];
  pileState.hand[pileState.hand.length - 1] = pileState.draw[idx];
  pileState.draw[idx] = swappedOut;
}

/**
 * Moves a played card into the side's discard pile.
 */
export function discardCard(pileState, card) {
  if (card) pileState.discard.push(card);
}
