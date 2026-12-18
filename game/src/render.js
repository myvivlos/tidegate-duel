import { CANVAS, FONTS, LAYOUT, PALETTE, RULES, SUITS, SUIT_ORDER, TIMING } from './config.js';
import { canPlayCard, canToggleStoke, canUseMend, evaluateCombos } from './rules.js';

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function fillPanel(ctx, rect, fill = PALETTE.tableStone, stroke = PALETTE.stoneBorder, radius = 12) {
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = Math.min(1, Math.max(0, t));
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeOutCubic(t) {
  const x = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - x, 3);
}

/**
 * Draws a distinct vector suit glyph using both saturated colour and bold geometry.
 */
export function drawSuitGlyph(ctx, suit, cx, cy, r) {
  const meta = SUITS[suit];
  if (!meta) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (meta.shape === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.96);
    ctx.bezierCurveTo(r * 0.56, -r * 0.36, r * 0.88, r * 0.14, r * 0.62, r * 0.62);
    ctx.bezierCurveTo(r * 0.42, r * 0.92, -r * 0.42, r * 0.92, -r * 0.62, r * 0.62);
    ctx.bezierCurveTo(-r * 0.88, r * 0.14, -r * 0.56, -r * 0.36, 0, -r * 0.96);
    ctx.closePath();
    ctx.fillStyle = meta.color;
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, r * 0.09);
    ctx.strokeStyle = meta.outline;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -r * 0.42);
    ctx.bezierCurveTo(r * 0.34, 0, r * 0.38, r * 0.55, 0, r * 0.72);
    ctx.bezierCurveTo(-r * 0.38, r * 0.55, -r * 0.34, 0, 0, -r * 0.42);
    ctx.closePath();
    ctx.fillStyle = meta.light;
    ctx.fill();
  } else if (meta.shape === 'wave') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.84, r * 0.44);
    ctx.bezierCurveTo(-r * 0.92, -r * 0.36, -r * 0.25, -r * 0.92, r * 0.42, -r * 0.74);
    ctx.bezierCurveTo(r * 0.85, -r * 0.62, r * 0.92, -r * 0.1, r * 0.44, -r * 0.12);
    ctx.bezierCurveTo(r * 0.14, -r * 0.14, r * 0.16, -r * 0.4, r * 0.32, -r * 0.44);
    ctx.bezierCurveTo(r * 0.02, -r * 0.48, -r * 0.24, -r * 0.12, -r * 0.05, r * 0.22);
    ctx.bezierCurveTo(r * 0.18, r * 0.52, r * 0.64, r * 0.36, r * 0.86, r * 0.44);
    ctx.bezierCurveTo(r * 0.46, r * 0.86, -r * 0.52, r * 0.84, -r * 0.84, r * 0.44);
    ctx.closePath();
    ctx.fillStyle = meta.color;
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, r * 0.09);
    ctx.strokeStyle = meta.outline;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(r * 0.48, -r * 0.42, r * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = meta.light;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-r * 0.56, r * 0.48);
    ctx.quadraticCurveTo(0, r * 0.72, r * 0.56, r * 0.52);
    ctx.lineWidth = Math.max(1.4, r * 0.09);
    ctx.strokeStyle = meta.light;
    ctx.stroke();
  } else if (meta.shape === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.94);
    ctx.bezierCurveTo(r * 0.72, -r * 0.42, r * 0.74, r * 0.46, 0, r * 0.86);
    ctx.bezierCurveTo(-r * 0.74, r * 0.46, -r * 0.72, -r * 0.42, 0, -r * 0.94);
    ctx.closePath();
    ctx.fillStyle = meta.color;
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, r * 0.09);
    ctx.strokeStyle = meta.outline;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -r * 0.72);
    ctx.lineTo(0, r * 0.82);
    ctx.moveTo(0, -r * 0.15);
    ctx.lineTo(r * 0.34, -r * 0.34);
    ctx.moveTo(0, r * 0.2);
    ctx.lineTo(-r * 0.36, -r * 0.02);
    ctx.lineWidth = Math.max(1.5, r * 0.09);
    ctx.strokeStyle = meta.light;
    ctx.stroke();
  } else {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const px = Math.cos(a) * r * 0.88;
      const py = Math.sin(a) * r * 0.88;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = meta.color;
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, r * 0.09);
    ctx.strokeStyle = meta.outline;
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const px = Math.cos(a) * r * 0.52;
      const py = Math.sin(a) * r * 0.52;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = meta.light;
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws the nautical card back used for opponent hand and draw decks.
 */
export function drawCardBack(ctx, x, y, w, h) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = PALETTE.cardBack;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.cardBackTrim;
  ctx.stroke();

  roundRectPath(ctx, x + 6, y + 6, w - 12, h - 12, 7);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(244, 185, 66, 0.45)';
  ctx.stroke();

  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(w, h) * 0.24;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(244, 185, 66, 0.16)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.cardBackTrim;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.72);
  ctx.lineTo(cx + r * 0.52, cy);
  ctx.lineTo(cx, cy + r * 0.72);
  ctx.lineTo(cx - r * 0.52, cy);
  ctx.closePath();
  ctx.fillStyle = PALETTE.lanternGold;
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a high-contrast, thumbnail-legible face-up card.
 */
export function drawCardFace(ctx, card, x, y, w, h, opts = {}) {
  const {
    hovered = false,
    selected = false,
    affordable = true,
    comboLabels = [],
    stoked = false,
    scale = 1,
  } = opts;
  const suit = SUITS[card.suit];

  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (scale !== 1) ctx.scale(scale, scale);
  const ox = -w / 2;
  const oy = -h / 2;

  ctx.shadowColor = hovered || selected ? 'rgba(244, 185, 66, 0.55)' : 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = hovered || selected ? 18 : 10;
  ctx.shadowOffsetY = hovered ? 8 : 4;

  roundRectPath(ctx, ox, oy, w, h, 11);
  ctx.fillStyle = PALETTE.cardFace;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = hovered || selected ? 3.5 : 2.5;
  ctx.strokeStyle = hovered || selected ? PALETTE.lanternGold : suit.color;
  ctx.stroke();

  roundRectPath(ctx, ox + 5, oy + 5, w - 10, h - 10, 7);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = PALETTE.cardInnerRim;
  ctx.stroke();

  // Top-left giant value numeral
  const valFontSize = Math.round(w * 0.31);
  ctx.fillStyle = PALETTE.cardInk;
  ctx.font = `bold ${valFontSize}px ${FONTS.display}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(String(card.value), ox + 11, oy + 8);

  // Top-right resin cost medallion + pips
  const costR = Math.round(w * 0.13);
  const costCx = ox + w - costR - 9;
  const costCy = oy + costR + 9;
  ctx.beginPath();
  ctx.arc(costCx, costCy, costR, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.lanternGold;
  ctx.stroke();

  ctx.fillStyle = PALETTE.lanternCore;
  ctx.font = `bold ${Math.round(costR * 1.15)}px ${FONTS.ui}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(card.cost), costCx, costCy + 1);

  for (let p = 0; p < card.cost; p++) {
    const px = costCx - ((card.cost - 1) * 7) / 2 + p * 7;
    const py = costCy + costR + 7;
    ctx.beginPath();
    ctx.arc(px, py, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.lanternEmber;
    ctx.fill();
  }

  // Center medallion & suit glyph
  const glyphCy = oy + h * 0.49;
  const glyphR = Math.round(w * 0.255);
  ctx.beginPath();
  ctx.arc(0, glyphCy, glyphR * 1.15, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(17, 26, 34, 0.06)';
  ctx.fill();
  drawSuitGlyph(ctx, card.suit, 0, glyphCy, glyphR);

  // Bottom suit bar with card name
  const barH = Math.round(h * 0.185);
  const barY = oy + h - barH - 5;
  roundRectPath(ctx, ox + 5, barY, w - 10, barH, 6);
  ctx.fillStyle = suit.color;
  ctx.fill();

  ctx.fillStyle = card.suit === 'stone' ? '#2b1a03' : '#ffffff';
  ctx.font = `bold ${Math.max(10, Math.round(w * 0.098))}px ${FONTS.ui}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.name.toUpperCase(), 0, barY + barH / 2 + 0.5);

  if (!affordable) {
    roundRectPath(ctx, ox, oy, w, h, 11);
    ctx.fillStyle = 'rgba(8, 18, 27, 0.58)';
    ctx.fill();
  }

  if (affordable && comboLabels.length > 0) {
    const pillW = Math.min(w - 8, 112);
    roundRectPath(ctx, -pillW / 2, oy - 11, pillW, 20, 9);
    ctx.fillStyle = PALETTE.lanternGold;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = PALETTE.stoneDark;
    ctx.stroke();

    ctx.fillStyle = PALETTE.stoneDark;
    ctx.font = `bold 11px ${FONTS.ui}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(comboLabels[0], 0, oy - 1);
  } else if (stoked) {
    roundRectPath(ctx, -44, oy - 11, 88, 20, 9);
    ctx.fillStyle = PALETTE.lanternEmber;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 11px ${FONTS.ui}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STOKED +2', 0, oy - 1);
  }

  ctx.restore();
}

/**
 * Computes exact bounding rects for every card currently in the Lampwright's hand.
 */
export function getPlayerHandCardRects(state) {
  const hand = state.player.hand;
  const cfg = LAYOUT.playerHand;
  const n = hand.length;
  if (n === 0) return [];
  const totalW = n * cfg.cardW + (n - 1) * cfg.gap;
  const startX = cfg.cx - totalW / 2;

  return hand.map((card, i) => {
    const offsetIdx = i + Math.floor((5 - n) / 2);
    const arc = cfg.arcOffsets[Math.min(4, Math.max(0, offsetIdx))] ?? 0;
    const isHovered = state.hoveredHandIndex === i;
    const isSelected = state.selectedHandIndex === i && state.phase === 'choose';
    const lift = isHovered ? cfg.hoverLift : isSelected ? 6 : 0;

    let dealOffset = 0;
    const tween = state.dealTweens.get(card.id);
    if (tween) {
      if (tween.elapsed < 0) dealOffset = 150;
      else {
        const p = easeOutBack(tween.elapsed / tween.duration);
        dealOffset = (1 - p) * 140;
      }
    }

    return {
      x: startX + i * (cfg.cardW + cfg.gap),
      y: cfg.y + arc - lift + dealOffset,
      w: cfg.cardW,
      h: cfg.cardH,
      angle: isHovered ? 0 : (cfg.fanAngles[Math.min(4, Math.max(0, offsetIdx))] ?? 0),
    };
  });
}

function drawHangingLantern(ctx, x, y, lit, isNinth, time, dimFactor = 1) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x, y);
  ctx.strokeStyle = '#334d5c';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (lit) {
    const pulse = 0.88 + Math.sin(time * 3.1 + x * 0.05) * 0.12;
    const glowR = (isNinth ? 38 : 22) * pulse * dimFactor;
    const grad = ctx.createRadialGradient(x, y + 8, 2, x, y + 8, glowR);
    grad.addColorStop(0, 'rgba(255, 243, 200, 0.92)');
    grad.addColorStop(0.4, 'rgba(244, 185, 66, 0.42)');
    grad.addColorStop(1, 'rgba(244, 185, 66, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y + 8, glowR, 0, Math.PI * 2);
    ctx.fill();
  }

  roundRectPath(ctx, x - 6, y, 12, 16, 3);
  ctx.fillStyle = lit ? PALETTE.lanternGold : '#1c303c';
  ctx.fill();
  ctx.strokeStyle = '#0c1820';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawHarbourBackdrop(ctx, state) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
  skyGrad.addColorStop(0, PALETTE.skyTop);
  skyGrad.addColorStop(0.45, PALETTE.skyHorizon);
  skyGrad.addColorStop(1, PALETTE.waterDeep);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);

  // Harbour sea-gate arches silhouette across top
  ctx.save();
  ctx.fillStyle = '#0b1923';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(1280, 0);
  ctx.lineTo(1280, 118);
  ctx.lineTo(1060, 118);
  ctx.arc(960, 145, 95, -0.28, Math.PI + 0.28, true);
  ctx.lineTo(760, 118);
  ctx.arc(640, 160, 130, -0.32, Math.PI + 0.32, true);
  ctx.lineTo(420, 118);
  ctx.arc(320, 145, 95, -0.28, Math.PI + 0.28, true);
  ctx.lineTo(0, 118);
  ctx.closePath();
  ctx.fill();

  // Nine hanging lanterns across the bridge arch
  const litCount = state.phase === 'win'
    ? 9
    : state.phase === 'lose'
      ? 0
      : Math.min(9, Math.max(1, state.trick));
  for (let i = 0; i < 9; i++) {
    const lx = 260 + i * 95;
    const ly = 32 + Math.abs(i - 4) * 3;
    drawHangingLantern(
      ctx,
      lx,
      ly,
      i < litCount,
      i === 4,
      state.time,
      state.phase === 'win' ? 1.35 : 1
    );
  }

  // Subtle horizontal water glints
  ctx.strokeStyle = 'rgba(41, 101, 125, 0.22)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const wy = 190 + row * 95;
    const shift = Math.sin(state.time * 0.9 + row) * 18;
    ctx.beginPath();
    ctx.moveTo(270 + shift, wy);
    ctx.lineTo(410 + shift, wy);
    ctx.moveTo(860 - shift, wy + 18);
    ctx.lineTo(1000 - shift, wy + 18);
    ctx.stroke();
  }

  // Carved stone card table surface in center
  roundRectPath(ctx, 254, 170, 772, 314, 18);
  ctx.fillStyle = 'rgba(13, 28, 38, 0.86)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.stoneBorder;
  ctx.stroke();
  ctx.restore();
}

function drawLanternIcon(ctx, cx, cy, isPlayer, lightRatio) {
  ctx.save();
  const glowColor = isPlayer ? 'rgba(244, 185, 66, 0.45)' : 'rgba(85, 193, 245, 0.45)';
  const coreColor = isPlayer ? PALETTE.lanternGold : PALETTE.tidecallerGlow;

  if (lightRatio > 0) {
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34 * (0.5 + lightRatio * 0.6));
    grad.addColorStop(0, coreColor);
    grad.addColorStop(0.5, glowColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  roundRectPath(ctx, cx - 14, cy - 18, 28, 36, 6);
  ctx.fillStyle = lightRatio > 0 ? coreColor : '#1f303a';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = PALETTE.stoneDark;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - 18, cy - 18);
  ctx.lineTo(cx + 18, cy - 18);
  ctx.moveTo(cx - 16, cy + 18);
  ctx.lineTo(cx + 16, cy + 18);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#6f8794';
  ctx.stroke();
  ctx.restore();
}

function drawLanternGauge(ctx, rect, label, side, isPlayer, resinNote = null) {
  const accent = isPlayer ? PALETTE.lanternGold : PALETTE.tidecallerGlow;
  const numColor = isPlayer ? PALETTE.lanternCore : PALETTE.tidecallerCore;
  fillPanel(ctx, rect, PALETTE.tableStone, accent);

  ctx.fillStyle = accent;
  ctx.font = `bold 17px ${FONTS.ui}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + 12);

  const ratio = Math.max(0, side.displayLight / RULES.maxLight);
  drawLanternIcon(ctx, rect.x + 42, rect.y + 82, isPlayer, ratio);

  ctx.fillStyle = numColor;
  ctx.font = `bold 58px ${FONTS.display}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(side.light), rect.x + 76, rect.y + 84);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `bold 20px ${FONTS.ui}`;
  ctx.fillText(`/${RULES.maxLight}`, rect.x + 150, rect.y + 92);

  // 20-segment light bar
  const barX = rect.x + 16;
  const barY = rect.y + 132;
  const segW = 8;
  const gap = 1.5;
  for (let i = 0; i < RULES.maxLight; i++) {
    ctx.fillStyle = i < side.light ? accent : '#0d1a22';
    ctx.fillRect(barX + i * (segW + gap), barY, segW, 18);
  }

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `bold 13px ${FONTS.ui}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(
    resinNote ?? `LIGHT · ${side.light > 0 ? 'LIT' : 'EXTINGUISHED'}`,
    rect.x + rect.w / 2,
    rect.y + 162
  );
}

function drawTrickPlaque(ctx, state) {
  const r = LAYOUT.trickPlaque;
  fillPanel(ctx, r);

  ctx.fillStyle = PALETTE.lanternGold;
  ctx.font = `bold 23px ${FONTS.display}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`TRICK ${state.trick}`, r.x + 14, r.y + 12);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `bold 13px ${FONTS.ui}`;
  ctx.fillText(`SEED #${state.seed}`, r.x + 14, r.y + 42);

  const recent = state.history.slice(-7);
  for (let i = 0; i < recent.length; i++) {
    const h = recent[i];
    const px = r.x + 22 + i * 26;
    const py = r.y + 72;
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fillStyle = h.winner === 'player' ? PALETTE.lanternGold : PALETTE.tidecallerGlow;
    ctx.fill();
    ctx.fillStyle = PALETTE.stoneDark;
    ctx.font = `bold 10px ${FONTS.ui}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(h.winner === 'player' ? 'L' : 'T', px, py + 0.5);
  }
}

function drawTopButtons(ctx, state) {
  const btns = [
    { rect: LAYOUT.btnRules, label: 'RULES' },
    { rect: LAYOUT.btnMute, label: state.muted ? 'MUTE' : 'SFX' },
    { rect: LAYOUT.btnNew, label: 'NEW' },
  ];
  for (const b of btns) {
    fillPanel(ctx, b.rect, PALETTE.tableInner, PALETTE.stoneBorder, 8);
    ctx.fillStyle = PALETTE.textLight;
    ctx.font = `bold 13px ${FONTS.ui}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.rect.x + b.rect.w / 2, b.rect.y + b.rect.h / 2 + 1);
  }
}

function drawDeckStack(ctx, rect, count, label, isDiscard = false) {
  if (count > 0 && !isDiscard) {
    drawCardBack(ctx, rect.x + 3, rect.y - 3, rect.w, rect.h);
    drawCardBack(ctx, rect.x, rect.y, rect.w, rect.h);
  } else {
    fillPanel(ctx, rect, 'rgba(10, 21, 28, 0.72)', PALETTE.stoneBorder, 9);
  }
  roundRectPath(ctx, rect.x + 8, rect.y + rect.h / 2 - 22, rect.w - 16, 44, 7);
  ctx.fillStyle = 'rgba(8, 18, 27, 0.88)';
  ctx.fill();
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = `bold 17px ${FONTS.ui}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(count), rect.x + rect.w / 2, rect.y + rect.h / 2 - 7);
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `bold 11px ${FONTS.ui}`;
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 12);
}

function drawOpponentHand(ctx, state) {
  drawDeckStack(ctx, LAYOUT.aiDeck, state.ai.draw.length, 'DECK');
  drawDeckStack(ctx, LAYOUT.aiDiscard, state.ai.discard.length, 'DISC', true);

  const n = state.ai.hand.length;
  const cfg = LAYOUT.aiHandCenter;
  const totalW = n * cfg.cardW + Math.max(0, n - 1) * cfg.gap;
  const startX = cfg.cx - totalW / 2;

  for (let i = 0; i < n; i++) {
    const cx = startX + i * (cfg.cardW + cfg.gap) + cfg.cardW / 2;
    const cy = cfg.y + cfg.cardH / 2;
    const angle = (i - (n - 1) / 2) * 0.032;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    drawCardBack(ctx, -cfg.cardW / 2, -cfg.cardH / 2, cfg.cardW, cfg.cardH);
    ctx.restore();
  }

  ctx.fillStyle = PALETTE.textLight;
  ctx.font = `bold 11px ${FONTS.ui}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `TIDECALLER'S HAND · ${n} CARDS`,
    cfg.cx,
    cfg.y + cfg.cardH + 10
  );
}

function drawTellBanner(ctx, state) {
  const b = LAYOUT.tellBanner;
  const tell = state.aiPlan?.tell;
  const suitMeta = tell ? SUITS[tell.suit] : SUITS.stone;

  fillPanel(ctx, b, '#0e222f', suitMeta.color, 10);
  if (!tell) return;

  drawSuitGlyph(ctx, tell.suit, b.x + 28, b.y + b.h / 2, 14);

  ctx.fillStyle = PALETTE.textLight;
  ctx.font = `bold 18px ${FONTS.ui}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(tell.text, b.x + 54, b.y + b.h / 2 + 1);
}

function drawResinAndActions(ctx, state) {
  const r = LAYOUT.playerResinPanel;
  fillPanel(ctx, r, PALETTE.tableStone, PALETTE.lanternGold);

  const reserved = state.phase === 'choose' && state.playerStoked ? RULES.stokeCost : 0;
  const availAfterStoke = Math.max(0, state.player.resin - reserved);

  ctx.fillStyle = PALETTE.lanternGold;
  ctx.font = `bold 18px ${FONTS.ui}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`RESIN  ${availAfterStoke} / ${state.player.maxResin}`, r.x + 14, r.y + 12);

  for (let i = 0; i < RULES.maxResin; i++) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const dx = r.x + 30 + col * 40;
    const dy = r.y + 56 + row * 32;

    ctx.beginPath();
    ctx.arc(dx, dy, 11, 0, Math.PI * 2);
    if (i < availAfterStoke) {
      ctx.fillStyle = PALETTE.lanternGold;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = PALETTE.lanternCore;
      ctx.stroke();
    } else if (i < state.player.resin) {
      ctx.fillStyle = PALETTE.lanternEmber;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = PALETTE.lanternCore;
      ctx.stroke();
    } else if (i < state.player.maxResin) {
      ctx.fillStyle = '#0c1922';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = PALETTE.stoneBorder;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#091219';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#1f323e';
      ctx.stroke();
    }
  }

  // Stoke button
  const canStoke = state.phase === 'choose' &&
    canToggleStoke(state.player.hand, state.player.resin, state.playerStoked);
  const stokeBtn = LAYOUT.btnStoke;
  fillPanel(
    ctx,
    stokeBtn,
    state.playerStoked ? '#7b430e' : canStoke ? PALETTE.tableInner : '#0d1a22',
    state.playerStoked ? PALETTE.lanternGold : canStoke ? PALETTE.lanternEmber : '#233642',
    9
  );
  ctx.fillStyle = canStoke ? PALETTE.textLight : '#56707f';
  ctx.font = `bold 14px ${FONTS.ui}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    state.playerStoked ? 'STOKE ON (+2 PWR) [S]' : `STOKE +2 PWR (${RULES.stokeCost}R) [S]`,
    stokeBtn.x + stokeBtn.w / 2,
    stokeBtn.y + stokeBtn.h / 2 + 1
  );

  // Mend button
  const canMend = state.phase === 'choose' && canUseMend(state.player);
  const mendBtn = LAYOUT.btnMend;
  fillPanel(
    ctx,
    mendBtn,
    canMend ? PALETTE.tableInner : '#0d1a22',
    canMend ? PALETTE.lanternGold : '#233642',
    9
  );
  ctx.fillStyle = canMend ? PALETTE.textLight : '#56707f';
  ctx.fillText(
    state.player.mendedThisTurn ? 'MENDED THIS TURN' : `MEND +1 LIGHT (${RULES.mendCost}R) [D]`,
    mendBtn.x + mendBtn.w / 2,
    mendBtn.y + mendBtn.h / 2 + 1
  );

  // Player deck & discard panel
  const piles = LAYOUT.playerPilesPanel;
  fillPanel(ctx, piles);
  drawDeckStack(
    ctx,
    { x: piles.x + 24, y: piles.y + 28, w: 74, h: 92 },
    state.player.draw.length,
    'DECK'
  );
  drawDeckStack(
    ctx,
    { x: piles.x + 124, y: piles.y + 28, w: 74, h: 92 },
    state.player.discard.length,
    'DISCARD',
    true
  );
}

function drawCombosAndTriangle(ctx, state) {
  const c = LAYOUT.combosPanel;
  fillPanel(ctx, c);

  ctx.fillStyle = PALETTE.lanternGold;
  ctx.font = `bold 17px ${FONTS.ui}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('COMBOS', c.x + 14, c.y + 12);

  const tr = state.player.tracker;
  const rows = [
    {
      title: 'STREAK +1',
      desc: '2 wins, same suit',
      badge: tr.streakSuit
        ? `${SUITS[tr.streakSuit].name.toUpperCase()} ${tr.streakCount}/2`
        : '0/2',
      active: tr.streakCount >= RULES.streakThreshold,
    },
    {
      title: 'BULWARK +2',
      desc: 'Stone after loss',
      badge: tr.lostLastTrick ? 'READY!' : 'STANDBY',
      active: tr.lostLastTrick,
    },
    {
      title: 'ECHO +2',
      desc: 'Match last value',
      badge: tr.lastPlayedValue !== null ? `LAST: ${tr.lastPlayedValue}` : 'NONE',
      active: tr.lastPlayedValue !== null,
    },
  ];

  rows.forEach((row, idx) => {
    const ry = c.y + 44 + idx * 54;
    ctx.fillStyle = row.active ? PALETTE.lanternGold : PALETTE.textLight;
    ctx.font = `bold 14px ${FONTS.ui}`;
    ctx.textAlign = 'left';
    ctx.fillText(row.title, c.x + 14, ry);

    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = `12px ${FONTS.ui}`;
    ctx.fillText(row.desc, c.x + 14, ry + 19);

    ctx.fillStyle = row.active ? PALETTE.lanternCore : PALETTE.textMuted;
    ctx.font = `bold 12px ${FONTS.ui}`;
    ctx.textAlign = 'right';
    ctx.fillText(row.badge, c.x + c.w - 14, ry + 2);
  });

  // Suit triangle plaque
  const t = LAYOUT.trianglePanel;
  fillPanel(ctx, t);
  ctx.fillStyle = PALETTE.lanternGold;
  ctx.font = `bold 14px ${FONTS.ui}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('SUIT DUEL (+2)', t.x + t.w / 2, t.y + 10);

  const cx = t.x + t.w / 2;
  const pts = {
    ember: { x: cx - 58, y: t.y + 60 },
    reed: { x: cx, y: t.y + 52 },
    tide: { x: cx + 58, y: t.y + 60 },
    stone: { x: cx, y: t.y + 112 },
  };

  ctx.strokeStyle = PALETTE.lanternGold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pts.ember.x + 16, pts.ember.y - 3);
  ctx.lineTo(pts.reed.x - 16, pts.reed.y);
  ctx.moveTo(pts.reed.x + 16, pts.reed.y);
  ctx.lineTo(pts.tide.x - 16, pts.tide.y - 3);
  ctx.moveTo(pts.tide.x - 14, pts.tide.y + 12);
  ctx.quadraticCurveTo(cx, t.y + 94, pts.ember.x + 14, pts.ember.y + 12);
  ctx.stroke();

  drawSuitGlyph(ctx, 'ember', pts.ember.x, pts.ember.y, 15);
  drawSuitGlyph(ctx, 'reed', pts.reed.x, pts.reed.y, 15);
  drawSuitGlyph(ctx, 'tide', pts.tide.x, pts.tide.y, 15);
  drawSuitGlyph(ctx, 'stone', pts.stone.x - 36, pts.stone.y, 13);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `bold 12px ${FONTS.ui}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('STONE = WASH', pts.stone.x - 16, pts.stone.y + 1);
}

function drawPowerBadge(ctx, cx, cy, label, power, isWinner) {
  roundRectPath(ctx, cx - 68, cy - 16, 136, 32, 16);
  ctx.fillStyle = isWinner ? '#34240b' : '#0d1b24';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = isWinner ? PALETTE.lanternGold : PALETTE.stoneBorder;
  ctx.stroke();

  ctx.fillStyle = isWinner ? PALETTE.lanternCore : PALETTE.textLight;
  ctx.font = `bold 15px ${FONTS.ui}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${label}  ${power}`, cx, cy + 1);
}

function drawSlotOutline(ctx, slot, label) {
  const x = slot.cx - slot.w / 2;
  const y = slot.cy - slot.h / 2;
  roundRectPath(ctx, x, y, slot.w, slot.h, 12);
  ctx.fillStyle = 'rgba(8, 18, 27, 0.52)';
  ctx.fill();
  ctx.save();
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.stoneBorder;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `bold 13px ${FONTS.ui}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, slot.cx, slot.cy);
}

function drawAnimatedGateCard(ctx, card, startRect, targetSlot, animT, stoked, comboLabels) {
  const slideP = easeOutCubic(animT / TIMING.slideDuration);
  const flipStart = TIMING.slideDuration;
  const flipP = Math.min(1, Math.max(0, (animT - flipStart) / TIMING.flipDuration));

  const cx = startRect.cx + (targetSlot.cx - startRect.cx) * slideP;
  const cy = startRect.cy + (targetSlot.cy - startRect.cy) * slideP;
  const w = startRect.w + (targetSlot.w - startRect.w) * slideP;
  const h = startRect.h + (targetSlot.h - startRect.h) * slideP;

  const scaleX = flipP > 0 && flipP < 1 ? Math.max(0.06, Math.abs(Math.cos(flipP * Math.PI))) : 1;
  const showFace = flipP >= 0.5;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scaleX, 1);
  if (showFace) {
    drawCardFace(ctx, card, -w / 2, -h / 2, w, h, {
      affordable: true,
      stoked,
      comboLabels,
    });
  } else {
    drawCardBack(ctx, -w / 2, -h / 2, w, h);
  }
  ctx.restore();
}

function drawGateLine(ctx, state) {
  const pSlot = LAYOUT.playerGateSlot;
  const aSlot = LAYOUT.aiGateSlot;
  const med = LAYOUT.clashMedallion;

  drawSlotOutline(ctx, pSlot, 'LAMPWRIGHT GATE');
  drawSlotOutline(ctx, aSlot, 'TIDECALLER GATE');

  if (state.phase === 'choose' || !state.lastClash) {
    ctx.beginPath();
    ctx.arc(med.cx, med.cy, 38, 0, Math.PI * 2);
    ctx.fillStyle = '#0d1f2b';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = PALETTE.lanternGold;
    ctx.stroke();

    ctx.fillStyle = PALETTE.lanternCore;
    ctx.font = `bold 24px ${FONTS.display}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VS', med.cx, med.cy + 1);

    const b = LAYOUT.clashBanner;
    fillPanel(ctx, b, '#0e1d27', PALETTE.stoneBorder, 10);
    ctx.fillStyle = PALETTE.textLight;
    ctx.font = `bold 17px ${FONTS.ui}`;
    ctx.fillText(
      'Play a card onto the gate line [Click or 1-5] · Stoke [S] · Mend [D]',
      b.x + b.w / 2,
      b.y + b.h / 2 + 1
    );
    return;
  }

  const clash = state.lastClash;
  const pStart = state.clashStartRects?.player ?? pSlot;
  const aStart = state.clashStartRects?.ai ?? aSlot;

  if (state.phase === 'clashAnim') {
    drawAnimatedGateCard(
      ctx,
      clash.player.card,
      pStart,
      pSlot,
      state.clashAnimT,
      clash.player.stokeBonus > 0,
      clash.player.combos.labels
    );
    drawAnimatedGateCard(
      ctx,
      clash.ai.card,
      aStart,
      aSlot,
      state.clashAnimT,
      clash.ai.stokeBonus > 0,
      clash.ai.combos.labels
    );
    return;
  }

  // Resolved cards face-up in gate slots
  drawCardFace(
    ctx,
    clash.player.card,
    pSlot.cx - pSlot.w / 2,
    pSlot.cy - pSlot.h / 2,
    pSlot.w,
    pSlot.h,
    {
      selected: clash.winner === 'player',
      affordable: true,
      stoked: clash.player.stokeBonus > 0,
      comboLabels: clash.player.combos.labels,
    }
  );
  drawCardFace(
    ctx,
    clash.ai.card,
    aSlot.cx - aSlot.w / 2,
    aSlot.cy - aSlot.h / 2,
    aSlot.w,
    aSlot.h,
    {
      selected: clash.winner === 'ai',
      affordable: true,
      stoked: clash.ai.stokeBonus > 0,
      comboLabels: clash.ai.combos.labels,
    }
  );

  drawPowerBadge(ctx, pSlot.cx, 180, 'PWR', clash.player.power, clash.winner === 'player');
  drawPowerBadge(ctx, aSlot.cx, 180, 'PWR', clash.ai.power, clash.winner === 'ai');

  // Center Clash Burst Medallion
  const winColor = clash.winner === 'player' ? PALETTE.lanternGold : PALETTE.tidecallerGlow;
  ctx.save();
  ctx.beginPath();
  ctx.arc(med.cx, med.cy, med.r, 0, Math.PI * 2);
  ctx.fillStyle = '#0c1c27';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = winColor;
  ctx.stroke();

  ctx.fillStyle = clash.winner === 'player' ? PALETTE.lanternCore : PALETTE.loseCrimson;
  ctx.font = `bold 36px ${FONTS.display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`-${clash.damage}`, med.cx, med.cy - 8);

  ctx.fillStyle = PALETTE.textLight;
  ctx.font = `bold 13px ${FONTS.ui}`;
  ctx.fillText(clash.winner === 'player' ? 'TO TIDE →' : '← TO LAMP', med.cx, med.cy + 20);
  ctx.restore();

  // Clash Banner & Next Trick Button
  const b = LAYOUT.clashBanner;
  fillPanel(ctx, b, '#0e1d27', winColor, 10);
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = `bold 15px ${FONTS.ui}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(clash.summary, b.x + 14, b.y + b.h / 2 + 1);

  if (state.phase === 'resolve') {
    const nb = LAYOUT.btnNextTrick;
    fillPanel(ctx, nb, PALETTE.lanternGold, PALETTE.lanternCore, 9);
    ctx.fillStyle = PALETTE.stoneDark;
    ctx.font = `bold 14px ${FONTS.ui}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NEXT TRICK [SPACE]', nb.x + nb.w / 2, nb.y + nb.h / 2 + 1);
  }
}

function drawPlayerHand(ctx, state) {
  const rects = getPlayerHandCardRects(state);
  const hand = state.player.hand;

  hand.forEach((card, i) => {
    const rect = rects[i];
    if (!rect) return;
    const isHovered = state.hoveredHandIndex === i;
    const isSelected = state.selectedHandIndex === i && state.phase === 'choose';
    const affordable =
      state.phase !== 'choose' ||
      canPlayCard(card, state.player.resin, state.playerStoked);
    const combos = evaluateCombos(card, state.player.tracker);

    ctx.save();
    ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
    ctx.rotate(rect.angle);
    drawCardFace(ctx, card, -rect.w / 2, -rect.h / 2, rect.w, rect.h, {
      hovered: isHovered,
      selected: isSelected,
      affordable,
      comboLabels: combos.labels,
    });
    ctx.restore();

    // Key index badge below card
    const bx = rect.x + rect.w / 2;
    const by = 702;
    ctx.beginPath();
    ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.fillStyle = isHovered || isSelected ? PALETTE.lanternGold : '#0c1c27';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = PALETTE.stoneBorder;
    ctx.stroke();

    ctx.fillStyle = isHovered || isSelected ? PALETTE.stoneDark : PALETTE.textMuted;
    ctx.font = `bold 12px ${FONTS.ui}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), bx, by + 0.5);
  });
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.restore();
  }
}

function drawPopups(ctx, state) {
  for (const pop of state.popups) {
    const alpha = Math.max(0, 1 - pop.life / pop.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `bold 22px ${FONTS.display}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.stoneDark;
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }
}

function drawTitleScreen(ctx, state) {
  ctx.save();
  const scrim = ctx.createRadialGradient(640, 280, 60, 640, 360, 720);
  scrim.addColorStop(0, 'rgba(16, 39, 53, 0.35)');
  scrim.addColorStop(1, 'rgba(5, 12, 18, 0.85)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);

  ctx.fillStyle = PALETTE.lanternGold;
  ctx.font = `bold 72px ${FONTS.display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('TIDEGATE DUEL', 640, 36);

  ctx.fillStyle = PALETTE.lanternCore;
  ctx.font = `bold 26px ${FONTS.ui}`;
  ctx.fillText('THE NINTH LANTERN', 640, 114);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `17px ${FONTS.ui}`;
  ctx.fillText(
    'Read the Tidecaller’s tell, spend resin on combos, and burn its 20 Light to zero.',
    640,
    146
  );

  // 4 fanned showcase cards
  const showcase = [
    { suit: 'ember', value: 7, cost: 3, name: 'Ninth Flame' },
    { suit: 'reed', value: 5, cost: 2, name: 'Sluice Vine' },
    { suit: 'tide', value: 6, cost: 3, name: 'Riptide' },
    { suit: 'stone', value: 4, cost: 2, name: 'Bollard Iron' },
  ];
  const cardW = 148;
  const cardH = 206;
  const angles = [-0.14, -0.045, 0.045, 0.14];
  const xOffsets = [-236, -80, 80, 236];
  const yOffsets = [22, 0, 0, 22];

  showcase.forEach((card, idx) => {
    const cx = 640 + xOffsets[idx];
    const cy = 352 + yOffsets[idx] + Math.sin(state.time * 1.8 + idx) * 4;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angles[idx]);
    drawCardFace(ctx, card, -cardW / 2, -cardH / 2, cardW, cardH, {
      hovered: idx === 0,
      affordable: true,
    });
    ctx.restore();
  });

  // Begin button
  const b = LAYOUT.titleBeginBtn;
  fillPanel(ctx, b, PALETTE.lanternGold, PALETTE.lanternCore, 14);
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.font = `bold 28px ${FONTS.display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BEGIN DUEL', b.x + b.w / 2, b.y + b.h / 2 + 1);

  // How to play button
  const hb = LAYOUT.titleRulesBtn;
  fillPanel(ctx, hb, PALETTE.tableInner, PALETTE.stoneBorder, 10);
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = `bold 16px ${FONTS.ui}`;
  ctx.fillText('HOW TO PLAY [H]', hb.x + hb.w / 2, hb.y + hb.h / 2 + 1);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `bold 13px ${FONTS.ui}`;
  ctx.fillText(`SEED #${state.seed} · 28-CARD DECK · PRESS ENTER OR CLICK TO PLAY`, 640, 686);
  ctx.restore();
}

function drawEndScreen(ctx, state) {
  const isWin = state.phase === 'win';
  const accent = isWin ? PALETTE.winGold : PALETTE.loseCrimson;

  ctx.save();
  ctx.fillStyle = isWin ? 'rgba(8, 18, 26, 0.78)' : 'rgba(6, 11, 18, 0.84)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);

  if (isWin) {
    const rays = ctx.createRadialGradient(640, 210, 20, 640, 240, 520);
    rays.addColorStop(0, 'rgba(248, 201, 87, 0.34)');
    rays.addColorStop(1, 'rgba(248, 201, 87, 0)');
    ctx.fillStyle = rays;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  }

  ctx.fillStyle = accent;
  ctx.font = `bold 74px ${FONTS.display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(isWin ? 'VICTORY' : 'DEFEAT', 640, 56);

  ctx.fillStyle = PALETTE.textLight;
  ctx.font = `bold 24px ${FONTS.ui}`;
  ctx.fillText(
    isWin
      ? 'THE NINTH LANTERN BURNS BRIGHT OVER THE GATE!'
      : 'THE TIDE CLAIMS YOUR LANTERN · THE GATE IS DROWNED',
    640,
    144
  );

  // Summary plaque
  const box = { x: 250, y: 204, w: 780, h: 356 };
  fillPanel(ctx, box, '#0e1e29', accent, 16);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `bold 16px ${FONTS.ui}`;
  ctx.fillText('FINAL LIGHT SCORE', 485, 228);

  ctx.fillStyle = PALETTE.lanternCore;
  ctx.font = `bold 64px ${FONTS.display}`;
  ctx.fillText(`${state.player.light}  —  ${state.ai.light}`, 485, 258);

  ctx.fillStyle = PALETTE.textLight;
  ctx.font = `bold 15px ${FONTS.ui}`;
  ctx.fillText('LAMPWRIGHT          TIDECALLER', 485, 336);

  const statsLines = [
    `Tricks Played: ${state.trick}   ·   Tricks Won: ${state.stats.tricksWon}`,
    `Combos Triggered: ${state.stats.combosTriggered}   ·   Total Burn: ${state.stats.totalDamageDealt} Light`,
    `Seed: #${state.seed}`,
  ];
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `bold 16px ${FONTS.ui}`;
  statsLines.forEach((line, idx) => {
    ctx.fillText(line, 485, 392 + idx * 34);
  });

  // Trophy / final decisive card
  const trophyCard =
    (isWin ? state.lastClash?.player?.card : state.lastClash?.ai?.card) ??
    { suit: 'ember', value: 7, cost: 3, name: 'Ninth Flame' };
  drawCardFace(ctx, trophyCard, 800, 260, 152, 212, {
    selected: true,
    affordable: true,
  });
  ctx.fillStyle = accent;
  ctx.font = `bold 13px ${FONTS.ui}`;
  ctx.fillText('DECISIVE CARD', 876, 486);

  const btn = LAYOUT.endPlayAgainBtn;
  fillPanel(ctx, btn, accent, PALETTE.lanternCore, 14);
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.font = `bold 26px ${FONTS.display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isWin ? 'PLAY AGAIN' : 'TRY AGAIN', btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  ctx.restore();
}

function drawHowToPlayModal(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 11, 16, 0.86)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);

  const panel = { x: 180, y: 68, w: 920, h: 590 };
  fillPanel(ctx, panel, '#0f212d', PALETTE.lanternGold, 16);

  ctx.fillStyle = PALETTE.lanternGold;
  ctx.font = `bold 34px ${FONTS.display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('HOW TO PLAY · TIDEGATE DUEL', 640, 92);

  const lines = [
    ['LIGHT (20 HP)', 'Both start with 20 Light. First to 0 loses. Ties tilt to Lampwright (1 dmg).'],
    ['RESIN (2 -> 10)', 'Refills every turn (+1 max/turn). Cards cost 1–3 Resin. Hand refills to 5.'],
    ['SUIT TRIANGLE', 'Ember beats Reed, Reed beats Tide, Tide beats Ember (+2 Power). Stone is neutral.'],
    ['COMBO 1 · STREAK', 'Win 2 tricks in a row with the same suit -> next card of that suit gains +1.'],
    ['COMBO 2 · BULWARK', 'Lose a trick -> your Stone card on the very next trick gains +2 Power.'],
    ['COMBO 3 · ECHO', 'Play a card matching your previous trick’s printed value -> gains +2 Power.'],
    ['STOKE & MEND', 'Stoke (3R) adds +2 Power to this card. Mend (4R) restores +1 Light once/turn.'],
    ['THE TELL', 'Watch the Tidecaller’s lantern banner to read its suit or combo and counter it.'],
    ['CONTROLS', 'Click or 1-5 to play · Arrows+Enter · [S] Stoke · [D] Mend · [M] Mute · [R] New'],
  ];

  lines.forEach(([head, body], idx) => {
    const ly = 152 + idx * 46;
    ctx.fillStyle = PALETTE.lanternCore;
    ctx.font = `bold 15px ${FONTS.ui}`;
    ctx.textAlign = 'left';
    ctx.fillText(head, 224, ly);

    ctx.fillStyle = PALETTE.textLight;
    ctx.font = `15px ${FONTS.ui}`;
    ctx.fillText(body, 408, ly);
  });

  const closeBtn = LAYOUT.helpCloseBtn;
  fillPanel(ctx, closeBtn, PALETTE.lanternGold, PALETTE.lanternCore, 10);
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.font = `bold 18px ${FONTS.ui}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CLOSE [H / ESC]', closeBtn.x + closeBtn.w / 2, closeBtn.y + closeBtn.h / 2 + 1);
  ctx.restore();
}

/**
 * Renders the complete frame for the current state into the logical 1280x720 canvas.
 */
export function renderGame(ctx, state) {
  ctx.save();
  if (state.shakeTime > 0) {
    const sx = Math.sin(state.time * 68) * state.shakePower * (state.shakeTime / 0.24);
    const sy = Math.cos(state.time * 54) * state.shakePower * (state.shakeTime / 0.24);
    ctx.translate(sx, sy);
  }

  drawHarbourBackdrop(ctx, state);

  if (state.phase === 'title') {
    drawTitleScreen(ctx, state);
  } else {
    drawTrickPlaque(ctx, state);
    drawTopButtons(ctx, state);
    drawOpponentHand(ctx, state);
    drawTellBanner(ctx, state);

    drawLanternGauge(ctx, LAYOUT.playerLightPanel, 'LAMPWRIGHT', state.player, true);
    drawLanternGauge(
      ctx,
      LAYOUT.aiLightPanel,
      'TIDECALLER',
      state.ai,
      false,
      `RESIN ${state.ai.resin} / ${state.ai.maxResin}`
    );

    drawResinAndActions(ctx, state);
    drawCombosAndTriangle(ctx, state);
    drawParticles(ctx, state);
    drawGateLine(ctx, state);
    drawPlayerHand(ctx, state);
    if (state.phase === 'win' || state.phase === 'lose') {
      drawEndScreen(ctx, state);
      drawParticles(ctx, state);
    } else {
      drawPopups(ctx, state);
    }
  }

  if (state.showHelp) {
    drawHowToPlayModal(ctx);
  }

  ctx.restore();
}
