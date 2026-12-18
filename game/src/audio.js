/**
 * Procedural WebAudio sound synthesizer (zero external audio files).
 */
export function createAudioEngine() {
  const AudioCtx = typeof window !== 'undefined'
    ? (window.AudioContext || window.webkitAudioContext || null)
    : null;
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted || !AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, endFreq, duration, type = 'triangle', peakGain = 0.08, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peakGain, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  return {
    unlock() {
      ensureContext();
    },
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
    },
    isMuted() {
      return muted;
    },
    playDeal(count = 1) {
      const n = Math.min(5, Math.max(1, count));
      for (let i = 0; i < n; i++) {
        tone(220 + i * 28, 165 + i * 20, 0.07, 'sine', 0.045, i * 0.055);
      }
    },
    playHover() {
      tone(520, 610, 0.035, 'sine', 0.02);
    },
    playSnap() {
      tone(190, 95, 0.09, 'triangle', 0.09);
    },
    playFlip() {
      tone(340, 520, 0.11, 'sine', 0.05);
    },
    playStoke(active = true) {
      if (active) {
        tone(280, 440, 0.14, 'sawtooth', 0.04);
        tone(440, 560, 0.12, 'triangle', 0.05, 0.05);
      } else {
        tone(380, 240, 0.1, 'triangle', 0.04);
      }
    },
    playMend() {
      tone(440, 554, 0.14, 'sine', 0.06, 0);
      tone(554, 659, 0.18, 'sine', 0.06, 0.08);
    },
    playClash(playerWon) {
      if (playerWon) {
        tone(220, 140, 0.14, 'triangle', 0.09, 0);
        tone(330, 494, 0.18, 'triangle', 0.07, 0.03);
      } else {
        tone(175, 82, 0.22, 'sawtooth', 0.07, 0);
      }
    },
    playVictory() {
      [392, 494, 587, 784].forEach((freq, idx) => {
        tone(freq, freq * 1.01, 0.28, 'triangle', 0.07, idx * 0.11);
      });
    },
    playDefeat() {
      [294, 247, 196, 147].forEach((freq, idx) => {
        tone(freq, freq * 0.96, 0.3, 'sawtooth', 0.05, idx * 0.13);
      });
    },
  };
}
