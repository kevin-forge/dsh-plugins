/* Settings model, persistence, palettes, and small pure helpers. */

const NS = 'dsh-jingjing-pet';
const STORAGE_KEY = 'jingjing.pet.settings.v1';
const SETTINGS_VERSION = 1;
/* Settings are small; refuse oversized or malformed browser storage instead of
 * parsing an attacker-controlled megabyte string into the page. */
const MAX_STORED_SETTINGS_CHARS = 256 * 1024;
const UNSAFE_PATH_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const UNSAFE_LOGO_CHARS = /[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069\u2028\u2029]/g;

const POSITION_IDS = ['bottom-left', 'bottom-right', 'free'];
const DOCK_POSITION_IDS = ['bottom-left', 'bottom-right'];
const DEFAULT_POSITION = 'free';
const PET_STAGE_WIDTH = 176;
const PET_STAGE_HEIGHT = 220;
const FREE_POSITION_EDGE = 24;
const PET_SIZE_IDS = ['normal', 'small', 'large'];
const DEFAULT_PET_SIZE = 'normal';
const PET_SIZE_SCALE = { normal: 1, small: 0.7, large: 1.2 };
/* All renderable faces, including temporary reactions such as gentle and pout. */
const EXPRESSION_IDS = ['gentle', 'smile', 'excited', 'love', 'shy', 'sad', 'sleepy', 'pout', 'thinking', 'focused'];
/* Base faces the user can pick in Complete settings. */
const BASE_EXPRESSION_IDS = ['smile', 'excited', 'love', 'shy', 'sad', 'sleepy', 'thinking', 'focused'];
const DEFAULT_EXPRESSION = 'smile';
/* In Outfit Mode the random base expression rolls to a new one every 5 min. */
const EXPRESSION_RANDOM_INTERVAL_MS = 5 * 60 * 1000;
/* original = the classic five-view 3D mode, gallery = the newer twenty-image
 * 3D mode (five front poses + fifteen rotation frames), card = the previous
 * 1:1 2.5D artwork, handdrawn = the switchable layered reference-art sprite. */
const ART_MODE_IDS = ['original', 'gallery', 'card', 'handdrawn'];
const DEFAULT_ART_MODE = 'handdrawn';
const ACTION_IDS = ['dance', 'run', 'cute'];
const PALETTE_IDS = ['ocean', 'sakura', 'mint', 'honey', 'lavender'];
const LOGO_IDS = ['whale', 'heart', 'star', 'shell', 'moon'];
const LOGO_RANDOM_IDS = ['whale', 'heart', 'star', 'shell', 'moon'];
const DEFAULT_OUTFIT_ENABLED = false;
const DEFAULT_OUTFIT_COLOR = 'ocean';
const DEFAULT_OUTFIT_LOGO = 'whale';
const USER_STATUS_IDS = ['normal', 'work', 'tired', 'energized', 'study', 'mystery'];
const DEFAULT_USER_STATUS = 'normal';
const FREQUENCY_IDS = ['soft', 'medium', 'chatty'];
const CLICK_SPEECH_GAP_MS = 300;
const BUBBLE_DURATION_SCALE = 1.6;
/* How transparent the speech-bubble panel is, in percent (0 = opaque). */
const DEFAULT_BUBBLE_TRANSPARENCY = 80;
const TIME_CARE_INTERVAL_MS = 5 * 60 * 1000;
const TIME_CARE_KEYS = ['morning', 'noon', 'evening', 'night'];

const PALETTE_DEFS = [
  { id: 'ocean', dress: '#22345f', bow: '#7cc9d9', accent: '#c9f2f3' },
  { id: 'sakura', dress: '#8a4262', bow: '#ffb3cb', accent: '#ffe1eb' },
  { id: 'mint', dress: '#25625d', bow: '#7edfc7', accent: '#c8fff0' },
  { id: 'honey', dress: '#7a5a2f', bow: '#ffd07a', accent: '#fff0c4' },
  { id: 'lavender', dress: '#4c3d8d', bow: '#c9b4ff', accent: '#ece4ff' },
];

const DEFAULT_SETTINGS = {
  version: SETTINGS_VERSION,
  visible: { enabled: true, mode: 'manual' },
  keepEntry: { enabled: true, mode: 'manual' },
  keepStatus: { enabled: true, mode: 'manual' },
  bubbleTransparency: { value: DEFAULT_BUBBLE_TRANSPARENCY, mode: 'manual' },
  position: {
    value: DEFAULT_POSITION,
    mode: 'manual',
    free: { x: 1, y: 1, seeded: false },
  },
  petSize: { value: DEFAULT_PET_SIZE, mode: 'manual' },
  art: { value: DEFAULT_ART_MODE, mode: 'manual' },
  expression: { value: DEFAULT_EXPRESSION, mode: 'manual' },
  speech: {
    enabled: true,
    mode: 'random',
    frequency: { value: 'medium', mode: 'manual' },
  },
  petting: { enabled: true, mode: 'manual' },
  tailWag: { enabled: true, mode: 'manual' },
  bubbles: { enabled: true, mode: 'random' },
  thoughts: { enabled: true, mode: 'manual' },
  hearts: { enabled: true, mode: 'manual' },
  actions: {
    enabled: true,
    mode: 'manual',
    current: { value: 'dance', mode: 'manual' },
  },
  outfit: {
    enabled: DEFAULT_OUTFIT_ENABLED,
    mode: 'manual',
    color: { value: DEFAULT_OUTFIT_COLOR, mode: 'manual' },
    logo: { value: DEFAULT_OUTFIT_LOGO, mode: 'manual' },
  },
  userStatus: {
    value: DEFAULT_USER_STATUS,
    mode: 'manual',
  },
  mood: { enabled: true, mode: 'manual' },
  extras: {
    routine: { enabled: true, mode: 'manual' },
    sound: { enabled: false, mode: 'manual' },
    feeding: { enabled: true, mode: 'manual' },
  },
};

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

function normalizeFreePoint(value, fallback = {}) {
  const source = value && typeof value === 'object' ? value : {};
  const fallbackX = clampNumber(fallback.x, 0, 1, 1);
  const fallbackY = clampNumber(fallback.y, 0, 1, 1);
  return {
    x: clampNumber(source.x, 0, 1, fallbackX),
    y: clampNumber(source.y, 0, 1, fallbackY),
  };
}

/* Free placement stores a normalized point in the usable travel area:
 * (0, 0) is the top-left corner, (1, 1) the bottom-right corner. The pet's
 * own width/height and a small edge margin are subtracted so it always stays
 * fully inside the Harness viewport. */
function freeAxisRange(viewportSize, petSize, edge) {
  const start = Math.max(0, viewportSize - petSize);
  const margin = Math.min(edge, start / 2);
  return { min: margin, max: start - margin };
}

function freePositionPixels(point, viewportWidth, viewportHeight, petWidth = PET_STAGE_WIDTH, petHeight = PET_STAGE_HEIGHT, edge = FREE_POSITION_EDGE) {
  const normalized = normalizeFreePoint(point);
  const xRange = freeAxisRange(viewportWidth, petWidth, edge);
  const yRange = freeAxisRange(viewportHeight, petHeight, edge);
  return {
    left: xRange.min + normalized.x * (xRange.max - xRange.min),
    top: yRange.min + normalized.y * (yRange.max - yRange.min),
  };
}

function freePointFromPixels(left, top, viewportWidth, viewportHeight, petWidth = PET_STAGE_WIDTH, petHeight = PET_STAGE_HEIGHT, edge = FREE_POSITION_EDGE) {
  const xRange = freeAxisRange(viewportWidth, petWidth, edge);
  const yRange = freeAxisRange(viewportHeight, petHeight, edge);
  const spanX = xRange.max - xRange.min;
  const spanY = yRange.max - yRange.min;
  const x = spanX > 0 ? clampNumber((Number(left) - xRange.min) / spanX, 0, 1, null) : null;
  const y = spanY > 0 ? clampNumber((Number(top) - yRange.min) / spanY, 0, 1, null) : null;
  return {
    x: x == null ? 0.5 : x,
    y: y == null ? 0.5 : y,
  };
}

function freePositionStyle(point, edge = FREE_POSITION_EDGE, petWidth = PET_STAGE_WIDTH, petHeight = PET_STAGE_HEIGHT) {
  const normalized = normalizeFreePoint(point);
  const offset = (pixels) => {
    const rounded = Math.round(pixels * 1000) / 1000;
    return `${rounded < 0 ? '-' : '+'} ${Math.abs(rounded)}px`;
  };
  return {
    left: `calc(${(normalized.x * 100).toFixed(4)}% ${offset(edge * (1 - 2 * normalized.x) - normalized.x * petWidth)})`,
    top: `calc(${(normalized.y * 100).toFixed(4)}% ${offset(edge * (1 - 2 * normalized.y) - normalized.y * petHeight)})`,
  };
}

function randomInt(min, max, rng = Math.random) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pickRandom(items, rng = Math.random) {
  if (!Array.isArray(items) || items.length === 0) return undefined;
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))];
}

function pickDifferent(items, current, rng = Math.random) {
  if (!Array.isArray(items) || items.length === 0) return current;
  if (items.length === 1) return items[0];
  const pool = items.filter((item) => item !== current);
  return pickRandom(pool.length > 0 ? pool : items, rng);
}

function oneOf(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

function asMode(value, fallback = 'manual') {
  return value === 'random' ? 'random' : value === 'manual' ? 'manual' : fallback;
}

function asBool(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}

function sanitizeHex(value, fallback = '#5b7fdb') {
  const raw = String(value == null ? '' : value).slice(0, 64).trim();
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`.toLowerCase();
  }
  return fallback;
}

function sanitizeLogoText(value) {
  if (value == null) return '';
  const limited = String(value).slice(0, 1024).replace(UNSAFE_LOGO_CHARS, '').trim();
  return Array.from(limited).slice(0, 4).join('');
}

function sanitizeSettings(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const visible = source.visible && typeof source.visible === 'object' ? source.visible : {};
  const keepEntry = source.keepEntry && typeof source.keepEntry === 'object' ? source.keepEntry : {};
  const keepStatus = source.keepStatus && typeof source.keepStatus === 'object' ? source.keepStatus : {};
  const bubbleTransparency = source.bubbleTransparency && typeof source.bubbleTransparency === 'object' ? source.bubbleTransparency : {};
  const position = source.position && typeof source.position === 'object' ? source.position : {};
  const positionFree = position.free && typeof position.free === 'object' ? position.free : {};
  const freePoint = normalizeFreePoint(positionFree);
  const petSize = source.petSize && typeof source.petSize === 'object' ? source.petSize : {};
  const art = source.art && typeof source.art === 'object' ? source.art : {};
  const artValue = oneOf(art.value, ART_MODE_IDS, DEFAULT_ART_MODE);
  const expression = source.expression && typeof source.expression === 'object' ? source.expression : {};
  const speech = source.speech && typeof source.speech === 'object' ? source.speech : {};
  const speechFreq = speech.frequency && typeof speech.frequency === 'object' ? speech.frequency : {};
  const petting = source.petting && typeof source.petting === 'object' ? source.petting : {};
  const tailWag = source.tailWag && typeof source.tailWag === 'object' ? source.tailWag : {};
  const bubbles = source.bubbles && typeof source.bubbles === 'object' ? source.bubbles : {};
  const thoughts = source.thoughts && typeof source.thoughts === 'object' ? source.thoughts : {};
  const hearts = source.hearts && typeof source.hearts === 'object' ? source.hearts : {};
  const actions = source.actions && typeof source.actions === 'object' ? source.actions : {};
  const actionCurrent = actions.current && typeof actions.current === 'object' ? actions.current : {};
  const outfit = source.outfit && typeof source.outfit === 'object' ? source.outfit : {};
  const outfitColor = outfit.color && typeof outfit.color === 'object' ? outfit.color : {};
  const outfitLogo = outfit.logo && typeof outfit.logo === 'object' ? outfit.logo : {};
  const userStatus = source.userStatus && typeof source.userStatus === 'object' ? source.userStatus : {};
  const mood = source.mood && typeof source.mood === 'object' ? source.mood : {};
  const extras = source.extras && typeof source.extras === 'object' ? source.extras : {};
  const routine = extras.routine && typeof extras.routine === 'object' ? extras.routine : {};
  const sound = extras.sound && typeof extras.sound === 'object' ? extras.sound : {};
  const feeding = extras.feeding && typeof extras.feeding === 'object' ? extras.feeding : {};

  return {
    version: SETTINGS_VERSION,
    visible: {
      /* The old hide toggle lived beside the system-settings entry. Now that
       * both are gone, recover any previously hidden pet at load time so an
       * upgrade can never leave the user without access to its settings. */
      enabled: true,
      mode: asMode(visible.mode, 'manual'),
    },
    keepEntry: {
      enabled: asBool(keepEntry.enabled, true),
      mode: asMode(keepEntry.mode, 'manual'),
    },
    keepStatus: {
      enabled: asBool(keepStatus.enabled, true),
      mode: asMode(keepStatus.mode, 'manual'),
    },
    bubbleTransparency: {
      value: Math.round(clampNumber(bubbleTransparency.value, 0, 100, DEFAULT_BUBBLE_TRANSPARENCY)),
      mode: asMode(bubbleTransparency.mode, 'manual'),
    },
    position: {
      value: oneOf(position.value, POSITION_IDS, DEFAULT_POSITION),
      mode: asMode(position.mode, 'manual'),
      free: {
        x: freePoint.x,
        y: freePoint.y,
        seeded: asBool(positionFree.seeded, false),
      },
    },
    petSize: {
      value: oneOf(petSize.value, PET_SIZE_IDS, DEFAULT_PET_SIZE),
      mode: asMode(petSize.mode, 'manual'),
    },
    art: {
      value: artValue,
      mode: asMode(art.mode, 'manual'),
    },
    expression: {
      value: oneOf(expression.value, BASE_EXPRESSION_IDS, DEFAULT_EXPRESSION),
      /* Random only exists in Outfit Mode; leaving the mode cancels it. */
      mode: artValue === 'handdrawn' ? asMode(expression.mode, 'manual') : 'manual',
    },
    speech: {
      enabled: asBool(speech.enabled, true),
      mode: asMode(speech.mode, 'random'),
      frequency: {
        value: oneOf(speechFreq.value, FREQUENCY_IDS, 'medium'),
        mode: asMode(speechFreq.mode, 'manual'),
      },
    },
    petting: {
      enabled: asBool(petting.enabled, true),
      mode: asMode(petting.mode, 'manual'),
    },
    tailWag: {
      enabled: asBool(tailWag.enabled, true),
      mode: asMode(tailWag.mode, 'manual'),
    },
    bubbles: {
      enabled: asBool(bubbles.enabled, true),
      mode: asMode(bubbles.mode, 'random'),
    },
    thoughts: {
      enabled: asBool(thoughts.enabled, true),
      mode: asMode(thoughts.mode, 'manual'),
    },
    hearts: {
      enabled: asBool(hearts.enabled, true),
      mode: asMode(hearts.mode, 'manual'),
    },
    actions: {
      enabled: asBool(actions.enabled, true),
      mode: asMode(actions.mode, 'manual'),
      current: {
        value: oneOf(actionCurrent.value, ACTION_IDS, 'dance'),
        mode: asMode(actionCurrent.mode, 'manual'),
      },
    },
    outfit: {
      enabled: asBool(outfit.enabled, DEFAULT_OUTFIT_ENABLED),
      mode: asMode(outfit.mode, 'manual'),
      color: {
        value: oneOf(outfitColor.value, PALETTE_IDS, DEFAULT_OUTFIT_COLOR),
        mode: asMode(outfitColor.mode, 'manual'),
      },
      logo: {
        value: oneOf(outfitLogo.value, LOGO_IDS, DEFAULT_OUTFIT_LOGO),
        mode: asMode(outfitLogo.mode, 'manual'),
      },
    },
    userStatus: {
      value: oneOf(userStatus.value, USER_STATUS_IDS, DEFAULT_USER_STATUS),
      mode: asMode(userStatus.mode, 'manual'),
    },
    mood: {
      enabled: asBool(mood.enabled, true),
      mode: asMode(mood.mode, 'manual'),
    },
    extras: {
      routine: {
        enabled: asBool(routine.enabled, true),
        mode: asMode(routine.mode, 'manual'),
      },
      sound: {
        enabled: asBool(sound.enabled, false),
        mode: asMode(sound.mode, 'manual'),
      },
      feeding: {
        enabled: asBool(feeding.enabled, true),
        mode: asMode(feeding.mode, 'manual'),
      },
    },
  };
}

function getByPath(root, path) {
  const parts = String(path).split('.');
  if (parts.some((part) => UNSAFE_PATH_KEYS.has(part))) return undefined;
  return parts.reduce((value, key) => (value && typeof value === 'object' ? value[key] : undefined), root);
}

function setByPath(root, path, key, value) {
  if (UNSAFE_PATH_KEYS.has(String(key))) return;
  const parts = String(path).split('.');
  if (parts.some((part) => UNSAFE_PATH_KEYS.has(part))) return;
  let target = root;
  for (const part of parts) {
    if (!target || typeof target !== 'object') return;
    target = target[part];
  }
  if (target && typeof target === 'object') target[key] = value;
}

function rgbFromHex(input, fallback = '#5b7fdb') {
  const hex = sanitizeHex(input, fallback);
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
  };
}

function hexFromRgb(r, g, b) {
  const part = (value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}

function mixHex(a, b, amount) {
  const from = rgbFromHex(a);
  const to = rgbFromHex(b);
  const t = clampNumber(amount, 0, 1, 0);
  return hexFromRgb(
    from.r + (to.r - from.r) * t,
    from.g + (to.g - from.g) * t,
    from.b + (to.b - from.b) * t,
  );
}

function resolveArtMode(settings) {
  const id = settings && settings.art ? settings.art.value : DEFAULT_ART_MODE;
  if (id === 'gallery') return 'gallery';
  if (id === 'card') return 'card';
  if (id === 'original') return 'original';
  return DEFAULT_ART_MODE;
}

function resolvePetScale(settings) {
  const id = settings && settings.petSize ? settings.petSize.value : DEFAULT_PET_SIZE;
  return PET_SIZE_SCALE[id] || PET_SIZE_SCALE[DEFAULT_PET_SIZE];
}

/* Whether the sleeping "Zzz" overlay should be shown. The layered artwork is
 * the only one that can show a sleepy expression with a sleeping cue. */
function shouldShowZzz(artMode, expression) {
  return artMode === 'handdrawn' && expression === 'sleepy';
}

function resolvePalette(settings) {
  const outfit = settings && settings.outfit ? settings.outfit : DEFAULT_SETTINGS.outfit;
  const enabled = outfit.enabled === true;
  const rawId = enabled && outfit.color ? outfit.color.value : 'ocean';
  const def = PALETTE_DEFS.find((item) => item.id === rawId) || PALETTE_DEFS[0];
  const dress = def.dress;
  const bow = def.bow;
  const accent = def.accent;
  return {
    id: def.id,
    dress,
    dressDark: mixHex(dress, '#0a1028', 0.4),
    dressDeep: mixHex(dress, '#0a1028', 0.64),
    dressLight: mixHex(dress, '#ffffff', 0.27),
    bow,
    bowDark: mixHex(bow, '#0a1028', 0.28),
    accent,
    shoe: mixHex(dress, '#0a1028', 0.64),
    logoInk: '#26346b',
  };
}

function resolveLogo(settings) {
  const outfit = settings && settings.outfit ? settings.outfit : DEFAULT_SETTINGS.outfit;
  const enabled = outfit.enabled === true;
  const kind = enabled && outfit.logo ? outfit.logo.value : 'whale';
  return {
    kind: LOGO_IDS.includes(kind) ? kind : 'whale',
    text: '',
  };
}

function timePeriod(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 14) return 'noon';
  if (hour >= 14 && hour < 18) return 'afternoon';
  if (hour >= 18 && hour < 23) return 'evening';
  return 'night';
}

/* The four reminder windows are local-time half-open intervals. The night
 * window wraps around midnight: 23:00–24:00 and 00:00–03:00. */
function timeCarePeriod(date = new Date()) {
  const minutes = date.getHours() * 60 + date.getMinutes();
  if (minutes >= 8 * 60 && minutes < 10 * 60) return 'morning';
  if (minutes >= 11 * 60 && minutes < 13 * 60) return 'noon';
  if (minutes >= 18 * 60 && minutes < 20 * 60) return 'evening';
  if (minutes >= 23 * 60 || minutes < 3 * 60) return 'night';
  return null;
}

function formatRemaining(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/* Speech bubbles normally stay up for 2.6–7 seconds; this build keeps each
 * bubble visible 60% longer without changing how often prompts are triggered. */
function bubbleDisplayDuration(text) {
  const length = Array.from(String(text == null ? '' : text)).length;
  const base = Math.max(2600, Math.min(7000, 2300 + length * 68));
  return Math.round(base * BUBBLE_DURATION_SCALE);
}

/* Click replies are throttled: a new bubble may appear at most once per
 * CLICK_SPEECH_GAP_MS. Extra clicks collapse into one trailing reply, and a
 * spam reply wins over a normal one. */
function createClickSpeechPacer(speak, options = {}) {
  const gapMs = options.gapMs === undefined ? CLICK_SPEECH_GAP_MS : Math.max(0, Number(options.gapMs) || 0);
  const clock = typeof options.now === 'function' ? options.now : () => Date.now();
  const schedule = typeof options.setTimeout === 'function' ? options.setTimeout : (callback, delay) => setTimeout(callback, delay);
  const clear = typeof options.clearTimeout === 'function' ? options.clearTimeout : (id) => clearTimeout(id);
  let lastSpokenAt = -Infinity;
  let pendingKind = null;
  let timerId = null;
  function emit(kind) {
    lastSpokenAt = clock();
    speak(kind);
  }
  return {
    push(kind) {
      const now = clock();
      const wait = Math.max(0, lastSpokenAt + gapMs - now);
      if (wait === 0) {
        if (timerId !== null) {
          clear(timerId);
          timerId = null;
        }
        const nextKind = pendingKind === 'petSpam' ? 'petSpam' : kind;
        pendingKind = null;
        emit(nextKind);
        return true;
      }
      pendingKind = kind === 'petSpam' || pendingKind === 'petSpam' ? 'petSpam' : kind;
      if (timerId === null) {
        timerId = schedule(() => {
          timerId = null;
          const nextKind = pendingKind;
          pendingKind = null;
          if (nextKind) emit(nextKind);
        }, wait);
      }
      return false;
    },
    cancel() {
      if (timerId !== null) {
        clear(timerId);
        timerId = null;
      }
      pendingKind = null;
    },
    isIdle() {
      return timerId === null && pendingKind === null;
    },
  };
}

function pickSpeechLine(lang, key, sub, memory = {}, rng = Math.random) {
  const language = lang === 'zh' ? 'zh' : 'en';
  let bank = SPEECH_LINES[language] && SPEECH_LINES[language][key];
  if (bank && sub && !Array.isArray(bank)) bank = bank[sub];
  if (typeof bank === 'string') bank = [bank];
  if (!Array.isArray(bank) || bank.length === 0) {
    let fallback = SPEECH_LINES.en && SPEECH_LINES.en[key];
    if (fallback && sub && !Array.isArray(fallback)) fallback = fallback[sub];
    if (typeof fallback === 'string') fallback = [fallback];
    bank = Array.isArray(fallback) ? fallback : [];
  }
  if (bank.length === 0) return '';
  const memoryKey = `${key}.${sub || ''}.${language}`;
  let index = Math.min(bank.length - 1, Math.floor(rng() * bank.length));
  if (bank.length > 1 && bank[index] === memory[memoryKey]) index = (index + 1) % bank.length;
  memory[memoryKey] = bank[index];
  return bank[index];
}

function getBrowserStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch (error) {
    /* Storage can be unavailable in hardened or private contexts. */
  }
  return null;
}

function createStore(options = {}) {
  const storage = options.storage === undefined ? getBrowserStorage() : options.storage;
  const listeners = new Set();
  const initialSettings = sanitizeSettings(options.initialSettings || readStoredSettings(storage));
  let state = {
    settings: initialSettings,
  };

  function readStoredSettings(targetStorage) {
    if (!targetStorage) return deepClone(DEFAULT_SETTINGS);
    try {
      const raw = targetStorage.getItem(STORAGE_KEY);
      if (!raw || typeof raw !== 'string' || raw.length > MAX_STORED_SETTINGS_CHARS) {
        return deepClone(DEFAULT_SETTINGS);
      }
      return JSON.parse(raw);
    } catch (error) {
      return deepClone(DEFAULT_SETTINGS);
    }
  }

  function persist(settings) {
    if (!storage) return;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (error) {
      /* Keep working in memory when persistence is unavailable. */
    }
  }

  function emit() {
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch (error) {
    if (typeof console !== 'undefined' && console.error) console.error('[dsh-jingjing-pet] listener failed', error);
      }
    }
  }

  function commit(nextState, shouldPersist) {
    state = nextState;
    if (shouldPersist) persist(state.settings);
    emit();
  }

  function update(mutator) {
    const draft = deepClone(state.settings);
    let returned;
    try {
      returned = mutator(draft);
    } catch (error) {
      if (typeof console !== 'undefined' && console.error) console.error('[dsh-jingjing-pet] settings update failed', error);
      return state.settings;
    }
    if (returned && typeof returned === 'object' && returned !== draft) {
      /* A mutator may return a complete replacement, but the common case edits draft in place. */
      const replacement = sanitizeSettings(returned);
      commit({ settings: replacement }, true);
      return replacement;
    }
    const nextSettings = sanitizeSettings(draft);
    commit({ settings: nextSettings }, true);
    return nextSettings;
  }

  function rollInDraft(draft, path) {
    const target = getByPath(draft, path);
    switch (path) {
      case 'position':
        if (target) target.value = pickDifferent(DOCK_POSITION_IDS, target.value);
        break;
      case 'expression':
        if (target) target.value = pickDifferent(BASE_EXPRESSION_IDS, target.value);
        break;
      case 'outfit.color':
        if (target) target.value = pickDifferent(PALETTE_IDS, target.value);
        break;
      case 'outfit.logo':
        if (target) target.value = pickDifferent(LOGO_RANDOM_IDS, target.value);
        break;
      case 'outfit':
        rollInDraft(draft, 'outfit.color');
        rollInDraft(draft, 'outfit.logo');
        break;
      case 'actions.current':
        if (target) target.value = pickDifferent(ACTION_IDS, target.value);
        break;
      case 'speech.frequency':
        if (target) target.value = pickDifferent(FREQUENCY_IDS, target.value);
        break;
      default:
        break;
    }
  }

  function setUserStatus(value) {
    if (!USER_STATUS_IDS.includes(value)) return false;
    if (state.settings.userStatus.value === value) return true;
    const draft = deepClone(state.settings);
    draft.userStatus.value = value;
    draft.userStatus.mode = 'manual';
    const nextSettings = sanitizeSettings(draft);
    commit({ settings: nextSettings }, true);
    return true;
  }

  function reset() {
    const settings = sanitizeSettings(deepClone(DEFAULT_SETTINGS));
    commit({ settings }, true);
  }

  return {
    getState() {
      return state;
    },
    subscribe(listener) {
      if (typeof listener !== 'function') return () => {};
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update,
    roll(path) {
      return update((draft) => {
        rollInDraft(draft, path);
      });
    },
    setSwitch(path, enabled) {
      return update((draft) => {
        setByPath(draft, path, 'enabled', !!enabled);
      });
    },
    setValue(path, value) {
      return update((draft) => {
        setByPath(draft, path, 'value', value);
        /* Hand-picking a base expression always cancels Random. */
        if (path === 'expression') draft.expression.mode = 'manual';
      });
    },
    setPosition(value) {
      if (!POSITION_IDS.includes(value)) return state.settings;
      return update((draft) => {
        const current = draft.position.value;
        if (value === 'free' && current !== 'free' && !draft.position.free.seeded) {
          draft.position.free.x = current.endsWith('left') ? 0 : current.endsWith('right') ? 1 : 0.5;
          draft.position.free.y = current.startsWith('bottom') ? 1 : current.startsWith('top') ? 0 : 0.5;
          draft.position.free.seeded = true;
        }
        draft.position.value = value;
      });
    },
    setFreePosition(x, y) {
      return update((draft) => {
        const point = normalizeFreePoint({ x, y }, draft.position.free);
        draft.position.free.x = point.x;
        draft.position.free.y = point.y;
        draft.position.free.seeded = true;
      });
    },
    setChoiceMode(path, mode) {
      return update((draft) => {
        const target = getByPath(draft, path);
        if (!target) return;
        const nextMode = asMode(mode, 'manual');
        target.mode = nextMode;
        if (path === 'outfit') {
          if (nextMode === 'random') {
            draft.outfit.color.mode = 'random';
            draft.outfit.logo.mode = 'random';
            rollInDraft(draft, 'outfit');
          } else {
            draft.outfit.color.mode = 'manual';
            draft.outfit.logo.mode = 'manual';
          }
          return;
        }
        if (path === 'outfit.color' || path === 'outfit.logo') {
          if (nextMode === 'random') rollInDraft(draft, path);
          const anyRandom = draft.outfit.color.mode === 'random' || draft.outfit.logo.mode === 'random';
          draft.outfit.mode = anyRandom ? 'random' : 'manual';
          return;
        }
        if (nextMode === 'random') rollInDraft(draft, path);
      });
    },
    setUserStatus,
    reset,
    dispose() {
      listeners.clear();
    },
  };
}

const __coreExports = {
  NS,
  STORAGE_KEY,
  SETTINGS_VERSION,
  MAX_STORED_SETTINGS_CHARS,
  POSITION_IDS,
  DOCK_POSITION_IDS,
  DEFAULT_POSITION,
  PET_STAGE_WIDTH,
  PET_STAGE_HEIGHT,
  FREE_POSITION_EDGE,
  PET_SIZE_IDS,
  DEFAULT_PET_SIZE,
  PET_SIZE_SCALE,
  CLICK_SPEECH_GAP_MS,
  BUBBLE_DURATION_SCALE,
  DEFAULT_BUBBLE_TRANSPARENCY,
  TIME_CARE_INTERVAL_MS,
  TIME_CARE_KEYS,
  EXPRESSION_IDS,
  BASE_EXPRESSION_IDS,
  DEFAULT_EXPRESSION,
  EXPRESSION_RANDOM_INTERVAL_MS,
  ART_MODE_IDS,
  DEFAULT_ART_MODE,
  ACTION_IDS,
  PALETTE_IDS,
  LOGO_IDS,
  LOGO_RANDOM_IDS,
  DEFAULT_OUTFIT_ENABLED,
  DEFAULT_OUTFIT_COLOR,
  DEFAULT_OUTFIT_LOGO,
  USER_STATUS_IDS,
  DEFAULT_USER_STATUS,
  FREQUENCY_IDS,
  PALETTE_DEFS,
  DEFAULT_SETTINGS,
  sanitizeSettings,
  normalizeFreePoint,
  freePositionPixels,
  freePointFromPixels,
  freePositionStyle,
  sanitizeHex,
  sanitizeLogoText,
  resolvePalette,
  resolveLogo,
  resolveArtMode,
  resolvePetScale,
  shouldShowZzz,
  timePeriod,
  timeCarePeriod,
  formatRemaining,
  bubbleDisplayDuration,
  createClickSpeechPacer,
  pickSpeechLine,
  pickRandom,
  pickDifferent,
  randomInt,
  deepClone,
  getByPath,
  setByPath,
  createStore,
};
