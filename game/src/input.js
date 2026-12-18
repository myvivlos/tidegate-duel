import { CANVAS, LAYOUT } from './config.js';
import { getPlayerHandCardRects } from './render.js';
import { canPlayCard } from './rules.js';

function pointInRect(px, py, rect) {
  return (
    px >= rect.x &&
    px <= rect.x + rect.w &&
    py >= rect.y &&
    py <= rect.y + rect.h
  );
}

function toLogicalCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return { x: -1, y: -1 };
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS.width,
    y: ((clientY - rect.top) / rect.height) * CANVAS.height,
  };
}

/**
 * Attaches mouse/pointer and keyboard input handlers mapped to logical 1280x720 bounds.
 */
export function attachInput(canvas, state, handlers) {
  function findHoveredCard(px, py) {
    if (state.phase !== 'choose' || state.showHelp) return -1;
    const rects = getPlayerHandCardRects(state);
    for (let i = rects.length - 1; i >= 0; i--) {
      if (pointInRect(px, py, rects[i])) return i;
    }
    return -1;
  }

  function isInteractiveAt(px, py) {
    if (state.showHelp) {
      return pointInRect(px, py, LAYOUT.helpCloseBtn);
    }
    if (state.phase === 'title') {
      return (
        pointInRect(px, py, LAYOUT.titleBeginBtn) ||
        pointInRect(px, py, LAYOUT.titleRulesBtn)
      );
    }
    if (state.phase === 'win' || state.phase === 'lose') {
      return pointInRect(px, py, LAYOUT.endPlayAgainBtn);
    }
    if (
      pointInRect(px, py, LAYOUT.btnRules) ||
      pointInRect(px, py, LAYOUT.btnMute) ||
      pointInRect(px, py, LAYOUT.btnNew)
    ) {
      return true;
    }
    if (state.phase === 'choose') {
      if (pointInRect(px, py, LAYOUT.btnStoke) || pointInRect(px, py, LAYOUT.btnMend)) {
        return true;
      }
      const idx = findHoveredCard(px, py);
      if (idx >= 0) {
        const card = state.player.hand[idx];
        return Boolean(card && canPlayCard(card, state.player.resin, state.playerStoked));
      }
    }
    if (state.phase === 'resolve') {
      return (
        pointInRect(px, py, LAYOUT.btnNextTrick) ||
        pointInRect(px, py, LAYOUT.gateArea)
      );
    }
    return false;
  }

  function onPointerMove(e) {
    const { x, y } = toLogicalCoords(canvas, e.clientX, e.clientY);
    const nextHover = findHoveredCard(x, y);
    if (nextHover !== state.hoveredHandIndex) {
      state.hoveredHandIndex = nextHover;
      if (nextHover >= 0) {
        state.selectedHandIndex = nextHover;
        handlers.onHover();
      }
    }
    canvas.style.cursor = isInteractiveAt(x, y) ? 'pointer' : 'default';
  }

  function onPointerLeave() {
    state.hoveredHandIndex = -1;
    canvas.style.cursor = 'default';
  }

  function onClick(e) {
    handlers.unlockAudio();
    const { x, y } = toLogicalCoords(canvas, e.clientX, e.clientY);

    if (state.showHelp) {
      if (pointInRect(x, y, LAYOUT.helpCloseBtn) || pointInRect(x, y, LAYOUT.btnRules)) {
        handlers.toggleHelp(false);
      }
      return;
    }

    if (state.phase === 'title') {
      if (pointInRect(x, y, LAYOUT.titleBeginBtn)) {
        handlers.startGame();
      } else if (pointInRect(x, y, LAYOUT.titleRulesBtn)) {
        handlers.toggleHelp(true);
      }
      return;
    }

    if (state.phase === 'win' || state.phase === 'lose') {
      if (pointInRect(x, y, LAYOUT.endPlayAgainBtn)) {
        handlers.restartNewSeed();
      }
      return;
    }

    if (pointInRect(x, y, LAYOUT.btnRules)) {
      handlers.toggleHelp(true);
      return;
    }
    if (pointInRect(x, y, LAYOUT.btnMute)) {
      handlers.toggleMute();
      return;
    }
    if (pointInRect(x, y, LAYOUT.btnNew)) {
      handlers.restartNewSeed();
      return;
    }

    if (state.phase === 'choose') {
      if (pointInRect(x, y, LAYOUT.btnStoke)) {
        handlers.toggleStoke();
        return;
      }
      if (pointInRect(x, y, LAYOUT.btnMend)) {
        handlers.triggerMend();
        return;
      }
      const idx = findHoveredCard(x, y);
      if (idx >= 0) {
        const rects = getPlayerHandCardRects(state);
        handlers.playCard(idx, rects[idx]);
      }
      return;
    }

    if (state.phase === 'resolve') {
      if (
        pointInRect(x, y, LAYOUT.btnNextTrick) ||
        pointInRect(x, y, LAYOUT.gateArea)
      ) {
        handlers.nextTrick();
      }
    }
  }

  function onKeyDown(e) {
    handlers.unlockAudio();
    const key = e.key;

    if (key === 'Escape' && state.showHelp) {
      e.preventDefault();
      handlers.toggleHelp(false);
      return;
    }
    if (key === 'h' || key === 'H' || key === '?') {
      e.preventDefault();
      handlers.toggleHelp(!state.showHelp);
      return;
    }
    if (state.showHelp) return;

    if (key === 'm' || key === 'M') {
      e.preventDefault();
      handlers.toggleMute();
      return;
    }
    if (key === 'r' || key === 'R') {
      e.preventDefault();
      handlers.restartNewSeed();
      return;
    }

    if (state.phase === 'title') {
      if (key === 'Enter' || key === ' ') {
        e.preventDefault();
        handlers.startGame();
      }
      return;
    }

    if (state.phase === 'win' || state.phase === 'lose') {
      if (key === 'Enter' || key === ' ') {
        e.preventDefault();
        handlers.restartNewSeed();
      }
      return;
    }

    if (state.phase === 'resolve') {
      if (key === 'Enter' || key === ' ') {
        e.preventDefault();
        handlers.nextTrick();
      }
      return;
    }

    if (state.phase === 'choose') {
      if (key >= '1' && key <= '5') {
        const idx = Number.parseInt(key, 10) - 1;
        if (idx < state.player.hand.length) {
          e.preventDefault();
          state.selectedHandIndex = idx;
          const rects = getPlayerHandCardRects(state);
          handlers.playCard(idx, rects[idx]);
        }
        return;
      }
      if (key === 'ArrowLeft') {
        e.preventDefault();
        const len = state.player.hand.length;
        if (len > 0) {
          state.selectedHandIndex = (state.selectedHandIndex - 1 + len) % len;
          handlers.onHover();
        }
        return;
      }
      if (key === 'ArrowRight') {
        e.preventDefault();
        const len = state.player.hand.length;
        if (len > 0) {
          state.selectedHandIndex = (state.selectedHandIndex + 1) % len;
          handlers.onHover();
        }
        return;
      }
      if (key === 'Enter' || key === ' ') {
        e.preventDefault();
        const idx = state.selectedHandIndex;
        if (idx >= 0 && idx < state.player.hand.length) {
          const rects = getPlayerHandCardRects(state);
          handlers.playCard(idx, rects[idx]);
        }
        return;
      }
      if (key === 's' || key === 'S') {
        e.preventDefault();
        handlers.toggleStoke();
        return;
      }
      if (key === 'd' || key === 'D') {
        e.preventDefault();
        handlers.triggerMend();
      }
    }
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKeyDown);

  return () => {
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    canvas.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKeyDown);
  };
}
