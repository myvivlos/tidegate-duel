import { CANVAS } from './config.js';
import {
  createMatchState,
  startDuel,
  togglePlayerStoke,
  triggerPlayerMend,
  playPlayerCard,
  advanceFromResolve,
  stepState,
} from './state.js';
import { createAudioEngine } from './audio.js';
import { renderGame } from './render.js';
import { attachInput } from './input.js';
import { parseDevParams, applyDevScene } from './devhook.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const devParams = parseDevParams(window.location.search);
const state = createMatchState(devParams.seed);
const audio = createAudioEngine();

if (devParams.scene) {
  applyDevScene(state, devParams);
}

function configureCanvasDpi() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(CANVAS.width * dpr);
  canvas.height = Math.round(CANVAS.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function flushAudioQueue() {
  while (state.audioQueue.length > 0) {
    const evt = state.audioQueue.shift();
    if (!evt) continue;
    if (evt.name === 'deal') audio.playDeal(evt.arg);
    else if (evt.name === 'snap') audio.playSnap();
    else if (evt.name === 'flip') audio.playFlip();
    else if (evt.name === 'stoke') audio.playStoke(evt.arg);
    else if (evt.name === 'mend') audio.playMend();
    else if (evt.name === 'clash') audio.playClash(evt.arg);
    else if (evt.name === 'victory') audio.playVictory();
    else if (evt.name === 'defeat') audio.playDefeat();
  }
}

let lastAnnouncement = '';
function updateAriaStatus() {
  const msg = `Phase ${state.phase}, Trick ${state.trick}, Lampwright ${state.player.light} Light, Tidecaller ${state.ai.light} Light`;
  if (msg !== lastAnnouncement) {
    lastAnnouncement = msg;
    statusEl.textContent = msg;
  }
}

const handlers = {
  unlockAudio() {
    audio.unlock();
  },
  onHover() {
    audio.playHover();
  },
  startGame() {
    state.frozenForShot = false;
    startDuel(state, state.seed);
    flushAudioQueue();
  },
  restartNewSeed() {
    state.frozenForShot = false;
    startDuel(state, state.seed + 1);
    flushAudioQueue();
  },
  toggleHelp(next) {
    state.showHelp = typeof next === 'boolean' ? next : !state.showHelp;
  },
  toggleMute() {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
  },
  toggleStoke() {
    state.frozenForShot = false;
    togglePlayerStoke(state);
    flushAudioQueue();
  },
  triggerMend() {
    state.frozenForShot = false;
    triggerPlayerMend(state);
    flushAudioQueue();
  },
  playCard(index, rect) {
    state.frozenForShot = false;
    const startRect = rect
      ? { cx: rect.x + rect.w / 2, cy: rect.y + rect.h / 2, w: rect.w, h: rect.h }
      : null;
    playPlayerCard(state, index, { instant: false, startRect });
    flushAudioQueue();
  },
  nextTrick() {
    state.frozenForShot = false;
    advanceFromResolve(state);
    flushAudioQueue();
  },
};

configureCanvasDpi();
window.addEventListener('resize', configureCanvasDpi);
attachInput(canvas, state, handlers);

window.__TIDEGATE_DEBUG__ = () => ({
  phase: state.phase,
  trick: state.trick,
  seed: state.seed,
  playerLight: state.player.light,
  aiLight: state.ai.light,
  playerResin: state.player.resin,
  playerHand: state.player.hand.length,
  aiHand: state.ai.hand.length,
  tell: state.aiPlan?.tell?.text ?? null,
});

renderGame(ctx, state);
updateAriaStatus();
window.__TIDEGATE_READY__ = true;

let prevTime = performance.now();
function frame(now) {
  const dt = (now - prevTime) / 1000;
  prevTime = now;
  if (!state.frozenForShot) {
    stepState(state, dt);
    flushAudioQueue();
  }
  renderGame(ctx, state);
  updateAriaStatus();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
