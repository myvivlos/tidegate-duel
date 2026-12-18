export const CANVAS = {
  width: 1280,
  height: 720,
};

export const RULES = {
  startingLight: 20,
  maxLight: 20,
  handSize: 5,
  startResin: 2,
  maxResin: 10,
  suitAdvantageBonus: 2,
  tieDamage: 1,
  streakThreshold: 2,
  streakBonus: 1,
  bulwarkBonus: 2,
  echoBonus: 2,
  stokeCost: 3,
  stokeBonus: 2,
  mendCost: 4,
  mendHeal: 1,
};

export const SUIT_ORDER = ['ember', 'reed', 'tide', 'stone'];

export const SUITS = {
  ember: {
    name: 'Ember',
    color: '#e64833',
    dark: '#8d1e12',
    light: '#ff9d78',
    outline: '#2a0a06',
    shape: 'flame',
    beats: 'reed',
  },
  tide: {
    name: 'Tide',
    color: '#2493d6',
    dark: '#0e4a75',
    light: '#87d8ff',
    outline: '#062033',
    shape: 'wave',
    beats: 'ember',
  },
  reed: {
    name: 'Reed',
    color: '#2eb86b',
    dark: '#145a33',
    light: '#8cf2b4',
    outline: '#072413',
    shape: 'leaf',
    beats: 'tide',
  },
  stone: {
    name: 'Stone',
    color: '#e09f24',
    dark: '#784e0b',
    light: '#ffe28f',
    outline: '#2b1a03',
    shape: 'hexagon',
    beats: null,
  },
};

export const DECK_SPEC = [
  { suit: 'ember', value: 1, cost: 1, name: 'Cinder Wick' },
  { suit: 'ember', value: 2, cost: 1, name: 'Brazier Spark' },
  { suit: 'ember', value: 3, cost: 1, name: 'Forge Coal' },
  { suit: 'ember', value: 4, cost: 2, name: 'Flare Glass' },
  { suit: 'ember', value: 5, cost: 2, name: 'Furnace Oil' },
  { suit: 'ember', value: 6, cost: 3, name: 'Kiln Brand' },
  { suit: 'ember', value: 7, cost: 3, name: 'Ninth Flame' },

  { suit: 'tide', value: 1, cost: 1, name: 'Salt Spray' },
  { suit: 'tide', value: 2, cost: 1, name: 'Bilge Drip' },
  { suit: 'tide', value: 3, cost: 1, name: 'Slipway Surge' },
  { suit: 'tide', value: 4, cost: 2, name: 'Harbour Swell' },
  { suit: 'tide', value: 5, cost: 2, name: 'Breakwater' },
  { suit: 'tide', value: 6, cost: 3, name: 'Riptide' },
  { suit: 'tide', value: 7, cost: 3, name: 'Abyssal Bore' },

  { suit: 'reed', value: 1, cost: 1, name: 'Marsh Shoot' },
  { suit: 'reed', value: 2, cost: 1, name: 'Sedge Knot' },
  { suit: 'reed', value: 3, cost: 1, name: 'Mooring Kelp' },
  { suit: 'reed', value: 4, cost: 2, name: 'Fen Briar' },
  { suit: 'reed', value: 5, cost: 2, name: 'Sluice Vine' },
  { suit: 'reed', value: 6, cost: 3, name: 'Thorn Snare' },
  { suit: 'reed', value: 7, cost: 3, name: 'Drowned Root' },

  { suit: 'stone', value: 1, cost: 1, name: 'Pebble Weight' },
  { suit: 'stone', value: 2, cost: 1, name: 'Mortar Block' },
  { suit: 'stone', value: 3, cost: 1, name: 'Quay Flag' },
  { suit: 'stone', value: 4, cost: 2, name: 'Bollard Iron' },
  { suit: 'stone', value: 5, cost: 2, name: 'Keystone' },
  { suit: 'stone', value: 6, cost: 3, name: 'Sea Wall' },
  { suit: 'stone', value: 7, cost: 3, name: 'Gate Monolith' },
];

export const PALETTE = {
  skyTop: '#08121b',
  skyHorizon: '#132a3a',
  waterDeep: '#0c202d',
  waterGlint: '#29657d',
  tableStone: '#152834',
  tableInner: '#1d3847',
  stoneBorder: '#335365',
  stoneDark: '#0a151c',
  lanternGold: '#f4b942',
  lanternCore: '#fff3c8',
  lanternEmber: '#df7e1c',
  tidecallerGlow: '#55c1f5',
  tidecallerCore: '#dff6ff',
  textLight: '#f5f0e2',
  textMuted: '#a4becb',
  cardFace: '#f8f2e4',
  cardInnerRim: '#d9ccb1',
  cardInk: '#111a22',
  cardBack: '#142636',
  cardBackTrim: '#c99438',
  winGold: '#f8c957',
  loseCrimson: '#df4b4b',
};

export const FONTS = {
  display: "'Georgia', 'Palatino Linotype', 'Times New Roman', serif",
  ui: "'Trebuchet MS', 'Segoe UI', 'Liberation Sans', sans-serif",
};

export const LAYOUT = {
  trickPlaque: { x: 18, y: 12, w: 224, h: 92 },
  btnRules: { x: 1056, y: 16, w: 72, h: 36 },
  btnMute: { x: 1134, y: 16, w: 62, h: 36 },
  btnNew: { x: 1202, y: 16, w: 60, h: 36 },

  aiDeck: { x: 276, y: 20, w: 72, h: 88 },
  aiHandCenter: { cx: 640, y: 4, cardW: 74, cardH: 98, gap: 12 },
  aiDiscard: { x: 932, y: 20, w: 72, h: 88 },

  tellBanner: { x: 268, y: 122, w: 744, h: 42 },

  playerLightPanel: { x: 18, y: 122, w: 222, h: 194 },
  playerResinPanel: { x: 18, y: 326, w: 222, h: 112 },
  btnStoke: { x: 18, y: 448, w: 222, h: 42 },
  btnMend: { x: 18, y: 498, w: 222, h: 42 },
  playerPilesPanel: { x: 18, y: 552, w: 222, h: 146 },

  aiLightPanel: { x: 1040, y: 122, w: 222, h: 194 },
  combosPanel: { x: 1040, y: 326, w: 222, h: 214 },
  trianglePanel: { x: 1040, y: 552, w: 222, h: 146 },

  gateArea: { x: 260, y: 174, w: 760, h: 306 },
  playerGateSlot: { cx: 486, cy: 296, w: 148, h: 204 },
  aiGateSlot: { cx: 794, cy: 296, w: 148, h: 204 },
  clashMedallion: { cx: 640, cy: 296, r: 52 },
  clashBanner: { x: 274, y: 416, w: 732, h: 52 },
  btnNextTrick: { x: 832, y: 422, w: 166, h: 40 },

  playerHand: {
    cx: 640,
    y: 504,
    cardW: 134,
    cardH: 186,
    gap: 18,
    hoverLift: 18,
    arcOffsets: [6, 2, 0, 2, 6],
    fanAngles: [-0.045, -0.022, 0, 0.022, 0.045],
  },

  titleBeginBtn: { x: 460, y: 544, w: 360, h: 66 },
  titleRulesBtn: { x: 520, y: 626, w: 240, h: 42 },
  endPlayAgainBtn: { x: 470, y: 590, w: 340, h: 64 },
  helpCloseBtn: { x: 540, y: 592, w: 200, h: 46 },
};

export const TIMING = {
  dealStagger: 0.065,
  dealDuration: 0.34,
  slideDuration: 0.30,
  flipDuration: 0.28,
  impactDuration: 0.22,
  totalClashAnim: 0.80,
};
