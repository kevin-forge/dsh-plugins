import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const code = readFileSync(join(root, 'client.js'), 'utf8');

let registered = null;
const fakeWindow = {
  __ModuleLoader__: {
    load(definition) {
      registered = definition;
    },
  },
  localStorage: null,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
};
const fakeReact = {
  createElement(type, props, ...children) {
    return { type, props: props || {}, children };
  },
  useState(initial) {
    return [typeof initial === 'function' ? initial() : initial, () => {}];
  },
  useEffect() {},
  useRef() {},
  useId() {},
};
const sandbox = {
  window: fakeWindow,
  console,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  Date,
  Math,
  JSON,
  Node: undefined,
};

vm.runInNewContext(code, sandbox, { filename: 'client.js' });
assert.equal(registered.id, '@kevin-forge/dsh-jingjing-pet');
const plugin = registered.factory(() => fakeReact);
assert.equal(plugin.name, 'dsh-jingjing-pet');
assert.equal(typeof plugin.apply, 'function');
assert.ok(plugin.__test);
const T = plugin.__test;

function collectNodes(node, output = []) {
  if (!node) return output;
  if (Array.isArray(node)) {
    for (const child of node) collectNodes(child, output);
    return output;
  }
  if (typeof node === 'object' && node.type) {
    output.push(node);
    if (Array.isArray(node.children)) {
      for (const child of node.children) collectNodes(child, output);
    } else if (node.children) {
      collectNodes(node.children, output);
    }
  }
  return output;
}

function run(name, fn) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (error) {
    console.error(`not ok - ${name}`);
    throw error;
  }
}

run('UI dictionaries have identical keys', () => {
  const zh = Object.keys(T.UI_ZH).sort();
  const en = Object.keys(T.UI_EN).sort();
  assert.deepEqual(zh, en);
});

run('every literal translation key exists in both dictionaries', () => {
  const files = readdirSync(join(root, 'src'));
  const keys = new Set();
  for (const file of files) {
    if (!file.endsWith('.js') || file === 'copy.js') continue;
    const text = readFileSync(join(root, 'src', file), 'utf8');
    for (const match of text.matchAll(/\bt\('([^']+)'\)/g)) keys.add(match[1]);
  }
  // dynamic families
  for (const id of T.POSITION_IDS) keys.add(`pos.${id}`);
  for (const id of T.BASE_EXPRESSION_IDS) keys.add(`expr.${id}`);
  for (const id of T.FREQUENCY_IDS) keys.add(`freq.${id}`);
  for (const id of T.PALETTE_IDS) {
    keys.add(`color.${id}`);
  }
  for (const id of T.LOGO_IDS) keys.add(`logo.${id}`);
  for (const id of T.ACTION_IDS) keys.add(`action.${id}`);
  for (const id of T.USER_STATUS_IDS) keys.add(`userStatus.${id}`);
  const missingZh = [...keys].filter((key) => !(key in T.UI_ZH));
  const missingEn = [...keys].filter((key) => !(key in T.UI_EN));
  assert.deepEqual(missingZh, []);
  assert.deepEqual(missingEn, []);
});

run('speech banks are populated in both languages', () => {
  const keys = [
    'pet', 'petSpam', 'happy', 'sad', 'tired', 'idle', 'pout', 'petNudge',
    'bubble',
    'thought', 'heart', 'dance', 'run', 'cute', 'feed', 'feedAsk', 'moodAsk', 'cuddle',
  ];
  for (const key of keys) {
    assert.ok(Array.isArray(T.SPEECH_LINES.zh[key]) && T.SPEECH_LINES.zh[key].length > 0, `zh.${key}`);
    assert.ok(Array.isArray(T.SPEECH_LINES.en[key]) && T.SPEECH_LINES.en[key].length > 0, `en.${key}`);
  }
  for (const period of ['morning', 'noon', 'afternoon', 'evening', 'night', 'generic']) {
    assert.ok(T.SPEECH_LINES.zh.greeting[period].length > 0, `zh.greeting.${period}`);
    assert.ok(T.SPEECH_LINES.en.greeting[period].length > 0, `en.greeting.${period}`);
  }
  for (const part of ['morning', 'noon', 'evening', 'night', 'break', 'checkin']) {
    assert.equal(typeof T.SPEECH_LINES.zh.routine[part], 'string', `zh.routine.${part}`);
    assert.equal(typeof T.SPEECH_LINES.en.routine[part], 'string', `en.routine.${part}`);
  }
});

run('care speech banks are populated, unique, self-named and include water reminders', () => {
  const collectStrings = (value, output = []) => {
    if (typeof value === 'string') output.push(value);
    else if (value && typeof value === 'object') {
      for (const child of Object.values(value)) collectStrings(child, output);
    }
    return output;
  };
  for (const lang of ['zh', 'en']) {
    const timeCare = T.SPEECH_LINES[lang].timeCare;
    for (const key of T.TIME_CARE_KEYS) {
      assert.ok(Array.isArray(timeCare[key]) && timeCare[key].length >= 3, `${lang}.timeCare.${key}`);
    }
    const anyTime = [...T.SPEECH_LINES[lang].anyTimeCare];
    assert.ok(anyTime.length >= 4, `${lang}.anyTimeCare`);
    const added = [...collectStrings(timeCare), ...anyTime];
    assert.equal(new Set(added).size, added.length);
    const existing = new Set(collectStrings({ ...T.SPEECH_LINES[lang], timeCare: undefined, anyTimeCare: undefined }));
    assert.ok(added.every((line) => !existing.has(line)));
    if (lang === 'zh') {
      assert.ok(added.every((line) => !line.includes('我')));
      assert.ok(added.some((line) => line.includes('早餐') && line.includes('胃酸')));
      assert.ok(added.some((line) => line.includes('午餐') && line.includes('干饭')));
      assert.ok(added.some((line) => line.includes('午休')));
      assert.ok(added.some((line) => line.includes('水果')));
      assert.ok(added.some((line) => line.includes('任务表')));
      assert.ok(added.some((line) => line.includes('水是生命之源') && line.includes('新陈代谢')));
      assert.ok(added.some((line) => line.includes('多喝水')));
    } else {
      assert.ok(added.every((line) => !/\b(?:i|me|my|mine|myself)\b/i.test(line)));
      assert.ok(added.some((line) => /breakfast/i.test(line) && /acid/i.test(line)));
      assert.ok(added.some((line) => /lunch/i.test(line) && /nap/i.test(line)));
      assert.ok(added.some((line) => /fruit/i.test(line)));
      assert.ok(added.some((line) => /task list/i.test(line)));
      assert.ok(added.some((line) => /water/i.test(line) && /metabolism|source of life/i.test(line)));
    }
  }
});

run('time care windows follow local clock boundaries and five-minute cadence', () => {
  assert.equal(T.CLICK_SPEECH_GAP_MS, 300);
  assert.equal(T.TIME_CARE_INTERVAL_MS, 300000);
  assert.deepEqual([...T.TIME_CARE_KEYS], ['morning', 'noon', 'evening', 'night']);
  const at = (hour, minute = 0) => new Date(2026, 0, 1, hour, minute, 0);
  assert.equal(T.timeCarePeriod(at(7, 59)), null);
  assert.equal(T.timeCarePeriod(at(8, 0)), 'morning');
  assert.equal(T.timeCarePeriod(at(9, 59)), 'morning');
  assert.equal(T.timeCarePeriod(at(10, 0)), null);
  assert.equal(T.timeCarePeriod(at(10, 59)), null);
  assert.equal(T.timeCarePeriod(at(11, 0)), 'noon');
  assert.equal(T.timeCarePeriod(at(12, 59)), 'noon');
  assert.equal(T.timeCarePeriod(at(13, 0)), null);
  assert.equal(T.timeCarePeriod(at(17, 59)), null);
  assert.equal(T.timeCarePeriod(at(18, 0)), 'evening');
  assert.equal(T.timeCarePeriod(at(18, 59)), 'evening');
  assert.equal(T.timeCarePeriod(at(19, 0)), 'evening');
  assert.equal(T.timeCarePeriod(at(19, 59)), 'evening');
  assert.equal(T.timeCarePeriod(at(20, 0)), null);
  assert.equal(T.timeCarePeriod(at(22, 59)), null);
  assert.equal(T.timeCarePeriod(at(23, 0)), 'night');
  assert.equal(T.timeCarePeriod(at(23, 59)), 'night');
  assert.equal(T.timeCarePeriod(at(0, 0)), 'night');
  assert.equal(T.timeCarePeriod(at(2, 59)), 'night');
  assert.equal(T.timeCarePeriod(at(3, 0)), null);
});

run('click speech pacer keeps a 300ms gap and prioritizes funny spam replies', () => {
  let clock = 1000;
  let nextId = 0;
  const timers = new Map();
  const spoken = [];
  const pacer = T.createClickSpeechPacer((kind) => spoken.push({ kind, at: clock }), {
    now: () => clock,
    setTimeout: (callback, delay) => {
      nextId += 1;
      timers.set(nextId, { callback, at: clock + delay });
      return nextId;
    },
    clearTimeout: (id) => timers.delete(id),
  });
  assert.equal(pacer.isIdle(), true);
  assert.equal(pacer.push('pet'), true);
  assert.equal(spoken[0].kind, 'pet');
  assert.equal(spoken[0].at, 1000);
  clock = 1100;
  assert.equal(pacer.push('pet'), false);
  clock = 1200;
  assert.equal(pacer.push('petSpam'), false);
  assert.equal(timers.size, 1);
  const [firstId, firstTimer] = [...timers.entries()][0];
  assert.equal(firstTimer.at, 1300);
  timers.delete(firstId);
  clock = 1300;
  firstTimer.callback();
  assert.equal(spoken.length, 2);
  assert.equal(spoken[1].kind, 'petSpam');
  assert.equal(spoken[1].at - spoken[0].at, 300);
  clock = 1500;
  assert.equal(pacer.push('pet'), false);
  const pendingBeforeCancel = [...timers.entries()][0];
  assert.equal(pendingBeforeCancel[1].at, 1600);
  clock = 1550;
  pacer.cancel();
  assert.equal(timers.has(pendingBeforeCancel[0]), false);
  assert.equal(pacer.isIdle(), true);
  clock = 3000;
  assert.equal(spoken.length, 2);
  assert.equal(pacer.push('pet'), true);
  assert.equal(spoken.length, 3);
  assert.equal(spoken[2].at, 3000);
});

run('speech bubbles stay visible 60% longer without changing their trigger rules', () => {
  assert.equal(T.BUBBLE_DURATION_SCALE, 1.6);
  const oldDuration = (text) => {
    const length = Array.from(text).length;
    return Math.max(2600, Math.min(7000, 2300 + length * 68));
  };
  for (const text of ['a', '咕噜咕噜～', '主人今天状态怎么样呀？大肥鱼就在旁边，随时听你说话。', 'x'.repeat(100)]) {
    assert.equal(T.bubbleDisplayDuration(text), Math.round(oldDuration(text) * 1.6), text.slice(0, 16));
  }
  assert.equal(T.bubbleDisplayDuration('a'), 4160);
  assert.equal(T.bubbleDisplayDuration('x'.repeat(50)), Math.round((2300 + 50 * 68) * 1.6));
  assert.equal(T.bubbleDisplayDuration('x'.repeat(100)), 11200);
  const petSource = readFileSync(join(root, 'src/pet.js'), 'utf8');
  assert.ok(petSource.includes('duration: bubbleDisplayDuration(text)'));
});

run('keepEntry, keepStatus and bubbleTransparency settings keep their defaults and persist', () => {
  assert.equal(T.UI_ZH['row.keepEntry.title'], '保持显示设置入口');
  assert.equal(T.UI_ZH['row.keepStatus.title'], '保持显示我的状态');
  assert.equal(T.UI_EN['row.keepStatus.title'], 'Keep my status visible');
  assert.equal(T.UI_ZH['row.bubbleTransparency.title'], '提示语面板透明度');
  assert.equal(T.UI_EN['row.bubbleTransparency.title'], 'Speech bubble transparency');
  assert.equal(T.sanitizeSettings({}).keepEntry.enabled, true);
  assert.equal(T.sanitizeSettings({ keepEntry: { enabled: false } }).keepEntry.enabled, false);
  assert.equal(T.sanitizeSettings({}).keepStatus.enabled, true);
  assert.equal(T.sanitizeSettings({ keepStatus: { enabled: false } }).keepStatus.enabled, false);
  assert.equal(T.DEFAULT_BUBBLE_TRANSPARENCY, 80);
  assert.equal(T.DEFAULT_SETTINGS.bubbleTransparency.value, 80);
  assert.equal(T.sanitizeSettings({}).bubbleTransparency.value, 80);
  assert.equal(T.sanitizeSettings({ bubbleTransparency: { value: 12.4 } }).bubbleTransparency.value, 12);
  assert.equal(T.sanitizeSettings({ bubbleTransparency: { value: 120 } }).bubbleTransparency.value, 100);
  assert.equal(T.sanitizeSettings({ bubbleTransparency: { value: -5 } }).bubbleTransparency.value, 0);
  assert.equal(T.sanitizeSettings({ bubbleTransparency: { value: 'nope' } }).bubbleTransparency.value, 80);
  const storage = memoryStorage();
  const store = T.createStore({ storage });
  assert.equal(store.getState().settings.keepEntry.enabled, true);
  assert.equal(store.getState().settings.keepStatus.enabled, true);
  assert.equal(store.getState().settings.bubbleTransparency.value, 80);
  store.setSwitch('keepEntry', false);
  assert.equal(store.getState().settings.keepEntry.enabled, false);
  assert.equal(JSON.parse(storage.getItem(T.STORAGE_KEY)).keepEntry.enabled, false);
  store.setSwitch('keepStatus', false);
  assert.equal(store.getState().settings.keepStatus.enabled, false);
  assert.equal(JSON.parse(storage.getItem(T.STORAGE_KEY)).keepStatus.enabled, false);
  store.setValue('bubbleTransparency', 15);
  assert.equal(store.getState().settings.bubbleTransparency.value, 15);
  assert.equal(JSON.parse(storage.getItem(T.STORAGE_KEY)).bubbleTransparency.value, 15);
  store.reset();
  assert.equal(store.getState().settings.keepEntry.enabled, true);
  assert.equal(store.getState().settings.keepStatus.enabled, true);
  assert.equal(store.getState().settings.bubbleTransparency.value, 80);
  const petSource = readFileSync(join(root, 'src/pet.js'), 'utf8');
  assert.ok(petSource.includes("settings.keepStatus.enabled ? h('div', {"));
  assert.ok(petSource.includes("key: 'status-tag'"));
  assert.ok(petSource.includes("const statusMenu = contextMenu ? h('div', {"));
  assert.ok(petSource.includes("'--jj-bubble-opacity': String(settings.bubbleTransparency.value / 100)"));
  const settingsSource = readFileSync(join(root, 'src/settings.js'), 'utf8');
  assert.ok(settingsSource.includes("key: 'keepStatus'"));
  assert.ok(settingsSource.includes("key: 'bubbleTransparency'"));
  assert.ok(settingsSource.includes("type: 'range'"));
  assert.ok(settingsSource.includes('min: 0,'));
  assert.ok(settingsSource.includes('max: 100,'));
  const styleSource = readFileSync(join(root, 'src/styles.js'), 'utf8');
  assert.ok(styleSource.includes('background: #ffffff;'));
  assert.ok(styleSource.includes('opacity: var(--jj-bubble-opacity, 0.6);'));
  assert.ok(!styleSource.includes('background: rgba(233, 236, 241'));
  assert.ok(!styleSource.includes('backdrop-filter: blur(14px)'));
});

run('new display, bubble, care and cleanup paths are wired into the client', () => {
  const petSource = readFileSync(join(root, 'src/pet.js'), 'utf8');
  const styleSource = readFileSync(join(root, 'src/styles.js'), 'utf8');
  assert.ok(petSource.includes("'data-entry': settings.keepEntry.enabled ? 'always' : 'hover'"));
  assert.ok(styleSource.includes('.jj-root[data-entry="always"] .jj-gear { opacity: 1; }'));
  assert.ok(styleSource.includes('width: min(280px, calc(100vw - 48px));'));
  assert.ok(styleSource.includes('padding: 10px 11px;'));
  assert.ok(styleSource.includes('background: #ffffff;'));
  assert.ok(styleSource.includes('color: #3186FF;'));
  assert.ok(styleSource.includes('font-size: 14px;'));
  assert.ok(styleSource.includes('overflow-wrap: anywhere;'));
  assert.ok(petSource.includes('createClickSpeechPacer'));
  assert.ok(petSource.includes("pickRandom(['idle', 'anyTimeCare'])"));
  assert.ok(petSource.includes('timeCarePeriod(new Date())'));
  assert.ok(petSource.includes('window.setInterval(checkTimeCare, TIME_CARE_INTERVAL_MS)'));
  assert.ok(petSource.includes('window.clearInterval(id)'));
  assert.ok(petSource.includes('petSpeechPacerRef.current.cancel()'));
  assert.ok(petSource.includes('if (!visible) return undefined;'));
  assert.ok(petSource.includes('if (settings.extras.sound.enabled && visible) return;'));
});

run('lifecycle cleanup cancels idle timers and releases Three.js resources', () => {
  const petSource = readFileSync(join(root, 'src/pet.js'), 'utf8');
  assert.ok(petSource.includes('const hasPendingTimedState = visible && (!!override || moodActive || particles.length > 0);'));
  assert.ok(petSource.includes('if (!hasPendingTimedState) return undefined;'));
  assert.ok(petSource.includes('window.setInterval(tick, 1000)'));
  assert.ok(petSource.includes('}, [hasPendingTimedState]);'));
  assert.ok(petSource.includes('const dragClickBlockRef = React.useRef(null);'));
  assert.ok(petSource.includes('function clearDragClickBlock()'));
  assert.ok(petSource.includes('window.clearTimeout(block.timer);'));
  assert.ok(petSource.includes('clearDragClickBlock();'));
  assert.ok(petSource.includes('detachPetDrag(dragRef.current);'));
  assert.ok(petSource.includes('closeAudio();'));
  const threeSource = readFileSync(join(root, 'src/pet3d.js'), 'utf8');
  assert.equal((threeSource.match(/scene\.clear\(\)/g) || []).length, 3);
  assert.equal((threeSource.match(/canvas\.width = 0;/g) || []).length, 3);
  assert.ok((threeSource.match(/renderer = null;/g) || []).length >= 3);
  assert.ok(threeSource.includes('materials[key] = null;'));
  assert.ok(threeSource.includes('materials.length = 0;'));
  assert.ok(threeSource.includes('textures[key] = null;'));
  assert.equal((threeSource.match(/forceContextLoss/g) || []).length, 6);
});

run('my status uses six single choices without changing the pet expression or behavior', () => {
  const petSource = readFileSync(join(root, 'src/pet.js'), 'utf8');
  const settingsSource = readFileSync(join(root, 'src/settings.js'), 'utf8');
  const styleSource = readFileSync(join(root, 'src/styles.js'), 'utf8');
  assert.deepEqual([...T.USER_STATUS_IDS], ['normal', 'work', 'tired', 'energized', 'study', 'mystery']);
  assert.equal(T.DEFAULT_USER_STATUS, 'normal');
  assert.equal(T.DEFAULT_SETTINGS.userStatus.value, 'normal');
  assert.equal(T.DEFAULT_SETTINGS.userStatus.mode, 'manual');
  assert.equal(T.DEFAULT_SETTINGS.modes, undefined);
  assert.equal(T.UI_ZH['userStatus.normal'], '普通状态');
  assert.equal(T.UI_ZH['userStatus.work'], '工作状态');
  assert.equal(T.UI_ZH['userStatus.tired'], '累趴状态');
  assert.equal(T.UI_ZH['userStatus.energized'], '高能状态');
  assert.equal(T.UI_ZH['userStatus.study'], '学习状态');
  assert.equal(T.UI_ZH['userStatus.mystery'], '神秘状态');
  assert.equal(T.UI_ZH['section.status'], '我的状态');
  assert.equal(T.UI_ZH['section.modes'], undefined);
  assert.equal(T.UI_ZH['mode.normal'], undefined);
  assert.equal(T.UI_ZH['row.focusDuration.title'], undefined);
  assert.ok(settingsSource.includes("className: 'jj-status-buttons', role: 'radiogroup', 'aria-label': t('aria.status')"));
  assert.ok(settingsSource.includes('onClick: () => handleStatusClick(value)'));
  assert.ok(settingsSource.includes('USER_STATUS_IDS.map((value) =>'));
  assert.ok(settingsSource.includes("const status = settings.userStatus.value;"));
  assert.ok(petSource.includes('onContextMenu: handlePetContextMenu'));
  assert.ok(petSource.includes("role: 'menuitemradio'"));
  assert.ok(petSource.includes('USER_STATUS_IDS.map((id) => h(\'button\''));
  assert.ok(petSource.includes("className: 'jj-status-tag'"));
  assert.ok(petSource.includes("sayLine('userStatus', status)"));
  assert.ok(petSource.includes("onClick: () => store.setValue('art', id)"));
  assert.ok(petSource.includes('ART_MODE_IDS.map((id) => h(\'button\''));
  assert.ok(petSource.includes('t(ART_MODE_LABEL_KEYS[id])'));
  assert.ok(!petSource.includes('COMPANION_MODE_EXPRESSION'));
  assert.ok(!petSource.includes('state.mode'));
  assert.ok(!petSource.includes('data-mode'));
  assert.ok(!petSource.includes('isSilentMode'));
  assert.ok(!petSource.includes('isActiveMode'));
  assert.ok(!petSource.includes('handleModeSelect'));
  assert.ok(!petSource.includes('autoEnterMode'));
  assert.ok(!petSource.includes('due.modes'));
  assert.ok(!petSource.includes('startFocus'));
  assert.ok(styleSource.includes('.jj-status-tag {'));
  assert.ok(styleSource.includes('top: calc(100% + 3px);'));
  assert.ok(styleSource.includes('left: 50%;'));
  assert.ok(!styleSource.includes('writing-mode: vertical-rl;'));
  assert.ok(!styleSource.includes('.jj-mode-tag'));
  assert.ok(styleSource.includes('.jj-status-buttons { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; padding: 5px 3px; }'));
  assert.ok(styleSource.includes('min-width: 108px;'));
  assert.ok(styleSource.includes('padding: 5px 7px;'));
  assert.ok(petSource.includes('besideLeft'));
  assert.ok(petSource.includes('besideRight'));
});

run('user status speech banks add nine distinct, varied lines per status', () => {
  const firstPerson = /\b(I|me|my|mine|myself)\b/;
  for (const id of T.USER_STATUS_IDS) {
    const zh = T.SPEECH_LINES.zh.userStatus[id];
    const en = T.SPEECH_LINES.en.userStatus[id];
    assert.equal(zh.length, 9, `zh.${id}`);
    assert.equal(en.length, 9, `en.${id}`);
    assert.equal(new Set(zh).size, 9, `zh.${id} unique`);
    assert.equal(new Set(en).size, 9, `en.${id} unique`);
    for (const line of zh) {
      assert.ok(!/我/.test(line), `zh.${id} self-name only`);
    }
    for (const line of en) {
      assert.ok(!firstPerson.test(line), `en.${id} self-name only`);
    }
  }
});

run('pet speech keeps old lines and adds unique self-named Big Chubby Fish rice lines', () => {
  const oldZh = [
    '嘿嘿，再摸摸嘛～',
    '贴贴！你手心的温度刚刚好。',
    '被摸头了，鲸鲸可以开心一整天。',
    '唔…好舒服，尾巴都忘记摇了。',
    '你摸我的时候，鲸鲸觉得自己被喜欢着。',
    '再摸一下下，就一下下……好啦，再一下下。',
  ];
  const oldEn = [
    'Hehe, a little more, please.',
    'Cuddle! Your hand is just the right temperature.',
    'Head pats! I will be happy for the rest of the day.',
    'Mmm… so comfy I forgot to wag my tail.',
    'When you pet me, I feel liked.',
    'One more, just one more… okay, one more after that.',
  ];
  const zh = [...T.SPEECH_LINES.zh.pet];
  const en = [...T.SPEECH_LINES.en.pet];
  assert.deepEqual(zh.slice(0, oldZh.length), oldZh);
  assert.deepEqual(en.slice(0, oldEn.length), oldEn);
  const newZh = zh.slice(oldZh.length);
  const newEn = en.slice(oldEn.length);
  assert.equal(newZh.length, 22);
  assert.equal(newEn.length, 22);
  assert.equal(new Set(zh).size, zh.length);
  assert.equal(new Set(en).size, en.length);
  assert.equal(new Set(newZh).size, newZh.length);
  assert.equal(new Set(newEn).size, newEn.length);
  assert.ok(newZh.every((line) => line.includes('大肥鱼') && !line.includes('我')));
  assert.ok(newEn.every((line) => /big chubby fish/i.test(line) && !/\b(?:i|me|my|mine|myself)\b/i.test(line)));
  assert.ok(newZh.some((line) => line.includes('算力充足') || line.includes('算力满满')));
  assert.ok(newZh.some((line) => line.includes('对不起') && line.includes('主人')));
  assert.ok(newEn.some((line) => /sorry/i.test(line) && /white rice|compute/i.test(line)));
  const collectStrings = (value, output = []) => {
    if (typeof value === 'string') output.push(value);
    else if (value && typeof value === 'object') {
      for (const child of Object.values(value)) collectStrings(child, output);
    }
    return output;
  };
  const existingZh = new Set(collectStrings({ ...T.SPEECH_LINES.zh, pet: oldZh }));
  const existingEn = new Set(collectStrings({ ...T.SPEECH_LINES.en, pet: oldEn }));
  assert.ok(newZh.every((line) => !existingZh.has(line)));
  assert.ok(newEn.every((line) => !existingEn.has(line)));
});

run('art mode buttons use short labels and preserve their legacy titles', () => {
  assert.equal(T.UI_ZH['row.art.original'], '普通3D');
  assert.equal(T.UI_ZH['row.art.gallery'], '模拟3D');
  assert.equal(T.UI_ZH['row.art.card'], '简单模式');
  assert.equal(T.UI_ZH['row.art.handdrawn'], '穿搭模式');
  assert.equal(T.UI_EN['row.art.original'], 'Standard 3D');
  assert.equal(T.UI_EN['row.art.gallery'], 'Simulated 3D');
  assert.equal(T.UI_EN['row.art.card'], 'Simple Mode');
  assert.equal(T.UI_EN['row.art.handdrawn'], 'Outfit Mode');
  assert.equal(T.UI_ZH['row.art.originalOld'], '3D · 可转身');
  assert.equal(T.UI_ZH['row.art.galleryOld'], '3D · 多姿态');
  assert.equal(T.UI_ZH['row.art.cardOld'], '2.5D · 原画');
  assert.equal(T.UI_ZH['row.art.handdrawnOld'], '手绘 · 可换装');
  assert.equal(T.UI_EN['row.art.originalOld'], '3D · Moves');
  assert.equal(T.UI_EN['row.art.galleryOld'], '3D · Multi-pose');
  assert.equal(T.UI_EN['row.art.cardOld'], '2.5D · Artwork');
  assert.equal(T.UI_EN['row.art.handdrawnOld'], 'Hand-drawn · Dress-up');
});

run('action names are renamed for both the nook and the current-action settings', () => {
  assert.deepEqual([...T.ACTION_IDS], ['dance', 'run', 'cute']);
  assert.equal(T.UI_ZH['action.dance'], '乐翻天');
  assert.equal(T.UI_ZH['action.run'], '摇一摇');
  assert.equal(T.UI_ZH['action.cute'], '心动了');
  assert.equal(T.UI_EN['action.dance'], 'Joy spin');
  assert.equal(T.UI_EN['action.run'], 'Shake it');
  assert.equal(T.UI_EN['action.cute'], 'Heart flutter');
  for (const id of T.ACTION_IDS) {
    assert.ok(!T.UI_ZH[`action.${id}`].includes('%'));
    assert.ok(!T.UI_EN[`action.${id}`].includes('%'));
  }
  const desc = T.UI_ZH['row.actions.desc'];
  assert.ok(desc.includes('乐翻天') && desc.includes('摇一摇') && desc.includes('心动了'));
  assert.ok(!desc.includes('旋转跳舞') && !desc.includes('奔跑') && !desc.includes('卖萌'));
  assert.equal(T.UI_ZH['row.actionCurrent.title'], '当前动作');
  const petSource = readFileSync(join(root, 'src/pet.js'), 'utf8');
  for (const id of T.ACTION_IDS) {
    assert.ok(petSource.includes(`label: t('action.${id}')`), `nook label ${id}`);
  }
  const settingsSource = readFileSync(join(root, 'src/settings.js'), 'utf8');
  assert.ok(settingsSource.includes('ACTION_IDS.map'));
  assert.ok(settingsSource.includes('t(`action.${id}`)'));
});

run('the nook thought button adds two rising question marks and heart label is 比心心', () => {
  assert.equal(T.UI_ZH['dock.heart'], '比心心');
  assert.equal(T.UI_ZH['row.hearts.title'], '比心心');
  assert.ok(T.UI_ZH['row.hearts.desc'].includes('「比心心」'));
  assert.ok(!T.UI_ZH['row.hearts.desc'].replaceAll('比心心', '').includes('比心'));
  assert.equal(T.FACE_EXPRESSIONS.thinking.questionMark, true);
  assert.equal(T.FACE_EXPRESSIONS.thinking.mouth, 'tinyO');
  const petSource = readFileSync(join(root, 'src/pet.js'), 'utf8');
  assert.ok(petSource.includes('function emitQuestionMarks()'));
  assert.ok(petSource.includes('emitQuestionMarks();'));
  assert.equal((petSource.match(/kind: 'question'/g) || []).length, 2);
  assert.ok(petSource.includes("left: '11%'") && petSource.includes("left: '89%'"));
  assert.ok(petSource.includes("particle.kind === 'question' ? 'question'"));
  const iconsSource = readFileSync(join(root, 'src/icons.js'), 'utf8');
  assert.ok(iconsSource.includes("case 'question':"));
  const styleSource = readFileSync(join(root, 'src/styles.js'), 'utf8');
  assert.ok(styleSource.includes('.jj-particle--question'));
  const artSource = readFileSync(join(root, 'src/art.js'), 'utf8');
  assert.ok(artSource.includes("thinking: { eyes: 'base', mouth: 'tinyO', blush: 0.14, thoughtDots: true, questionMark: true }"));
});

run('position options offer bottom corners and free placement', () => {
  assert.deepEqual([...T.POSITION_IDS], ['bottom-left', 'bottom-right', 'free']);
  assert.deepEqual([...T.DOCK_POSITION_IDS], ['bottom-left', 'bottom-right']);
  for (const id of ['top-left', 'top-center', 'top-right']) {
    assert.equal(T.sanitizeSettings({ position: { value: id } }).position.value, 'free');
  }
  assert.equal(T.sanitizeSettings({}).position.value, 'free');
  assert.deepEqual({ ...T.sanitizeSettings({}).position.free }, { x: 1, y: 1, seeded: false });
  const free = T.sanitizeSettings({ position: { value: 'free', free: { x: 2, y: -0.2, seeded: true } } }).position;
  assert.equal(free.value, 'free');
  assert.equal(free.free.x, 1);
  assert.equal(free.free.y, 0);
  assert.equal(free.free.seeded, true);
});

run('free placement helpers clamp and preserve proportional positions', () => {
  const vw = 1280;
  const vh = 800;
  const pw = T.PET_STAGE_WIDTH;
  const ph = T.PET_STAGE_HEIGHT;
  const edge = T.FREE_POSITION_EDGE;
  assert.deepEqual({ ...T.freePositionPixels({ x: 0, y: 0 }, vw, vh, pw, ph, edge) }, { left: edge, top: edge });
  assert.deepEqual({ ...T.freePositionPixels({ x: 1, y: 1 }, vw, vh, pw, ph, edge) }, { left: vw - pw - edge, top: vh - ph - edge });
  const point = { x: 0.25, y: 0.6 };
  const pixels = T.freePositionPixels(point, vw, vh, pw, ph, edge);
  const roundTrip = T.freePointFromPixels(pixels.left, pixels.top, vw, vh, pw, ph, edge);
  assert.ok(Math.abs(roundTrip.x - point.x) < 1e-9);
  assert.ok(Math.abs(roundTrip.y - point.y) < 1e-9);
  assert.deepEqual({ ...T.freePointFromPixels(-5000, -5000, vw, vh, pw, ph, edge) }, { x: 0, y: 0 });
  assert.deepEqual({ ...T.freePointFromPixels(99999, 99999, vw, vh, pw, ph, edge) }, { x: 1, y: 1 });
  const resized = T.freePositionPixels(point, 1600, 1000, pw, ph, edge);
  assert.ok(Math.abs((resized.left - edge) / (1600 - pw - 2 * edge) - point.x) < 1e-9);
  assert.ok(Math.abs((resized.top - edge) / (1000 - ph - 2 * edge) - point.y) < 1e-9);
  const style = T.freePositionStyle({ x: 0.5, y: 0.5 });
  assert.equal(style.left, 'calc(50.0000% - 88px)');
  assert.equal(style.top, 'calc(50.0000% - 110px)');
  assert.deepEqual({ ...T.freePositionStyle({ x: 1, y: 1 }) }, {
    left: 'calc(100.0000% - 200px)',
    top: 'calc(100.0000% - 244px)',
  });
});

run('free placement remembers its point and seeds from the current corner', () => {
  const store = T.createStore({ storage: memoryStorage() });
  store.setPosition('bottom-left');
  assert.equal(store.getState().settings.position.value, 'bottom-left');
  store.setPosition('free');
  assert.deepEqual({ ...store.getState().settings.position.free }, { x: 0, y: 1, seeded: true });
  store.setFreePosition(0.3, 0.55);
  assert.deepEqual({ ...store.getState().settings.position.free }, { x: 0.3, y: 0.55, seeded: true });
  store.setPosition('bottom-right');
  store.setPosition('free');
  assert.deepEqual({ ...store.getState().settings.position.free }, { x: 0.3, y: 0.55, seeded: true });
  store.setFreePosition(4, -2);
  assert.deepEqual({ ...store.getState().settings.position.free }, { x: 1, y: 0, seeded: true });
  const unchanged = store.getState().settings;
  assert.equal(store.setPosition('not-a-position'), unchanged);
  assert.equal(store.getState().settings.position.value, 'free');
  store.reset();
  assert.equal(store.getState().settings.position.value, 'free');
  assert.deepEqual({ ...store.getState().settings.position.free }, { x: 1, y: 1, seeded: false });
});

run('default settings use the requested outfit, interaction, display and extras baseline', () => {
  const d = T.sanitizeSettings(T.DEFAULT_SETTINGS);
  const blank = T.sanitizeSettings({});
  assert.equal(d.art.value, 'handdrawn');
  assert.equal(T.resolveArtMode(T.DEFAULT_SETTINGS), 'handdrawn');
  assert.equal(T.resolveArtMode({}), 'handdrawn');
  assert.equal(d.position.value, 'free');
  assert.equal(d.petSize.value, 'normal');
  assert.equal(d.expression.value, 'smile');
  assert.equal(T.UI_ZH['expr.smile'], '开心');
  assert.equal(d.visible.enabled, true);
  assert.equal(d.keepEntry.enabled, true);
  assert.equal(d.speech.enabled, true);
  assert.equal(d.speech.frequency.value, 'medium');
  assert.equal(d.petting.enabled, true);
  assert.equal(d.bubbles.enabled, true);
  assert.equal(d.tailWag.enabled, true);
  assert.equal(d.mood.enabled, true);
  assert.equal(d.thoughts.enabled, true);
  assert.equal(d.hearts.enabled, true);
  assert.equal(d.actions.enabled, true);
  assert.equal(d.actions.current.value, 'dance');
  assert.equal(T.DEFAULT_OUTFIT_ENABLED, false);
  assert.equal(T.DEFAULT_OUTFIT_COLOR, 'ocean');
  assert.equal(T.DEFAULT_OUTFIT_LOGO, 'whale');
  assert.equal(d.outfit.enabled, false);
  assert.equal(d.outfit.color.value, 'ocean');
  assert.equal(d.outfit.logo.value, 'whale');
  assert.equal(T.UI_ZH['color.ocean'], '海盐蓝');
  assert.equal(T.UI_ZH['logo.whale'], '小鲸鱼');
  assert.equal(d.userStatus.value, 'normal');
  assert.equal(d.userStatus.mode, 'manual');
  assert.equal(d.extras.routine.enabled, true);
  assert.equal(d.extras.sound.enabled, false);
  assert.equal(d.extras.feeding.enabled, true);
  assert.equal(blank.art.value, 'handdrawn');
  assert.equal(blank.position.value, 'free');
  assert.equal(blank.expression.value, 'smile');
  assert.equal(blank.speech.frequency.value, 'medium');
  assert.equal(blank.thoughts.enabled, true);
  assert.equal(blank.hearts.enabled, true);
  assert.equal(blank.actions.enabled, true);
  assert.equal(blank.outfit.enabled, false);
  assert.equal(blank.outfit.color.value, 'ocean');
  assert.equal(blank.outfit.logo.value, 'whale');
  assert.equal(blank.extras.routine.enabled, true);
  assert.equal(blank.extras.sound.enabled, false);
  assert.equal(blank.extras.feeding.enabled, true);
  for (const state of [d.visible, d.keepEntry, d.position, d.petSize, d.art, d.expression, d.speech, d.speech.frequency, d.petting, d.tailWag, d.bubbles, d.thoughts, d.hearts, d.actions, d.actions.current, d.outfit, d.outfit.color, d.outfit.logo, d.userStatus, d.mood, d.extras.routine, d.extras.sound, d.extras.feeding]) {
    assert.ok(state.mode === 'manual' || state.mode === 'random');
  }
});

run('sanitizeSettings repairs malformed input', () => {
  const repaired = T.sanitizeSettings({
    position: { value: 'middle-of-nowhere', mode: 'weird' },
    petSize: { value: 'giant' },
    art: { value: 'fake-3d' },
    expression: { value: 'explode' },
    outfit: { enabled: true, color: { value: 'midnight' }, logo: { value: 'custom' }, customColor: 'not-a-color', customText: ' 鲸鲸鲸鲸鲸  ' },
    userStatus: { value: 'unknown' },
    modes: { value: 'unknown', focus: { enabled: true, duration: { value: 12 } } },
    speech: { frequency: { value: 'loud' } },
    extras: { extra: true },
  });
  assert.equal(repaired.position.value, 'free');
  assert.equal(repaired.position.mode, 'manual');
  assert.equal(repaired.petSize.value, 'normal');
  assert.equal(repaired.art.value, 'handdrawn');
  assert.equal(repaired.expression.value, 'smile');
  assert.equal(repaired.outfit.color.value, 'ocean');
  assert.equal(repaired.outfit.logo.value, 'whale');
  assert.equal(repaired.outfit.customColor, undefined);
  assert.equal(repaired.outfit.customText, undefined);
  assert.equal(repaired.userStatus.value, 'normal');
  assert.equal(repaired.modes, undefined);
  assert.equal(repaired.speech.frequency.value, 'medium');
  assert.equal(repaired.extras.extra, undefined);
});

run('pet size offers three percentage scales without percent button labels', () => {
  assert.deepEqual([...T.PET_SIZE_IDS], ['normal', 'small', 'large']);
  assert.equal(T.DEFAULT_PET_SIZE, 'normal');
  assert.equal(T.DEFAULT_SETTINGS.petSize.value, 'normal');
  assert.deepEqual({ ...T.PET_SIZE_SCALE }, { normal: 1, small: 0.7, large: 1.2 });
  for (const [id, label, enLabel, scale] of [
    ['normal', '普通鱼', 'Normal fish', 1],
    ['small', '小肥鱼', 'Small fish', 0.7],
    ['large', '大肥鱼', 'Big fish', 1.2],
  ]) {
    assert.equal(T.UI_ZH[`petSize.${id}`], label);
    assert.equal(T.UI_EN[`petSize.${id}`], enLabel);
    assert.ok(!T.UI_ZH[`petSize.${id}`].includes('%'));
    assert.ok(!T.UI_EN[`petSize.${id}`].includes('%'));
    assert.equal(T.resolvePetScale(T.sanitizeSettings({ petSize: { value: id } })), scale);
  }
  const sizeDesc = T.UI_ZH['row.petSize.desc'];
  assert.equal(sizeDesc, '调整鲸鲸的显示大小：普通鱼(原始)，小肥鱼(变小)，大肥鱼(变大)。');
  assert.ok(!sizeDesc.includes('%'));
  assert.equal(T.UI_EN['row.petSize.desc'], 'Adjust how large Jingjing appears: Normal fish (original), Small fish (smaller), Big fish (bigger).');

  const storage = memoryStorage();
  const store = T.createStore({ storage });
  assert.equal(store.getState().settings.petSize.value, 'normal');
  store.setValue('petSize', 'small');
  assert.equal(store.getState().settings.petSize.value, 'small');
  assert.equal(JSON.parse(storage.getItem(T.STORAGE_KEY)).petSize.value, 'small');
  store.setValue('petSize', 'nonsense');
  assert.equal(store.getState().settings.petSize.value, 'normal');
  store.reset();
  assert.equal(store.getState().settings.petSize.value, 'normal');

  const smallPoint = T.freePositionStyle({ x: 0.5, y: 0.5 }, T.FREE_POSITION_EDGE, T.PET_STAGE_WIDTH * 0.7, T.PET_STAGE_HEIGHT * 0.7);
  assert.equal(smallPoint.left, 'calc(50.0000% - 61.6px)');
  assert.equal(smallPoint.top, 'calc(50.0000% - 77px)');
  const largePoint = T.freePositionStyle({ x: 0.5, y: 0.5 }, T.FREE_POSITION_EDGE, T.PET_STAGE_WIDTH * 1.2, T.PET_STAGE_HEIGHT * 1.2);
  assert.equal(largePoint.left, 'calc(50.0000% - 105.6px)');
  assert.equal(largePoint.top, 'calc(50.0000% - 132px)');

  const settingsSource = readFileSync(join(root, 'src/settings.js'), 'utf8');
  assert.ok(settingsSource.includes("key: 'petSize'"));
  assert.ok(settingsSource.includes("className: 'jj-petsize-grid', role: 'radiogroup'"));
  assert.ok(settingsSource.includes('PET_SIZE_IDS.map'));
  assert.ok(settingsSource.includes("store.setValue('petSize', id)"));
  const styleSource = readFileSync(join(root, 'src/styles.js'), 'utf8');
  assert.ok(styleSource.includes('transform: scale(var(--jj-pet-scale, 1));'));
  const petSource = readFileSync(join(root, 'src/pet.js'), 'utf8');
  assert.ok(petSource.includes('const petScale = resolvePetScale(settings);'));
  assert.ok(petSource.includes('width: `${petWidth}px`'));
  assert.ok(petSource.includes('particleLayer)),'), 'the pet stage closes before the unscaled gear, speech, panel and status label');
});

run('the status label under the pet uses #082CFF and a one-step larger font', () => {
  const styleSource = readFileSync(join(root, 'src/styles.js'), 'utf8');
  const block = styleSource.match(/\.jj-status-tag \{([^}]*)\}/)?.[1] || '';
  assert.ok(block.includes('color: #082CFF;'));
  assert.ok(block.includes('font-size: 11px;'));
  const zzz = styleSource.match(/\.jj-zzz \{([^}]*)\}/)?.[1] || '';
  assert.ok(zzz.includes('color: var(--jj-brand);'));
});

run('base expression options drop gentle and pout while keeping them as temporary reactions', () => {
  assert.deepEqual([...T.BASE_EXPRESSION_IDS], ['smile', 'excited', 'love', 'shy', 'sad', 'sleepy', 'thinking', 'focused']);
  assert.equal(T.DEFAULT_EXPRESSION, 'smile');
  assert.equal(T.DEFAULT_SETTINGS.expression.value, 'smile');
  for (const id of ['gentle', 'pout']) {
    assert.ok(T.EXPRESSION_IDS.includes(id), id);
    assert.ok(!T.BASE_EXPRESSION_IDS.includes(id), id);
    assert.equal(T.UI_ZH[`expr.${id}`], undefined, id);
    assert.equal(T.UI_EN[`expr.${id}`], undefined, id);
    assert.equal(T.sanitizeSettings({ expression: { value: id } }).expression.value, 'smile');
  }
  const settingsSource = readFileSync(join(root, 'src/settings.js'), 'utf8');
  assert.ok(settingsSource.includes('BASE_EXPRESSION_IDS.map'));
  assert.ok(!/(?<!BASE_)EXPRESSION_IDS\.map/.test(settingsSource));
});

run('Outfit Mode base expressions apply at once, stay chosen, and Random rolls every five minutes', () => {
  assert.equal(T.EXPRESSION_RANDOM_INTERVAL_MS, 5 * 60 * 1000);
  const store = T.createStore({ storage: memoryStorage() });
  let s = store.getState().settings;
  assert.equal(s.expression.value, 'smile');
  assert.equal(s.expression.mode, 'manual');
  /* Picking an expression is an immediate manual pick. */
  store.setValue('expression', 'shy');
  s = store.getState().settings;
  assert.equal(s.expression.value, 'shy');
  assert.equal(s.expression.mode, 'manual');
  /* Random immediately rolls to a different base expression. */
  store.setChoiceMode('expression', 'random');
  s = store.getState().settings;
  assert.equal(s.expression.mode, 'random');
  assert.notEqual(s.expression.value, 'shy');
  assert.ok(T.BASE_EXPRESSION_IDS.includes(s.expression.value));
  /* Picking a specific expression cancels Random right away. */
  store.setValue('expression', 'love');
  s = store.getState().settings;
  assert.equal(s.expression.value, 'love');
  assert.equal(s.expression.mode, 'manual');
  /* Leaving Outfit Mode cancels Random too. */
  store.setChoiceMode('expression', 'random');
  assert.equal(store.getState().settings.expression.mode, 'random');
  store.setValue('art', 'gallery');
  s = store.getState().settings;
  assert.equal(s.art.value, 'gallery');
  assert.equal(s.expression.mode, 'manual');
  store.setChoiceMode('expression', 'random');
  assert.equal(store.getState().settings.expression.mode, 'manual');
  store.setValue('art', 'handdrawn');
  store.setChoiceMode('expression', 'random');
  assert.equal(store.getState().settings.expression.mode, 'random');
  /* Reset returns to the default 开心 / manual. */
  store.reset();
  s = store.getState().settings;
  assert.equal(s.expression.value, 'smile');
  assert.equal(s.expression.mode, 'manual');

  const settingsSource = readFileSync(join(root, 'src/settings.js'), 'utf8');
  const petSource = readFileSync(join(root, 'src/pet.js'), 'utf8');
  assert.ok(settingsSource.includes("store.setChoiceMode('expression', 'random')"));
  assert.ok(settingsSource.includes("active: settings.expression.mode === 'random'"));
  assert.ok(settingsSource.includes("active: settings.expression.mode !== 'random' && settings.expression.value === id"));
  assert.ok(petSource.includes("if (artMode !== 'handdrawn' || settings.expression.mode !== 'random') return undefined;"));
  assert.ok(petSource.includes("store.roll('expression');"));
  assert.ok(petSource.includes('EXPRESSION_RANDOM_INTERVAL_MS'));
  assert.ok(petSource.includes('expressionValueRef.current === settings.expression.value'));
  assert.ok(petSource.includes('setOverride(null);'));
});

run('logo text strips hidden/bidi formatting and stays bounded', () => {
  assert.equal(T.sanitizeLogoText('\u202e\u2066鲸鲸\u2069'), '鲸鲸');
  assert.equal(T.sanitizeLogoText('a\u0000b\u007fc'), 'abc');
  assert.equal(T.sanitizeLogoText('😀😀😀😀😀'), '😀😀😀😀');
  assert.equal(T.sanitizeLogoText('x'.repeat(10000)), 'xxxx');
});

run('path helpers reject prototype-pollution keys and keep normal paths working', () => {
  const victim = T.sanitizeSettings({});
  T.setByPath(victim, 'outfit.color', 'value', 'sakura');
  assert.equal(T.getByPath(victim, 'outfit.color.value'), 'sakura');
  T.setByPath(victim, '__proto__', 'polluted', true);
  assert.equal(T.sanitizeSettings({}).polluted, undefined);
  assert.equal(T.getByPath(victim, 'constructor.prototype.polluted'), undefined);
  const colorTarget = T.sanitizeSettings({});
  T.setByPath(colorTarget, 'outfit.color', '__proto__', { polluted: true });
  assert.equal(T.getByPath(colorTarget, 'outfit.color.polluted'), undefined);
});

function memoryStorage() {
  const data = new Map();
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(key, String(value)); },
    removeItem(key) { data.delete(key); },
  };
}

run('oversized stored settings fall back to defaults', () => {
  const storage = memoryStorage();
  storage.setItem(T.STORAGE_KEY, `{${' '.repeat(T.MAX_STORED_SETTINGS_CHARS)}}`);
  const store = T.createStore({ storage });
  assert.equal(store.getState().settings.art.value, 'handdrawn');
  assert.equal(store.getState().settings.visible.enabled, true);
});

run('client source has no raw HTML, dynamic code, or network sinks', () => {
  const patterns = [
    ['raw HTML', /dangerouslySetInnerHTML|\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|document\.write\s*\(/],
    ['dynamic code', /\beval\s*\(|new\s+Function\s*\(|Function\s*\(\s*["']/],
    ['network', /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon\s*\(|importScripts\s*\(/],
    ['cross-window messaging', /\bpostMessage\s*\(/],
  ];
  for (const file of readdirSync(join(root, 'src'))) {
    if (!file.endsWith('.js') || file === 'vendor-three.min.js') continue;
    const text = readFileSync(join(root, 'src', file), 'utf8');
    for (const [kind, pattern] of patterns) {
      assert.equal(pattern.test(text), false, `${file} contains ${kind}`);
    }
  }
});

run('store persists a single user status without a runtime mode', () => {
  const storage = memoryStorage();
  const store = T.createStore({ storage });
  assert.equal(store.getState().settings.userStatus.value, 'normal');
  assert.equal(store.getState().mode, undefined);
  assert.deepEqual([...T.USER_STATUS_IDS], ['normal', 'work', 'tired', 'energized', 'study', 'mystery']);
  assert.equal(store.setUserStatus('work'), true);
  assert.equal(store.getState().settings.userStatus.value, 'work');
  const saved = JSON.parse(storage.getItem(T.STORAGE_KEY));
  assert.equal(saved.userStatus.value, 'work');
  assert.equal(saved.userStatus.mode, 'manual');
  assert.equal(saved.modes, undefined);
  assert.equal(store.setUserStatus('tired'), true);
  assert.equal(store.getState().settings.userStatus.value, 'tired');
  assert.equal(store.setUserStatus('invalid'), false);
  assert.equal(store.getState().settings.userStatus.value, 'tired');
  assert.equal(store.getState().focus, undefined);
  assert.equal(store.getState().autoExitAt, undefined);
});

run('random choices roll values and honour visibility', () => {
  const store = T.createStore({ storage: memoryStorage() });
  store.setChoiceMode('position', 'random');
  assert.equal(store.getState().settings.position.mode, 'random');
  assert.ok(T.DOCK_POSITION_IDS.includes(store.getState().settings.position.value));
  store.setChoiceMode('expression', 'random');
  assert.equal(store.getState().settings.expression.mode, 'random');
  assert.ok(T.BASE_EXPRESSION_IDS.includes(store.getState().settings.expression.value));
  store.setSwitch('outfit', true);
  store.setChoiceMode('outfit', 'random');
  assert.ok(T.PALETTE_IDS.includes(store.getState().settings.outfit.color.value));
  assert.ok(T.LOGO_RANDOM_IDS.includes(store.getState().settings.outfit.logo.value));
  const before = store.getState().settings.outfit.color.value;
  store.roll('outfit');
  const after = store.getState().settings.outfit.color.value;
  assert.ok(T.PALETTE_IDS.includes(after));
  assert.notEqual(before, after);
});

run('outfit randomness stays consistent between the parent and its children', () => {
  const store = T.createStore({ storage: memoryStorage() });
  store.setSwitch('outfit', true);
  store.setChoiceMode('outfit', 'random');
  assert.equal(store.getState().settings.outfit.mode, 'random');
  assert.equal(store.getState().settings.outfit.color.mode, 'random');
  assert.equal(store.getState().settings.outfit.logo.mode, 'random');
  store.setChoiceMode('outfit.color', 'manual');
  assert.equal(store.getState().settings.outfit.color.mode, 'manual');
  assert.equal(store.getState().settings.outfit.logo.mode, 'random');
  assert.equal(store.getState().settings.outfit.mode, 'random');
  store.setChoiceMode('outfit.logo', 'manual');
  assert.equal(store.getState().settings.outfit.logo.mode, 'manual');
  assert.equal(store.getState().settings.outfit.mode, 'manual');
  store.setChoiceMode('outfit.logo', 'random');
  assert.equal(store.getState().settings.outfit.mode, 'random');
  assert.equal(store.getState().settings.outfit.color.mode, 'manual');
  store.setChoiceMode('outfit', 'manual');
  assert.equal(store.getState().settings.outfit.mode, 'manual');
  assert.equal(store.getState().settings.outfit.color.mode, 'manual');
  assert.equal(store.getState().settings.outfit.logo.mode, 'manual');
});

run('user statuses are mutually exclusive and survive a reload', () => {
  const storage = memoryStorage();
  const store = T.createStore({ storage });
  assert.equal(store.setUserStatus('study'), true);
  assert.equal(store.getState().settings.userStatus.value, 'study');
  const reloaded = T.createStore({ storage });
  assert.equal(reloaded.getState().settings.userStatus.value, 'study');
  reloaded.setUserStatus('mystery');
  assert.equal(reloaded.getState().settings.userStatus.value, 'mystery');
  assert.equal(reloaded.getState().settings.userStatus.work, undefined);
  reloaded.reset();
  assert.equal(reloaded.getState().settings.userStatus.value, 'normal');
});

run('reset restores defaults', () => {
  const store = T.createStore({ storage: memoryStorage() });
  store.setSwitch('hearts', false);
  store.setSwitch('thoughts', false);
  store.setSwitch('actions', false);
  store.setSwitch('extras.routine', false);
  store.setSwitch('extras.feeding', false);
  store.setValue('speech.frequency', 'chatty');
  store.setValue('art', 'original');
  store.setValue('expression', 'excited');
  store.setSwitch('outfit', true);
  store.setValue('outfit.color', 'sakura');
  store.setValue('outfit.logo', 'heart');
  store.setPosition('bottom-left');
  store.setValue('petSize', 'large');
  store.setValue('actions.current', 'run');
  store.setChoiceMode('position', 'random');
  store.reset();
  assert.equal(store.getState().settings.hearts.enabled, true);
  assert.equal(store.getState().settings.thoughts.enabled, true);
  assert.equal(store.getState().settings.actions.enabled, true);
  assert.equal(store.getState().settings.actions.current.value, 'dance');
  assert.equal(store.getState().settings.art.value, 'handdrawn');
  assert.equal(store.getState().settings.expression.value, 'smile');
  assert.equal(store.getState().settings.outfit.enabled, false);
  assert.equal(store.getState().settings.outfit.color.value, 'ocean');
  assert.equal(store.getState().settings.outfit.logo.value, 'whale');
  assert.equal(store.getState().settings.position.value, 'free');
  assert.equal(store.getState().settings.petSize.value, 'normal');
  assert.equal(store.getState().settings.speech.frequency.value, 'medium');
  assert.equal(store.getState().settings.extras.routine.enabled, true);
  assert.equal(store.getState().settings.extras.sound.enabled, false);
  assert.equal(store.getState().settings.extras.feeding.enabled, true);
  assert.equal(store.getState().settings.position.mode, 'manual');
  assert.equal(store.getState().settings.userStatus.value, 'normal');
});

run('palette derivation returns complete colours', () => {
  assert.ok(!T.PALETTE_IDS.includes('midnight'));
  assert.ok(!T.LOGO_IDS.includes('custom'));
  assert.equal(T.UI_ZH['color.midnight'], undefined);
  assert.equal(T.UI_ZH['color.custom'], undefined);
  assert.equal(T.UI_ZH['logo.custom'], undefined);
  const settings = T.sanitizeSettings({ outfit: { enabled: true, color: { value: 'lavender' } } });
  const palette = T.resolvePalette(settings);
  assert.equal(palette.id, 'lavender');
  for (const key of ['dress', 'dressDark', 'dressDeep', 'dressLight', 'bow', 'bowDark', 'accent', 'shoe', 'logoInk']) {
    assert.match(palette[key], /^#[0-9a-f]{6}$/i, key);
  }
  const disabled = T.sanitizeSettings({ outfit: { enabled: false, color: { value: 'lavender' } } });
  assert.equal(T.resolvePalette(disabled).id, 'ocean');
});

run('mint outfit uses a mint-green hair bow and leaves other palettes untouched', () => {
  const mint = T.PALETTE_DEFS.find((palette) => palette.id === 'mint');
  assert.equal(mint.dress, '#25625d');
  assert.equal(mint.accent, '#c8fff0');
  assert.equal(mint.bow, '#7edfc7');
  assert.notEqual(mint.bow, '#f6d77d');
  const bowRgb = [1, 3, 5].map((offset) => parseInt(mint.bow.slice(offset, offset + 2), 16));
  assert.ok(bowRgb[1] > bowRgb[0] && bowRgb[2] > bowRgb[0], 'mint bow is green/teal rather than yellow');
  const palette = T.resolvePalette(T.sanitizeSettings({ outfit: { enabled: true, color: { value: 'mint' }, logo: { value: 'whale' } } }));
  assert.equal(palette.id, 'mint');
  assert.equal(palette.bow, '#7edfc7');
  assert.equal(
    Array.from(T.PALETTE_DEFS).filter((item) => item.id !== 'mint').map((item) => item.bow).join('|'),
    '#7cc9d9|#ffb3cb|#ffd07a|#c9b4ff',
  );
});

run('every expression renders an SVG tree without throwing', () => {
  const palette = T.resolvePalette(T.DEFAULT_SETTINGS);
  const logo = { kind: 'whale', text: '' };
  for (const expression of T.EXPRESSION_IDS) {
    const tree = T.PetSprite({ expression, palette, logo });
    assert.equal(tree.type, 'svg', expression);
    assert.ok(Array.isArray(tree.children) && tree.children.length > 0, expression);
  }
  const blinkTree = T.PetSprite({ expression: 'gentle', blink: true, palette, logo });
  assert.equal(blinkTree.type, 'svg');
});

run('Mix & Match keeps the reference layers, tail and live expressions', () => {
  const palette = T.resolvePalette(T.DEFAULT_SETTINGS);
  const logo = { kind: 'whale', text: '' };
  const imagesIn = (tree) => collectNodes(tree).filter((node) => node.type === 'image');
  const classesIn = (tree, name) => collectNodes(tree).filter((node) => (
    node.props && typeof node.props.className === 'string'
      && node.props.className.split(/\s+/).includes(name)
  ));

  assert.deepEqual(
    Object.keys(T.FACE_EXPRESSIONS).sort(),
    [...T.EXPRESSION_IDS].sort(),
  );

  const gentle = T.PetSprite({ expression: 'gentle', palette, logo });
  assert.match(gentle.props.className, /\bjj-svg\b/);
  assert.match(gentle.props.className, /\bjj-mix\b/);
  const tail = classesIn(gentle, 'jj-tail');
  assert.equal(tail.length, 1);
  assert.equal(tail[0].props.style.transformOrigin, '188.9px 298.3px');
  assert.equal(tail[0].props.style.transformBox, 'view-box');
  const baseImages = classesIn(gentle, 'jj-mix-base');
  assert.equal(baseImages.length, 1);
  assert.ok(baseImages[0].props.href.startsWith('data:image/webp;base64,'));
  assert.equal(imagesIn(gentle).length, 2, 'idle open-eyed pet has tail + base images');
  assert.equal(classesIn(gentle, 'jj-mix-mouth').length, 1);
  assert.equal(classesIn(gentle, 'jj-mix-eyes').length, 0);

  for (const expression of T.EXPRESSION_IDS) {
    const tree = T.PetSprite({ expression, palette, logo });
    assert.equal(classesIn(tree, 'jj-mix-mouth').length, 1, expression);
  }

  /* The five formerly heavy-browed expressions share the same open eyes as
   * Smile (no painted eyebrows), while blink still overlays the closed lids. */
  const baseEyeExpressions = ['gentle', 'smile', 'excited', 'love', 'shy', 'sad', 'pout', 'thinking', 'focused'];
  for (const expression of baseEyeExpressions) {
    assert.equal(T.FACE_EXPRESSIONS[expression].eyes, 'base', expression);
    const tree = T.PetSprite({ expression, palette, logo });
    assert.equal(classesIn(tree, 'jj-mix-eyes').length, 0, `${expression} uses the shared base eyes`);
    assert.equal(classesIn(tree, 'jj-mix-closed-lids').length, 0, expression);
    const closed = T.PetSprite({ expression, blink: true, palette, logo });
    assert.equal(classesIn(closed, 'jj-mix-eyes').length, 1, `${expression} blink keeps the closed-eye layer`);
    assert.equal(classesIn(closed, 'jj-mix-closed-lids').length, 1, `${expression} blink keeps the lids`);
  }
  const sleepyHref = (() => {
    const eyes = classesIn(T.PetSprite({ expression: 'sleepy', palette, logo }), 'jj-mix-eyes');
    assert.equal(eyes.length, 1);
    return eyes[0].props.href;
  })();
  for (const expression of ['gentle', 'smile', 'excited', 'love', 'shy', 'sad', 'focused']) {
    const eyes = classesIn(T.PetSprite({ expression, blink: true, palette, logo }), 'jj-mix-eyes');
    assert.equal(eyes.length, 1, expression);
    assert.equal(eyes[0].props.href, sleepyHref, expression);
  }

  const sleepy = T.PetSprite({ expression: 'sleepy', palette, logo });
  assert.equal(classesIn(sleepy, 'jj-mix-closed-lids').length, 1);
  assert.equal(imagesIn(sleepy).length, 3, 'sleepy closed-lid patch is layered over the tail and base');
  const blink = T.PetSprite({ expression: 'gentle', blink: true, palette, logo });
  assert.equal(classesIn(blink, 'jj-mix-closed-lids').length, 1);
  assert.equal(imagesIn(blink).length, 3);
});

run('Mix & Match recolours original outfit pixels and swaps the apron logo', () => {
  const outfitOn = (extra) => T.sanitizeSettings({ outfit: { enabled: true, ...extra } });
  const palette = T.resolvePalette(outfitOn({ color: { value: 'sakura' } }));
  assert.equal(palette.id, 'sakura');
  const heart = T.resolveLogo(outfitOn({ logo: { value: 'heart' } }));
  const whale = T.resolveLogo(outfitOn({ logo: { value: 'whale' } }));
  assert.equal(heart.kind, 'heart');
  assert.equal(whale.kind, 'whale');
  const classesIn = (tree, name) => collectNodes(tree).filter((node) => (
    node.props && typeof node.props.className === 'string'
      && node.props.className.split(/\s+/).includes(name)
  ));

  const tree = T.PetSprite({ expression: 'gentle', palette, logo: heart });
  const nodes = collectNodes(tree);
  const masks = nodes.filter((node) => node.type === 'mask');
  const filters = nodes.filter((node) => node.type === 'filter');
  assert.equal(masks.length, 3, 'dress, bow and shoe masks');
  assert.equal(filters.length, 3, 'dress, bow and shoe recolour filters');
  assert.equal(classesIn(tree, 'jj-mix-dye').length, 3);
  for (const filter of filters) {
    assert.equal(filter.props.colorInterpolationFilters, 'sRGB');
    assert.equal(filter.children[0].type, 'feComponentTransfer');
  }
  assert.equal(classesIn(tree, 'jj-mix-logo').length, 1);
  const logoTransform = classesIn(tree, 'jj-mix-logo')[0].children[0].props.transform;
  const logoX = Number(logoTransform.match(/^translate\(([-0-9.]+) /)?.[1]);
  assert.ok(Math.abs(logoX - 95.2) < 0.001, `logo overlay shifted right: ${logoTransform}`);

  const whaleTree = T.PetSprite({ expression: 'gentle', palette, logo: whale });
  assert.equal(classesIn(whaleTree, 'jj-mix-logo').length, 0);
  const baseHref = (target) => classesIn(target, 'jj-mix-base')[0].props.href;
  assert.notEqual(baseHref(tree), baseHref(whaleTree), 'non-whale logos use the cleaned apron base');
  const plainTree = T.PetSprite({
    expression: 'gentle',
    palette: T.resolvePalette(T.DEFAULT_SETTINGS),
    logo: whale,
  });
  assert.equal(collectNodes(plainTree).filter((node) => node.type === 'mask').length, 0);
});

run('art mode defaults to Outfit mode and keeps all four modes available', () => {
  const palette = T.resolvePalette(T.DEFAULT_SETTINGS);
  const logo = { kind: 'whale', text: '' };
  assert.equal(T.DEFAULT_ART_MODE, 'handdrawn');
  assert.equal(T.DEFAULT_SETTINGS.art.value, 'handdrawn');
  assert.equal(T.resolveArtMode(T.DEFAULT_SETTINGS), 'handdrawn');
  assert.deepEqual([...T.ART_MODE_IDS], ['original', 'gallery', 'card', 'handdrawn']);
  assert.equal(T.resolveArtMode(T.sanitizeSettings({ art: { value: 'original' } })), 'original');
  assert.equal(T.resolveArtMode(T.sanitizeSettings({ art: { value: 'gallery' } })), 'gallery');
  assert.equal(T.resolveArtMode(T.sanitizeSettings({ art: { value: 'card' } })), 'card');
  assert.equal(T.resolveArtMode(T.sanitizeSettings({ art: { value: 'handdrawn' } })), 'handdrawn');
  for (const key of ['row.art.desc', 'row.art.noteOriginal', 'row.art.noteGallery', 'row.art.noteCard', 'row.art.noteHanddrawn']) {
    assert.equal(T.UI_ZH[key], undefined);
    assert.equal(T.UI_EN[key], undefined);
  }
  const settingsSource = readFileSync(join(root, 'src/settings.js'), 'utf8');
  assert.ok(!settingsSource.includes("descKey: 'row.art.desc'"));
  assert.ok(!settingsSource.includes('row.art.note'));
  assert.ok(!settingsSource.includes('jj-art-note'));
  assert.ok(settingsSource.includes("descKey ? h('div', { className: 'jj-row-desc' }, t(descKey)) : null"));

  const original = T.PetPortrait({ artMode: 'original', expression: 'gentle', blink: false, palette, logo });
  assert.equal(typeof original.type, 'function');
  assert.equal(original.type, T.Whale3D);
  assert.equal(original.props.blink, false);
  const originalBlink = T.PetPortrait({ artMode: 'original', expression: 'gentle', blink: true, palette, logo });
  assert.equal(originalBlink.type, T.Whale3D);
  assert.equal(originalBlink.props.blink, true);

  const gallery = T.PetPortrait({ artMode: 'gallery', expression: 'gentle', blink: false, palette, logo });
  assert.equal(gallery.type, T.WhaleGallery3D);
  assert.equal(gallery.props.blink, false);
  const galleryBlink = T.PetPortrait({ artMode: 'gallery', expression: 'gentle', blink: true, palette, logo });
  assert.equal(galleryBlink.type, T.WhaleGallery3D);
  assert.equal(galleryBlink.props.blink, true);

  const card = T.PetPortrait({ artMode: 'card', expression: 'gentle', blink: false, palette, logo });
  assert.equal(card.type, T.ThreePet);
  assert.equal(card.props.blink, false);
  const cardBlink = T.PetPortrait({ artMode: 'card', expression: 'gentle', blink: true, palette, logo });
  assert.equal(cardBlink.type, T.ThreePet);
  assert.equal(cardBlink.props.blink, true);

  const handdrawn = T.PetPortrait({ artMode: 'handdrawn', expression: 'gentle', blink: false, palette, logo });
  assert.equal(handdrawn.type, T.PetSprite);
});

run('Simple Mode blinks with a closed-lid plane aligned to the artwork and cleans it up', () => {
  const petSource = readFileSync(join(root, 'src/pet.js'), 'utf8');
  const threeSource = readFileSync(join(root, 'src/pet3d.js'), 'utf8');
  const buildSource = readFileSync(join(root, 'scripts/build.mjs'), 'utf8');
  /* The blink clock includes the Simple Mode card, not only Outfit Mode. */
  assert.ok(petSource.includes('if (!visible) {'));
  assert.ok(petSource.includes('setBlink(true);'));
  assert.ok(petSource.includes('setBlink(false);'));
  /* ThreePet takes the blink prop and draws the closed lids after the art. */
  assert.ok(threeSource.includes('function ThreePet({ blink = false } = {})'));
  assert.ok(threeSource.includes('JJ_REFERENCE_EYES_CLOSED_IMAGE'));
  assert.ok(threeSource.includes('lidMesh.renderOrder = 1;'));
  assert.ok(threeSource.includes('lidMesh.visible = next;'));
  assert.ok(threeSource.includes('if (lidTexture) lidTexture.dispose();'));
  assert.ok(threeSource.includes('if (lidMaterial) lidMaterial.dispose();'));
  assert.ok(threeSource.includes('delete host.dataset.blink;'));
  /* The overlay is embedded locally and is aligned to the 884x1200 card. */
  assert.ok(buildSource.includes('reference-eyes-closed.webp'));
  const asset = readFileSync(join(root, 'src/assets/reference-eyes-closed.webp'));
  const original = readFileSync(join(root, 'src/assets/reference.webp'));
  const dims = (buffer) => ({
    width: buffer.readUIntLE(24, 3) + 1,
    height: buffer.readUIntLE(27, 3) + 1,
  });
  assert.equal(asset.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(asset.subarray(8, 12).toString('ascii'), 'WEBP');
  assert.equal(asset.subarray(12, 16).toString('ascii'), 'VP8X');
  assert.ok((asset[20] & 0x10) !== 0, 'closed-lid WebP has an alpha channel');
  assert.deepEqual(dims(asset), dims(original));
  assert.deepEqual(dims(asset), { width: 884, height: 1200 });
  assert.ok(asset.length < 60000, 'closed-lid overlay stays lightweight');
  const embedded = code.match(/const JJ_REFERENCE_EYES_CLOSED_IMAGE = '([^']+)'/);
  assert.ok(embedded && embedded[1].startsWith('data:image/webp;base64,'));
  assert.equal(Buffer.from(embedded[1].split(',')[1], 'base64').length, asset.length);
});

run('Standard 3D front view blinks with a closed-lid layer that stays out of other views', () => {
  const petSource = readFileSync(join(root, 'src/pet.js'), 'utf8');
  const threeSource = readFileSync(join(root, 'src/pet3d.js'), 'utf8');
  const buildSource = readFileSync(join(root, 'scripts/build.mjs'), 'utf8');
  assert.ok(petSource.includes('if (!visible) {'));
  assert.ok(threeSource.includes('function Whale3D({ actionKind, actionId, actionDuration, blink = false })'));
  assert.ok(threeSource.includes('JJ_WHALE_FRONT_EYES_CLOSED_IMAGE'));
  assert.ok(threeSource.includes("setPlane('frontClosed', live.blink ? frontWeight : 0);"));
  assert.ok(threeSource.includes("setPlane('frontClosed', liveRef.current.blink ? 1 : 0);"));
  assert.ok(threeSource.includes('blinkApiRef.current = applyBlink;'));
  assert.ok(threeSource.includes("host.dataset.blink = blinkOn ? 'on' : 'off';"));
  /* The overlay is embedded locally and is aligned to the 660x800 front view. */
  assert.ok(buildSource.includes('whale-front-eyes-closed.webp'));
  const asset = readFileSync(join(root, 'src/assets/whale-front-eyes-closed.webp'));
  const base = readFileSync(join(root, 'src/assets/whale-front.webp'));
  const dims = (buffer) => ({
    width: buffer.readUIntLE(24, 3) + 1,
    height: buffer.readUIntLE(27, 3) + 1,
  });
  assert.equal(asset.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(asset.subarray(8, 12).toString('ascii'), 'WEBP');
  assert.equal(asset.subarray(12, 16).toString('ascii'), 'VP8X');
  assert.ok((asset[20] & 0x10) !== 0, 'closed-lid WebP has an alpha channel');
  assert.deepEqual(dims(asset), dims(base));
  assert.deepEqual(dims(asset), { width: 660, height: 800 });
  assert.ok(asset.length < 60000, 'closed-lid overlay stays lightweight');
  const embedded = code.match(/const JJ_WHALE_FRONT_EYES_CLOSED_IMAGE = '([^']+)'/);
  assert.ok(embedded && embedded[1].startsWith('data:image/webp;base64,'));
  assert.equal(Buffer.from(embedded[1].split(',')[1], 'base64').length, asset.length);
});

run('Simulated 3D front title blinks only at rest and cancels the lids when a turn starts', () => {
  const petSource = readFileSync(join(root, 'src/pet.js'), 'utf8');
  const threeSource = readFileSync(join(root, 'src/pet3d.js'), 'utf8');
  const buildSource = readFileSync(join(root, 'scripts/build.mjs'), 'utf8');
  assert.ok(petSource.includes('if (!visible) {'));
  assert.ok(petSource.includes('}, [artMode, visible]);'));
  assert.ok(threeSource.includes('function WhaleGallery3D({ actionKind, actionId, actionDuration, blink = false })'));
  assert.ok(threeSource.includes("const textureKeys = [...JJ_GALLERY_FRONT_IDS, ...JJ_GALLERY_TURN_IDS, 'titleClosed'];"));
  assert.ok(threeSource.includes('JJ_GALLERY_FRONT_TITLE_EYES_CLOSED_IMAGE'));
  assert.ok(threeSource.includes("if (targetKey === 'title' && live.blink) {"));
  assert.ok(threeSource.includes('targets[closedIndex] = 1;'));
  assert.ok(threeSource.includes('const closedIndex = textureIndex.titleClosed;'));
  /* A turn (idle turn or dance) uses the spinning branch, which never sets
   * the closed target, so the blink is cancelled the frame it starts. */
  assert.ok(threeSource.includes('const spinning = idleTurning || action === \'dance\';'));
  /* The overlay is embedded locally and is aligned to the 560x640 title art. */
  assert.ok(buildSource.includes('gallery-front-title-eyes-closed.webp'));
  const asset = readFileSync(join(root, 'src/assets/gallery-front-title-eyes-closed.webp'));
  const base = readFileSync(join(root, 'src/assets/gallery-front-title.webp'));
  const dims = (buffer) => ({
    width: buffer.readUIntLE(24, 3) + 1,
    height: buffer.readUIntLE(27, 3) + 1,
  });
  assert.equal(asset.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(asset.subarray(8, 12).toString('ascii'), 'WEBP');
  assert.equal(asset.subarray(12, 16).toString('ascii'), 'VP8X');
  assert.ok((asset[20] & 0x10) !== 0, 'closed-lid WebP has an alpha channel');
  assert.deepEqual(dims(asset), dims(base));
  assert.deepEqual(dims(asset), { width: 560, height: 640 });
  assert.ok(asset.length < 60000, 'closed-lid overlay stays lightweight');
  const embedded = code.match(/const JJ_GALLERY_FRONT_TITLE_EYES_CLOSED_IMAGE = '([^']+)'/);
  assert.ok(embedded && embedded[1].startsWith('data:image/webp;base64,'));
  assert.equal(Buffer.from(embedded[1].split(',')[1], 'base64').length, asset.length);
});

run('Zzz never leaks from a hidden expression in 3D or 2.5D art mode', () => {
  assert.equal(T.shouldShowZzz('original', 'sleepy'), false);
  assert.equal(T.shouldShowZzz('original', 'gentle'), false);
  assert.equal(T.shouldShowZzz('gallery', 'sleepy'), false);
  assert.equal(T.shouldShowZzz('gallery', 'gentle'), false);
  assert.equal(T.shouldShowZzz('card', 'sleepy'), false);
  assert.equal(T.shouldShowZzz('card', 'gentle'), false);
  assert.equal(T.shouldShowZzz('handdrawn', 'sleepy'), true);
  assert.equal(T.shouldShowZzz('handdrawn', 'gentle'), false);
});

run('thinking adds a question mark and the adjusted mouths use wider, clearer curves', () => {
  const palette = T.resolvePalette(T.DEFAULT_SETTINGS);
  const logo = { kind: 'whale', text: '' };
  const classesIn = (tree, name) => collectNodes(tree).filter((node) => (
    node.props && typeof node.props.className === 'string'
      && node.props.className.split(/\s+/).includes(name)
  ));
  const thinking = T.PetSprite({ expression: 'thinking', palette, logo });
  assert.equal(T.FACE_EXPRESSIONS.thinking.questionMark, true);
  assert.equal(classesIn(thinking, 'jj-mix-question').length, 1);
  assert.equal(classesIn(thinking, 'jj-mix-thoughts').length, 1);
  assert.equal(classesIn(T.PetSprite({ expression: 'smile', palette, logo }), 'jj-mix-question').length, 0);
  const mouthPath = (expression) => {
    const group = classesIn(T.PetSprite({ expression, palette, logo }), 'jj-mix-mouth')[0];
    return collectNodes(group).find((node) => node.type === 'path');
  };
  const smile = mouthPath('smile');
  assert.equal(smile.props.strokeWidth, 1.45);
  assert.equal(smile.props.d, 'M101.6 200.0 Q107.5 207.8 113.4 200.0');
  const wavy = mouthPath('shy');
  assert.equal(wavy.props.strokeWidth, 1.4);
  assert.equal(wavy.props.d, 'M99.5 202.0 Q101.5 199.2 103.5 202.0 Q105.5 204.8 107.5 202.0 Q109.5 199.2 111.5 202.0 Q113.5 204.8 115.5 202.0');
  const frown = mouthPath('sad');
  assert.equal(frown.props.strokeWidth, 1.45);
  assert.equal(frown.props.d, 'M101.6 205.8 Q107.5 197.2 113.4 205.8');
});

run('the 3D view turntable maps yaw to supplied views and blends at boundaries', () => {
  assert.deepEqual([...T.JJ_WHALE_VIEW_IDS], ['front', 'right', 'back', 'left']);
  assert.deepEqual([...T.jjWhaleViewWeights(0)], [1, 0, 0, 0]);
  assert.deepEqual([...T.jjWhaleViewWeights(Math.PI / 2)], [0, 1, 0, 0]);
  assert.deepEqual([...T.jjWhaleViewWeights(Math.PI)], [0, 0, 1, 0]);
  assert.deepEqual([...T.jjWhaleViewWeights(Math.PI * 1.5)], [0, 0, 0, 1]);
  assert.deepEqual([...T.jjWhaleViewWeights(-Math.PI / 2)], [0, 0, 0, 1]);
  assert.deepEqual([...T.jjWhaleViewWeights(0.3)], [1, 0, 0, 0]);
  const mid = T.jjWhaleViewWeights(Math.PI / 4);
  assert.ok(mid[0] > 0 && mid[1] > 0);
  assert.ok(Math.abs(mid.reduce((sum, value) => sum + value, 0) - 1) < 1e-9);
  assert.ok(T.jjWhaleIdleTurn(20) > 0);
  assert.equal(T.jjWhaleIdleTurn(5), 0);
});

run('the New 3D gallery uses five front poses and a fifteen-frame CCW turn', () => {
  assert.deepEqual([...T.JJ_GALLERY_FRONT_IDS], ['title', 'smile', 'relaxed', 'open', 'excited']);
  assert.deepEqual([...T.JJ_GALLERY_FRONT_SOURCES], ['10', '6', '7', 'title', '115']);
  assert.deepEqual([...T.JJ_GALLERY_TURN_IDS], [
    'turn01', 'turn02', 'turn03', 'turn04', 'turn05', 'turn06', 'turn07', 'turn08',
    'turn09', 'turn10', 'turn11', 'turn12', 'turn13', 'turn14', 'turn15',
  ]);
  assert.deepEqual([...T.JJ_GALLERY_TURN_SOURCES], [
    '1', '118', '110', '2', '4', '113', '103', '5',
    '114', '102', '105', '108', '3', '107', '112',
  ]);
  assert.equal(T.JJ_GALLERY_TURN_IDS.length, 15);
  const allSources = [...T.JJ_GALLERY_FRONT_SOURCES, ...T.JJ_GALLERY_TURN_SOURCES];
  assert.equal(allSources.length, 20);
  assert.equal(new Set(allSources).size, 20);

  const front = T.jjGalleryRotationWeights(0);
  assert.equal(front.length, 15);
  assert.equal(front[0], 1);
  assert.equal(front.slice(1).reduce((sum, value) => sum + value, 0), 0);
  const firstLayers = T.jjGalleryRotationLayers(0);
  assert.deepEqual([...Object.keys(firstLayers)].sort(), ['base', 'blend', 'next']);
  assert.equal(firstLayers.base, 0);
  assert.equal(firstLayers.next, 1);
  assert.equal(firstLayers.blend, 0);
  const quarter = T.jjGalleryRotationWeights((Math.PI * 2) / 15);
  assert.ok(Math.abs(quarter[1] - 1) < 1e-9);
  const mid = T.jjGalleryRotationWeights(Math.PI / 15);
  assert.ok(Math.abs(mid[0] - 0.5) < 1e-9 && Math.abs(mid[1] - 0.5) < 1e-9);
  const midLayers = T.jjGalleryRotationLayers(Math.PI / 15);
  assert.ok(midLayers.base === 0 && midLayers.next === 1 && Math.abs(midLayers.blend - 0.5) < 1e-9);
  const wrapLayers = T.jjGalleryRotationLayers((Math.PI * 2 * 14.5) / 15);
  assert.ok(wrapLayers.base === 14 && wrapLayers.next === 0 && Math.abs(wrapLayers.blend - 0.5) < 1e-9);
  const wrapped = T.jjGalleryRotationWeights(Math.PI * 1.999);
  assert.ok(wrapped[0] > 0.99 && wrapped[14] < 0.01);
  assert.ok(Math.abs(T.jjGalleryRotationWeights(-Math.PI / 15).reduce((sum, value) => sum + value, 0) - 1) < 1e-9);

  assert.equal(T.jjGalleryFrontPose(null), 'title');
  assert.equal(T.jjGalleryFrontPose('run'), 'excited');
  assert.equal(T.jjGalleryFrontPose('cute'), 'open');
  assert.equal(T.jjGalleryFrontPose('bounce'), 'excited');
  assert.ok(T.jjGalleryIdleTurn(20) > 0);
  assert.equal(T.jjGalleryIdleTurn(5), 0);
});

run('gallery turn 12–15 put the corrected 15,14,13,12 frames under continuous names', () => {
  const dir = join(root, 'src/assets');
  const sha = (name) => createHash('sha256').update(readFileSync(join(dir, name))).digest('hex');
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) {
    const file = `gallery-turn-${String(n).padStart(2, '0')}.webp`;
    assert.ok(existsSync(join(dir, file)), file);
    assert.equal(readFileSync(join(dir, file)).subarray(8, 12).toString('ascii'), 'WEBP', file);
  }
  /* Recorded before the reorder: the old 15/14/13/12 now live at 12/13/14/15. */
  assert.equal(sha('gallery-turn-12.webp'), '23682790b9e1832923954b27111689fe795e99a8e0803170b1373e892b15dd8e');
  assert.equal(sha('gallery-turn-13.webp'), 'a107529568a21f45d4b71610367a2f4dc1e09d92bcd96b8f588dec43ec7ddb5b');
  assert.equal(sha('gallery-turn-14.webp'), '6f9955a52c710bd536f9d6ecbe8dfc3236adc7722b75b3c77ac1d14ba340c4cd');
  assert.equal(sha('gallery-turn-15.webp'), 'ecf49777f5218279cdf6550f2001ae2bd63863e95d0e3e3300194900c9f5d046');
  assert.deepEqual([...T.JJ_GALLERY_TURN_SOURCES].slice(11), ['108', '3', '107', '112']);
});

run('gallery front title/open swap: default is the open-eyed front, cute uses the eye-closed pose', () => {
  const dir = join(root, 'src/assets');
  const sha = (name) => createHash('sha256').update(readFileSync(join(dir, name))).digest('hex');
  /* After the swap: title carries the old open front-face art, open carries
   * the old title cute pose. The other three front frames stay untouched. */
  assert.equal(sha('gallery-front-title.webp'), 'fed1e302d1040405ff27109e6192f3a81e3369fee6851394d80cdbadb9f600cb');
  assert.equal(sha('gallery-front-open.webp'), '96e54dd759f080c4a17fba89ca6344212da175d624ebffb839ad7ace3bfd48a3');
  assert.equal(sha('gallery-front-smile.webp'), 'ed1dd85dcc4a309d9ccb178c12aed3648880ace806a6008340d255f2ba28856b');
  assert.equal(sha('gallery-front-relaxed.webp'), '68cc0926af7ea58b83c9341056e811872fcc8dc8e7a3225de131912cc9b1df47');
  assert.equal(sha('gallery-front-excited.webp'), '8c2a2fb9ee63b54f47d99b5f899b9c5442bd4668bb7cc55022637247dba2dcf3');
  assert.deepEqual([...T.JJ_GALLERY_FRONT_IDS], ['title', 'smile', 'relaxed', 'open', 'excited']);
  assert.deepEqual([...T.JJ_GALLERY_FRONT_SOURCES], ['10', '6', '7', 'title', '115']);
  assert.equal(T.jjGalleryFrontPose(null), 'title');
  assert.equal(T.jjGalleryFrontPose('cute'), 'open');
});

run('gallery idle turn ends on the turn13 arms-up frame and never plays the waving tail frames', () => {
  assert.equal(T.JJ_GALLERY_TURN_IDS.length, 15, 'the fifteen supplied frames stay available');
  assert.equal(T.JJ_GALLERY_TURN_IDS[12], 'turn13');
  /* The idle turn begins at turn01 and tops out on frame index 12 (turn13). */
  const start = T.jjGalleryRotationLayers(T.jjGalleryIdleTurn(19.01));
  assert.equal(start.base, 0);
  const peakYaw = T.jjGalleryIdleTurn(24.2 - 1e-7);
  assert.ok(Math.abs(peakYaw - (Math.PI * 2 * 12) / 15) < 1e-4);
  const peak = T.jjGalleryRotationLayers(peakYaw);
  assert.ok(peak.base <= 12 && peak.next <= 12, `idle turn enters tail frames: ${peak.base}/${peak.next}`);
  assert.equal(peak.next, 12);
  assert.ok(peak.blend > 0.999);
  assert.equal(T.jjGalleryIdleTurn(19), 0);
  assert.equal(T.jjGalleryIdleTurn(24.2), 0);
  /* The dance spin still walks through the whole fifteen-frame loop. */
  const all = new Set();
  for (let index = 0; index <= 600; index += 1) {
    all.add(T.jjGalleryRotationLayers((index / 600) * Math.PI * 2).base);
  }
  assert.equal(all.size, 15);
});

run('time periods and time formatting behave', () => {
  const morning = new Date(2026, 0, 1, 8, 0, 0);
  const night = new Date(2026, 0, 1, 23, 30, 0);
  assert.equal(T.timePeriod(morning), 'morning');
  assert.equal(T.timePeriod(night), 'night');
  assert.equal(T.formatRemaining(25 * 60 * 1000), '25:00');
  assert.equal(T.formatRemaining(-100), '00:00');
  assert.equal(T.formatRemaining(59 * 1000), '00:59');
});

run('speech picker avoids repeating itself', () => {
  const memory = {};
  let previous = null;
  for (let i = 0; i < 12; i += 1) {
    const text = T.pickSpeechLine('zh', 'idle', undefined, memory, () => 0);
    assert.ok(text.length > 0);
    if (previous !== null) assert.notEqual(text, previous);
    previous = text;
  }
});

run('routine single-line speech is pickable for every time period', () => {
  const probeDates = [
    new Date(2026, 0, 1, 8, 0, 0),
    new Date(2026, 0, 1, 12, 0, 0),
    new Date(2026, 0, 1, 15, 0, 0),
    new Date(2026, 0, 1, 20, 0, 0),
    new Date(2026, 0, 1, 23, 30, 0),
  ];
  const periods = new Set(probeDates.map((date) => T.timePeriod(date)));
  assert.deepEqual([...periods].sort(), ['afternoon', 'evening', 'morning', 'night', 'noon']);
  for (const part of [...periods, 'break', 'checkin']) {
    assert.equal(
      T.pickSpeechLine('zh', 'routine', part, {}, () => 0),
      T.SPEECH_LINES.zh.routine[part],
      `zh routine ${part}`,
    );
    assert.equal(
      T.pickSpeechLine('en', 'routine', part, {}, () => 0),
      T.SPEECH_LINES.en.routine[part],
      `en routine ${part}`,
    );
  }
});

run('apply wires locale and only the pet overlay slot', () => {
  const calls = [];
  const ctx = {
    effect(fn) { const dispose = fn(); calls.push(['effect', typeof dispose]); return dispose || (() => {}); },
    locale: {
      register(ns, dicts) { calls.push(['locale', ns, Object.keys(dicts).sort().join(',')]); return () => {}; },
      bind() { return (key) => key; },
    },
    slots: {
      inject(key, callback) { calls.push(['inject', key]); callback(); return () => {}; },
      register(options) { calls.push(['register', options.name, options.id, options.order, typeof options.label]); return () => {}; },
    },
  };
  plugin.apply(ctx);
  assert.ok(calls.some((row) => row[0] === 'locale' && row[1] === 'dsh-jingjing-pet'));
  assert.ok(calls.some((row) => row[0] === 'inject' && row[1] === 'shell.overlay'));
  assert.ok(calls.some((row) => row[0] === 'register' && row[1] === 'shell.overlay'));
  for (const name of ['settings.section', 'settings.section.icon']) {
    assert.ok(!calls.some((row) => row[0] === 'inject' && row[1] === name), `unexpected inject ${name}`);
    assert.ok(!calls.some((row) => row[0] === 'register' && row[1] === name), `unexpected register ${name}`);
  }
  assert.equal(T.sanitizeSettings({ visible: { enabled: false } }).visible.enabled, true);
  assert.equal(T.UI_ZH['row.visible.title'], undefined);
  assert.equal(T.UI_EN['row.visible.title'], undefined);
  assert.equal(T.UI_ZH['settings.openInDsh'], undefined);
});

run('English and Chinese readmes cross-link and keep the current outfit screenshots', () => {
  const readmeZh = readFileSync(join(root, 'README.md'), 'utf8');
  const readmeEn = readFileSync(join(root, 'README.en.md'), 'utf8');
  assert.ok(readmeZh.includes('[English README](README.en.md)'));
  assert.ok(readmeEn.includes('[简体中文版 README](README.md)'));
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const manifests = [pkg];
  const productPath = join(root, 'package_product.json');
  if (existsSync(productPath)) manifests.push(JSON.parse(readFileSync(productPath, 'utf8')));
  for (const name of ['README.md', 'README.en.md']) {
    for (const manifest of manifests) assert.ok(manifest.files.includes(name), `${manifest.name} includes ${name}`);
  }
  for (const manifest of manifests) assert.ok(!manifest.files.includes('README.zh-CN.md'));
  for (const index of [1, 2, 3]) {
    const shot = `ScreenShot_${index}.png`;
    assert.ok(readmeEn.includes(`![Outfit Mode preview](${shot})`), shot);
    assert.ok(readmeZh.includes(`![穿搭模式预览](${shot})`), shot);
    for (const manifest of manifests) assert.ok(manifest.files.includes(shot), `${manifest.name} includes ${shot}`);
    assert.equal(readFileSync(join(root, shot)).subarray(1, 4).toString('ascii'), 'PNG', `${shot} is PNG`);
  }
  assert.ok(pkg.files.includes('preview-mix-tip.webp'));
  assert.ok(!pkg.files.includes('preview-mix.webp'));
  const oldPreview = join(root, 'preview-mix.webp');
  const newPreview = join(root, 'preview-mix-tip.webp');
  assert.ok(!existsSync(oldPreview), 'obsolete preview-mix.webp is removed');
  assert.ok(existsSync(newPreview), 'preview-mix-tip.webp exists');
  const header = readFileSync(newPreview).subarray(0, 12);
  assert.equal(header.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(header.subarray(8, 12).toString('ascii'), 'WEBP');
});

run('the vendored Three.js no longer spams the multi-instance warning when the plugin reloads', () => {
  const vendor = readFileSync(join(root, 'src/vendor-three.min.js'), 'utf8');
  assert.ok(!vendor.includes('Multiple instances of Three.js being imported.'));
  assert.ok(vendor.includes('typeof window<"u"&&(window.__THREE__||(window.__THREE__="187"))'));
  assert.ok(code.includes('window.__THREE__||(window.__THREE__="187")'));
  assert.ok(!code.includes('Multiple instances of Three.js being imported.'));
});

console.log('all checks passed');
