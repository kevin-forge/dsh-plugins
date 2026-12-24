/* The live pet: overlay, speech, quick nook, and the user's status switcher. */

function chatterGap(frequency) {
  if (frequency === 'chatty') return randomInt(16000, 32000);
  if (frequency === 'medium') return randomInt(30000, 60000);
  return randomInt(60000, 120000);
}

const FREE_DRAG_THRESHOLD = 4;
const ART_MODE_LABEL_KEYS = {
  original: 'row.art.original',
  gallery: 'row.art.gallery',
  card: 'row.art.card',
  handdrawn: 'row.art.handdrawn',
};

function PetOverlay({ store, t, localeApi }) {
  const state = useStoreState(store);
  const locale = useLocaleState(localeApi);
  const settings = state.settings;
  const status = settings.userStatus.value;
  const lang = String(locale.active || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
  const palette = resolvePalette(settings);
  const logo = resolveLogo(settings);
  const artMode = resolveArtMode(settings);

  const [quickOpen, setQuickOpen] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [contextMenu, setContextMenu] = React.useState(null);
  const [bubble, setBubble] = React.useState(null);
  const [action, setAction] = React.useState(null);
  const [override, setOverride] = React.useState(null);
  const [mood, setMood] = React.useState({ kind: 'neutral', until: 0 });
  const [particles, setParticles] = React.useState([]);
  const [peekHidden, setPeekHidden] = React.useState(false);
  const [tailBurst, setTailBurst] = React.useState(false);
  const [blink, setBlink] = React.useState(false);
  const [now, setNow] = React.useState(() => Date.now());
  const [viewport, setViewport] = React.useState(() => ({ width: window.innerWidth, height: window.innerHeight }));

  const latestRef = React.useRef({});
  const handlersRef = React.useRef({});
  const gearRef = React.useRef(null);
  const petBtnRef = React.useRef(null);
  const actorRef = React.useRef(null);
  const rootRef = React.useRef(null);
  const dragRef = React.useRef(null);
  const dragClickBlockRef = React.useRef(null);
  const suppressClickUntilRef = React.useRef(0);
  const petSpeechPacerRef = React.useRef(null);
  const speakPetLineRef = React.useRef(null);
  const panelRef = React.useRef(null);
  const panelWrapRef = React.useRef(null);
  const panelCloseRef = React.useRef(null);
  const modalRef = React.useRef(null);
  const modalCloseRef = React.useRef(null);
  const contextMenuRef = React.useRef(null);
  const petClickRef = React.useRef({ count: 0, last: 0 });
  const lastInteractionRef = React.useRef(Date.now());
  const lastStatusRef = React.useRef(status);
  const speechMemoryRef = React.useRef({});
  const bubbleSeqRef = React.useRef(0);
  const actionSeqRef = React.useRef(0);
  const audioRef = React.useRef(null);
  latestRef.current = {
    settings,
    mood,
    override,
    quickOpen,
    settingsOpen,
    peekHidden,
    bubble,
    lang,
  };

  const moodActive = mood.kind !== 'neutral' && mood.until > now;
  const cuddle = moodActive && (mood.kind === 'sad' || mood.kind === 'tired');
  const visible = settings.visible.enabled && !peekHidden;
  /* The one-second clock only exists while something is waiting to expire.
   * Idle pets therefore do not re-render their whole SVG tree once a second. */
  const hasPendingTimedState = visible && (!!override || moodActive || particles.length > 0);
  const isFree = settings.position.value === 'free';
  const freePoint = settings.position.free;
  const isTop = !isFree && settings.position.value.startsWith('top-');
  const petScale = resolvePetScale(settings);
  const petWidth = PET_STAGE_WIDTH * petScale;
  const petHeight = PET_STAGE_HEIGHT * petScale;
  const freePixels = isFree ? freePositionPixels(freePoint, viewport.width, viewport.height, petWidth, petHeight) : null;
  const roomAbove = freePixels ? freePixels.top - 16 : 0;
  const roomBelow = freePixels ? viewport.height - (freePixels.top + petHeight) - 16 : 0;
  const align = isFree
    ? (() => {
      const panelWidth = Math.min(304, Math.max(0, viewport.width - 32));
      const center = freePixels.left + petWidth / 2;
      return center < panelWidth / 2 + 8 ? 'left' : center > viewport.width - panelWidth / 2 - 8 ? 'right' : 'center';
    })()
    : settings.position.value.endsWith('left') ? 'left' : settings.position.value.endsWith('right') ? 'right' : 'center';
  const popoverBelow = isFree ? roomBelow >= roomAbove : isTop;
  const freePanelRoom = isFree ? Math.max(120, popoverBelow ? roomBelow : roomAbove) : 0;
  const rootStyle = {
    '--jj-pet-scale': String(petScale),
    '--jj-bubble-opacity': String(settings.bubbleTransparency.value / 100),
    width: `${petWidth}px`,
    height: `${petHeight}px`,
    ...(isFree
      ? { ...freePositionStyle(freePoint, FREE_POSITION_EDGE, petWidth, petHeight), '--jj-free-panel-room': `${Math.round(freePanelRoom)}px` }
      : {}),
  };

  let displayedExpression = settings.expression.value;
  if (override && override.until > now) {
    displayedExpression = override.value;
  } else if (moodActive) {
    if (mood.kind === 'happy') displayedExpression = 'smile';
    else displayedExpression = 'gentle';
  }

  /* The original artwork cannot show a sleepy face; see shouldShowZzz. */
  const showZzz = shouldShowZzz(artMode, displayedExpression);

  /* The 3D image components play their own action animations, so the CSS card
   * animations are only attached to the 2.5D and Mix & Match modes. */
  const actionClass = action && artMode !== 'original' && artMode !== 'gallery'
    ? action.kind === 'dance' ? 'jj-act-dance'
      : action.kind === 'run' ? 'jj-act-run'
        : action.kind === 'cute' ? 'jj-act-cute'
          : 'jj-act-bounce'
    : '';

  function sayText(text, kind = 'speech', options = {}) {
    if (!text) return;
    bubbleSeqRef.current += 1;
    setBubble({
      id: bubbleSeqRef.current,
      kind,
      text,
      duration: bubbleDisplayDuration(text),
    });
  }

  function sayLine(key, sub, options) {
    const currentLang = latestRef.current.lang || lang;
    const text = pickSpeechLine(currentLang, key, sub, speechMemoryRef.current);
    sayText(text, 'speech', options);
    return text;
  }

  speakPetLineRef.current = (kind) => {
    const l = latestRef.current;
    if (!l.settings.visible.enabled || l.peekHidden || l.quickOpen || l.settingsOpen) return;
    sayLine(kind);
  };

  if (!petSpeechPacerRef.current) {
    petSpeechPacerRef.current = createClickSpeechPacer((kind) => {
      if (speakPetLineRef.current) speakPetLineRef.current(kind);
    });
  }

  function sayPeriodLine(period) {
    if (latestRef.current.settings.extras.routine.enabled) {
      const routineText = sayLine('routine', period);
      if (routineText) return;
    }
    if (latestRef.current.settings.speech.enabled) sayLine('greeting', period);
  }

  function showThought() {
    const currentLang = latestRef.current.lang || lang;
    const text = pickSpeechLine(currentLang, 'thought', undefined, speechMemoryRef.current);
    sayText(text, 'thought');
    return text;
  }

  function emitParticles(kind, count, placement = 'body') {
    const icons = { bubble: 'bubble', heart: 'heart', star: 'sparkle', fish: 'fish' };
    const icon = icons[kind];
    if (!icon) return;
    const at = Date.now();
    const items = [];
    for (let index = 0; index < count; index += 1) {
      let left;
      let top;
      if (placement === 'top') {
        left = 39 + Math.random() * 22;
        top = 4 + Math.random() * 10;
      } else if (placement === 'side') {
        left = 58 + Math.random() * 26;
        top = 44 + Math.random() * 18;
      } else if (placement === 'low') {
        left = 18 + Math.random() * 64;
        top = 62 + Math.random() * 14;
      } else {
        left = 28 + Math.random() * 44;
        top = 32 + Math.random() * 26;
      }
      const base = kind === 'bubble' ? 11 : kind === 'heart' ? 13 : kind === 'fish' ? 14 : 10;
      items.push({
        id: `p${at}-${index}-${Math.random().toString(36).slice(2, 6)}`,
        kind,
        at,
        style: {
          left: `${left}%`,
          top: `${top}%`,
          '--jj-size': `${Math.round(base + Math.random() * 10)}px`,
          '--jj-dur': `${(1.8 + Math.random() * 1.0).toFixed(2)}s`,
          '--jj-delay': `${(Math.random() * 0.28).toFixed(2)}s`,
          '--jj-dx': `${Math.round(-24 + Math.random() * 48)}px`,
          '--jj-rise': `${Math.round(-52 - Math.random() * 36)}px`,
        },
      });
    }
    setParticles((previous) => [...previous, ...items].slice(-40));
  }

  function emitQuestionMarks() {
    const at = Date.now();
    const suffix = Math.random().toString(36).slice(2, 6);
    const items = [
      {
        id: `q${at}-left-${suffix}`,
        kind: 'question',
        at,
        style: {
          left: '11%',
          top: '34%',
          '--jj-size': '26px',
          '--jj-dur': '1.7s',
          '--jj-delay': '0s',
          '--jj-dx': '-6px',
          '--jj-rise': '-70px',
        },
      },
      {
        id: `q${at}-right-${suffix}`,
        kind: 'question',
        at,
        style: {
          left: '89%',
          top: '30%',
          '--jj-size': '26px',
          '--jj-dur': '1.8s',
          '--jj-delay': '0.06s',
          '--jj-dx': '6px',
          '--jj-rise': '-76px',
        },
      },
    ];
    setParticles((previous) => [...previous, ...items].slice(-40));
  }

  function ensureAudio() {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      if (!audioRef.current) audioRef.current = new Ctor();
      if (audioRef.current.state === 'suspended') {
        audioRef.current.resume().catch(() => {});
      }
      return audioRef.current;
    } catch (error) {
      return null;
    }
  }

  function closeAudio() {
    const ctx = audioRef.current;
    audioRef.current = null;
    if (!ctx) return;
    try {
      const closing = ctx.close();
      if (closing && typeof closing.catch === 'function') closing.catch(() => {});
    } catch (error) {
      /* Context may already be closed or unavailable. */
    }
  }

  function playTone(ctx, frequency, offset, duration, type, gain, slideTo) {
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      const start = ctx.currentTime + offset;
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(frequency, start);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + 0.02);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.03);
    } catch (error) {
      /* Audio is decorative; a blocked context must never break the pet. */
    }
  }

  function playSound(kind) {
    const current = latestRef.current;
    if (!current.settings.visible.enabled || current.peekHidden || !current.settings.extras.sound.enabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    if (kind === 'boop') {
      playTone(ctx, 620, 0, 0.11, 'triangle', 0.024, 700);
    } else if (kind === 'bubble') {
      playTone(ctx, 760, 0, 0.1, 'sine', 0.019, 980);
      playTone(ctx, 1020, 0.07, 0.12, 'sine', 0.016, 1240);
    } else if (kind === 'heart') {
      playTone(ctx, 680, 0, 0.12, 'sine', 0.02);
      playTone(ctx, 900, 0.1, 0.14, 'sine', 0.019);
    } else if (kind === 'fish') {
      playTone(ctx, 420, 0, 0.1, 'triangle', 0.024, 560);
      playTone(ctx, 560, 0.08, 0.13, 'triangle', 0.02, 690);
    } else if (kind === 'ambient') {
      playTone(ctx, 1174, 0, 0.16, 'sine', 0.009);
    } else if (kind === 'chime') {
      playTone(ctx, 784, 0, 0.18, 'sine', 0.022);
      playTone(ctx, 988, 0.12, 0.2, 'sine', 0.02);
      playTone(ctx, 1175, 0.24, 0.26, 'sine', 0.018);
    } else {
      playTone(ctx, 720, 0, 0.1, 'sine', 0.02);
    }
  }

  function setExpression(value, duration = 2000) {
    setOverride({ value, until: Date.now() + duration });
  }

  function burstTail() {
    if (!latestRef.current.settings.tailWag.enabled) return;
    setTailBurst(true);
  }

  function emitBubbles() {
    emitParticles('bubble', 6, 'body');
    emitParticles('bubble', 3, 'top');
    playSound('bubble');
  }

  function emitHearts(count = 3) {
    emitParticles('heart', count, 'body');
    playSound('heart');
  }

  function startAction(kind, options = {}) {
    const l = latestRef.current;
    const durations = { dance: 1950, run: 1650, cute: 1700, bounce: 950 };
    const duration = durations[kind] || 1000;
    actionSeqRef.current += 1;
    setAction({ id: actionSeqRef.current, kind, duration });
    const fallbackExpr = kind === 'dance' || kind === 'run' ? 'excited' : kind === 'cute' ? 'love' : 'smile';
    setExpression(options.expression || fallbackExpr, duration + 280);
    if (kind === 'dance') {
      emitParticles('star', 4, 'body');
    } else if (kind === 'run') {
      emitParticles('star', 3, 'low');
    } else if (kind === 'cute') {
      if (l.settings.hearts.enabled) emitParticles('heart', 4, 'body');
      else emitParticles('star', 3, 'body');
    } else if (kind === 'bounce') {
      if (l.settings.hearts.enabled) emitParticles('heart', 2, 'body');
    }
    if (options.say !== false) {
      sayLine(kind === 'bounce' ? 'happy' : kind);
    }
    if (kind === 'dance' || kind === 'cute') playSound('chime');
    else if (kind === 'run') playSound('boop');
  }

  function handlePetClick() {
    if (Date.now() < suppressClickUntilRef.current) {
      suppressClickUntilRef.current = 0;
      return;
    }
    lastInteractionRef.current = Date.now();
    if (!settings.petting.enabled) {
      setQuickOpen(true);
      return;
    }
    const click = petClickRef.current;
    const current = Date.now();
    if (current - click.last < 1800) click.count += 1;
    else click.count = 1;
    click.last = current;
    if (click.count >= 5) {
      click.count = 0;
      setExpression('pout', 2200);
      if (petSpeechPacerRef.current) petSpeechPacerRef.current.push('petSpam');
      startAction('bounce', { say: false, expression: 'pout' });
      playSound('boop');
      return;
    }
    let reaction;
    const gentleReactions = ['shy', 'love', 'smile', 'gentle'];
    reaction = pickRandom(gentleReactions) || 'shy';
    setExpression(reaction, 1800 + Math.random() * 500);
    if (settings.hearts.enabled) emitParticles('heart', 2 + Math.floor(Math.random() * 2), 'body');
    if (settings.bubbles.enabled && Math.random() < 0.55) emitBubbles();
    if (Math.random() < 0.75) burstTail();
    playSound('boop');
    if (petSpeechPacerRef.current) {
      petSpeechPacerRef.current.push(moodActive && mood.kind === 'sad' ? 'cuddle' : 'pet');
    }
  }

  function handlePetPointerDown(event) {
    if (latestRef.current.settings.position.value !== 'free') return;
    if (event.button !== 0 || event.isPrimary === false || dragRef.current) return;
    const root = rootRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    const drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originLeft: rect.left,
      originTop: rect.top,
      width: rect.width,
      height: rect.height,
      originalLeft: root.style.left,
      originalTop: root.style.top,
      moved: false,
      point: { x: latestRef.current.settings.position.free.x, y: latestRef.current.settings.position.free.y },
    };
    dragRef.current = drag;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch (error) {
      /* Old engines without pointer capture still get click support. */
    }
    drag.listeners = {
      move: (moveEvent) => handlePetPointerMove(moveEvent),
      up: (upEvent) => finishPetDrag(upEvent, false),
      cancel: (cancelEvent) => finishPetDrag(cancelEvent, true),
    };
    window.addEventListener('pointermove', drag.listeners.move, true);
    window.addEventListener('pointerup', drag.listeners.up, true);
    window.addEventListener('pointercancel', drag.listeners.cancel, true);
  }

  function detachPetDrag(drag) {
    if (!drag || !drag.listeners) return;
    window.removeEventListener('pointermove', drag.listeners.move, true);
    window.removeEventListener('pointerup', drag.listeners.up, true);
    window.removeEventListener('pointercancel', drag.listeners.cancel, true);
    drag.listeners = null;
  }

  function clearDragClickBlock() {
    const block = dragClickBlockRef.current;
    if (!block) return;
    dragClickBlockRef.current = null;
    window.removeEventListener('click', block.listener, true);
    window.clearTimeout(block.timer);
    suppressClickUntilRef.current = 0;
  }

  function handlePetPointerMove(event) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    /* Reacquire capture if the host remounted the button mid-drag. The window
     * listeners stay alive independently, so the drag is never interrupted. */
    const button = petBtnRef.current;
    if (button && typeof button.setPointerCapture === 'function') {
      try {
        if (typeof button.hasPointerCapture !== 'function' || !button.hasPointerCapture(event.pointerId)) {
          button.setPointerCapture(event.pointerId);
        }
      } catch (error) {
        /* Window-level listeners still deliver the rest of the gesture. */
      }
    }
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved) {
      if (dx * dx + dy * dy < FREE_DRAG_THRESHOLD * FREE_DRAG_THRESHOLD) return;
      drag.moved = true;
      const root = rootRef.current;
      if (root) root.setAttribute('data-dragging', 'true');
    }
    if (event.cancelable) event.preventDefault();
    const viewportWidth = Math.max(1, window.innerWidth);
    const viewportHeight = Math.max(1, window.innerHeight);
    const point = freePointFromPixels(
      drag.originLeft + dx,
      drag.originTop + dy,
      viewportWidth,
      viewportHeight,
      drag.width,
      drag.height,
    );
    const pixels = freePositionPixels(point, viewportWidth, viewportHeight, drag.width, drag.height);
    drag.point = point;
    const root = rootRef.current;
    if (root) {
      root.style.left = `${pixels.left}px`;
      root.style.top = `${pixels.top}px`;
    }
  }

  function finishPetDrag(event, cancelled) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    detachPetDrag(drag);
    const root = rootRef.current;
    if (root) {
      root.removeAttribute('data-dragging');
      if (drag.moved) {
        const finalStyle = cancelled
          ? { left: drag.originalLeft, top: drag.originalTop }
          : freePositionStyle(drag.point, FREE_POSITION_EDGE, drag.width, drag.height);
        root.style.left = finalStyle.left;
        root.style.top = finalStyle.top;
      }
    }
    if (drag.moved) {
      clearDragClickBlock();
      const until = Date.now() + 140;
      suppressClickUntilRef.current = until;
      const blockClick = (clickEvent) => {
        clickEvent.preventDefault();
        clickEvent.stopPropagation();
        clearDragClickBlock();
      };
      const timer = window.setTimeout(() => {
        if (dragClickBlockRef.current && dragClickBlockRef.current.listener === blockClick) clearDragClickBlock();
      }, 180);
      dragClickBlockRef.current = { listener: blockClick, timer };
      window.addEventListener('click', blockClick, true);
    }
    try {
      const button = petBtnRef.current;
      if (button && typeof button.releasePointerCapture === 'function') button.releasePointerCapture(event.pointerId);
    } catch (error) {
      /* Pointer capture may already be released by pointercancel. */
    }
    if (drag.moved && !cancelled) store.setFreePosition(drag.point.x, drag.point.y);
  }

  function handleBubbleClick() {
    lastInteractionRef.current = Date.now();
    emitBubbles();
    setExpression('smile', 1600);
    sayLine('bubble');
  }

  function handleThoughtClick() {
    lastInteractionRef.current = Date.now();
    showThought();
    emitQuestionMarks();
    setExpression('thinking', 2600);
  }

  function handleHeartClick() {
    lastInteractionRef.current = Date.now();
    emitHearts(4);
    setExpression('love', 1900);
    sayLine('heart');
  }

  function handleActionClick(kind) {
    lastInteractionRef.current = Date.now();
    startAction(kind);
  }

  function handleFeedClick() {
    lastInteractionRef.current = Date.now();
    emitParticles('fish', 4, 'side');
    if (settings.hearts.enabled) emitHearts(2);
    startAction('bounce', { say: false, expression: 'love' });
    sayLine('feed');
    playSound('fish');
  }

  function applyMood(kind) {
    lastInteractionRef.current = Date.now();
    const until = Date.now() + (kind === 'happy' ? 30000 : 180000);
    setMood({ kind, until });
    if (kind === 'happy') {
      setExpression('excited', 3800);
      if (settings.actions.enabled) startAction(pickRandom(['dance', 'cute']) || 'dance', { say: false, expression: 'excited' });
      else startAction('bounce', { say: false, expression: 'excited' });
      if (settings.hearts.enabled) emitParticles('heart', 4, 'body');
      sayLine('happy');
      playSound('chime');
    } else if (kind === 'sad') {
      setExpression('sad', 6500);
      if (settings.hearts.enabled) emitParticles('heart', 2, 'body');
      sayLine('sad');
      playSound('heart');
    } else {
      setExpression('sleepy', 7200);
      sayLine('tired');
    }
  }

  function handleStatusSelect(id) {
    if (!USER_STATUS_IDS.includes(id)) return;
    lastInteractionRef.current = Date.now();
    if (store.getState().settings.userStatus.value === id) return;
    store.setUserStatus(id);
  }

  function handlePetContextMenu(event) {
    event.preventDefault();
    event.stopPropagation();
    lastInteractionRef.current = Date.now();
    setQuickOpen(false);
    const menuWidth = 116;
    const menuHeight = 166;
    const edge = 8;
    const gap = 8;
    const petRect = rootRef.current ? rootRef.current.getBoundingClientRect() : null;
    let x = Math.min(Math.max(edge, event.clientX), Math.max(edge, window.innerWidth - menuWidth - edge));
    const y = Math.min(Math.max(edge, event.clientY), Math.max(edge, window.innerHeight - menuHeight - edge));
    if (petRect) {
      /* Keep the compact menu beside the pet so it never hides her face. */
      const besideLeft = petRect.left - menuWidth - gap;
      const besideRight = petRect.right + gap;
      if (besideLeft >= edge) x = besideLeft;
      else if (besideRight + menuWidth <= window.innerWidth - edge) x = besideRight;
      else if (petRect.left - menuWidth >= edge) x = petRect.left - menuWidth;
    }
    setContextMenu({ x, y });
  }

  function autoAction() {
    const l = latestRef.current;
    if (!l.settings.actions.enabled) return;
    startAction(l.settings.actions.current.value, { auto: true });
  }

  function autoNudge() {
    const l = latestRef.current;
    sayLine('petNudge');
    if (l.settings.hearts.enabled) emitParticles('heart', 2, 'body');
    if (l.settings.tailWag.enabled) burstTail();
    setExpression('shy', 1700);
  }

  function hidePeek() {
    setQuickOpen(false);
    setBubble(null);
    setPeekHidden(true);
  }

  function unhidePeek() {
    setPeekHidden(false);
  }

  function openSettings() {
    lastInteractionRef.current = Date.now();
    setQuickOpen(false);
    setContextMenu(null);
    setSettingsOpen(true);
  }

  function closeSettings() {
    lastInteractionRef.current = Date.now();
    setSettingsOpen(false);
  }

  function handleGearClick() {
    lastInteractionRef.current = Date.now();
    setSettingsOpen(false);
    setContextMenu(null);
    setQuickOpen((value) => !value);
  }

  handlersRef.current = {
    sayLine,
    sayPeriodLine,
    showThought,
    emitParticles,
    emitBubbles,
    playSound,
    autoAction,
    autoNudge,
    hidePeek,
    unhidePeek,
    setTailBurst,
    startAction,
  };

  React.useEffect(() => {
    if (lastStatusRef.current === status) return;
    lastStatusRef.current = status;
    lastInteractionRef.current = Date.now();
    sayLine('userStatus', status);
  }, [status]);

  /* Clear the overrides and bubbles that expire on their own. */
  React.useEffect(() => {
    if (!bubble) return undefined;
    const timer = window.setTimeout(() => {
      setBubble((current) => (current && current.id === bubble.id ? null : current));
    }, bubble.duration);
    return () => window.clearTimeout(timer);
  }, [bubble]);

  React.useEffect(() => {
    if (!action) return undefined;
    const timer = window.setTimeout(() => {
      setAction((current) => (current && current.id === action.id ? null : current));
    }, action.duration + 80);
    return () => window.clearTimeout(timer);
  }, [action]);

  /* Replay the CSS action without remounting the actor: remounting would tear
   * down and rebuild the Three.js WebGL context on every little action. */
  React.useEffect(() => {
    if (artMode === 'original' || artMode === 'gallery') return;
    const node = actorRef.current;
    if (!node) return;
    node.style.animation = 'none';
    void node.offsetWidth;
    node.style.animation = '';
  }, [action && action.id]);

  React.useEffect(() => {
    if (!tailBurst) return undefined;
    const timer = window.setTimeout(() => setTailBurst(false), 900);
    return () => window.clearTimeout(timer);
  }, [tailBurst]);

  /* All four art modes share this blink rhythm. The Simulated 3D gallery only
   * applies it on its resting front pose and drops the lids once a turn starts. */
  React.useEffect(() => {
    if (!visible) {
      setBlink(false);
      return undefined;
    }
    /* A mode switch can land mid-blink; always start the new timer open-eyed. */
    setBlink(false);
    let cancelled = false;
    let timer = null;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (cancelled) return;
        setBlink(true);
        timer = window.setTimeout(() => {
          if (cancelled) return;
          setBlink(false);
          schedule();
        }, 140);
      }, 2800 + Math.random() * 3400);
    };
    schedule();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [artMode, visible]);

  /* Picking a base expression (or the five-minute random roll) clears any
   * running reaction / mood so the selected base face shows at once. */
  const expressionValueRef = React.useRef(settings.expression.value);
  React.useEffect(() => {
    if (expressionValueRef.current === settings.expression.value) return;
    expressionValueRef.current = settings.expression.value;
    setOverride(null);
    setMood({ kind: 'neutral', until: 0 });
  }, [settings.expression.value]);

  /* Outfit Mode's random base expression rolls a new face every five minutes.
   * Choosing an expression or leaving Outfit Mode cancels it (see core.js). */
  React.useEffect(() => {
    if (artMode !== 'handdrawn' || settings.expression.mode !== 'random') return undefined;
    const timer = window.setInterval(() => {
      store.roll('expression');
    }, EXPRESSION_RANDOM_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [artMode, settings.expression.mode, store]);

  React.useEffect(() => {
    if (!hasPendingTimedState) return undefined;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (latestRef.current.override && latestRef.current.override.until <= current) setOverride(null);
      if (latestRef.current.mood.kind !== 'neutral' && latestRef.current.mood.until <= current) {
        setMood({ kind: 'neutral', until: 0 });
      }
      setParticles((previous) => {
        if (previous.length === 0) return previous;
        const next = previous.filter((particle) => current - particle.at < 4200);
        return next.length === previous.length ? previous : next;
      });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [hasPendingTimedState]);

  React.useEffect(() => {
    const resume = () => {
      const l = latestRef.current;
      if (l.settings.visible.enabled && !l.peekHidden && l.settings.extras.sound.enabled) ensureAudio();
    };
    window.addEventListener('pointerdown', resume, { passive: true });
    return () => window.removeEventListener('pointerdown', resume);
  }, []);

  React.useEffect(() => {
    if (!settings.visible.enabled && quickOpen) setQuickOpen(false);
  }, [settings.visible.enabled, quickOpen]);

  /* Group rotation: each feature group automatically shows one enabled option
   * at a time. One enabled option runs alone; several enabled options take
   * turns randomly. All random switches and per-option auto-rollers are gone. */
  React.useEffect(() => {
    if (!visible) return undefined;
    const start = Date.now();
    const due = {
      basic: start + 8000,
      fx: start + 7000,
      extras: start + 15000,
      poutGiven: false,
    };
    const last = { basic: null, fx: null, extras: null };
    const retry = (key, now) => {
      due[key] = now + randomInt(4000, 7000);
    };
    const choose = (options, previous) => {
      if (!options.length) return null;
      if (options.length === 1) return options[0];
      const pool = previous ? options.filter((id) => id !== previous) : options;
      return pickRandom(pool.length > 0 ? pool : options);
    };
    const delayFor = (feature, s) => {
      switch (feature) {
        case 'speech': return chatterGap(s.speech.frequency.value);
        case 'petting': return randomInt(60000, 130000);
        case 'tailWag': return randomInt(16000, 36000);
        case 'mood': return randomInt(120000, 240000);
        case 'bubbles': return randomInt(10000, 18000);
        case 'thoughts': return randomInt(28000, 60000);
        case 'hearts': return randomInt(24000, 55000);
        case 'actions': return randomInt(28000, 62000);
        case 'routine': return randomInt(240000, 540000);
        case 'sound': return randomInt(50000, 110000);
        case 'feeding': return randomInt(90000, 170000);
        default: return randomInt(240000, 480000);
      }
    };

    const tick = () => {
      const now = Date.now();
      const l = latestRef.current;
      const h = handlersRef.current;
      const s = l.settings;
      const artModeNow = resolveArtMode(s);
      if (!s.visible.enabled) return;
      if (now - lastInteractionRef.current < 2500) due.poutGiven = false;

      const uiOpen = l.quickOpen || l.settingsOpen;
      const calm = l.mood && l.mood.until > now && (l.mood.kind === 'sad' || l.mood.kind === 'tired');
      const base = !uiOpen && !calm;

      if (now >= due.basic) {
        const options = [];
        if (s.speech.enabled) options.push('speech');
        if (s.petting.enabled) options.push('petting');
        if (artModeNow === 'handdrawn' && s.tailWag.enabled) options.push('tailWag');
        if (s.mood.enabled) options.push('mood');
        if (base && options.length > 0) {
          const pick = choose(options, last.basic);
          last.basic = pick;
          if (pick === 'speech') {
            const silence = now - lastInteractionRef.current;
            if (silence > 7 * 60 * 1000 && !due.poutGiven) {
              h.sayLine('pout');
              due.poutGiven = true;
            } else {
              h.sayLine(pickRandom(['idle', 'anyTimeCare']) || 'idle');
            }
          } else if (pick === 'petting') {
            h.autoNudge();
          } else if (pick === 'tailWag') {
            h.setTailBurst(true);
          } else if (pick === 'mood') {
            h.sayLine('moodAsk');
          }
          due.basic = now + delayFor(pick, s);
        } else {
          retry('basic', now);
        }
      }

      if (now >= due.fx) {
        const options = [];
        if (s.bubbles.enabled) options.push('bubbles');
        if (s.thoughts.enabled) options.push('thoughts');
        if (s.hearts.enabled) options.push('hearts');
        if (s.actions.enabled) options.push('actions');
        if (base && options.length > 0) {
          const pick = choose(options, last.fx);
          last.fx = pick;
          if (pick === 'bubbles') {
            h.emitBubbles();
          } else if (pick === 'thoughts') {
            h.showThought();
            setExpression('thinking', 2500);
          } else if (pick === 'hearts') {
            h.emitParticles('heart', 3, 'body');
          } else if (pick === 'actions') {
            h.autoAction();
          }
          due.fx = now + delayFor(pick, s);
        } else {
          retry('fx', now);
        }
      }

      if (now >= due.extras) {
        const options = [];
        if (s.extras.routine.enabled) options.push('routine');
        if (s.extras.sound.enabled) options.push('sound');
        if (s.extras.feeding.enabled) options.push('feeding');
        if (base && options.length > 0) {
          const pick = choose(options, last.extras);
          last.extras = pick;
          if (pick === 'routine') {
            h.sayLine('routine', timePeriod(new Date(now)));
          } else if (pick === 'sound') {
            h.playSound('ambient');
          } else if (pick === 'feeding') {
            h.sayLine('feedAsk');
          }
          due.extras = now + delayFor(pick, s);
        } else {
          retry('extras', now);
        }
      }

    };

    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [store, visible]);

  /* Quick panel: focus, Escape, click-outside. */
  React.useEffect(() => {
    if (!quickOpen) return undefined;
    const frame = window.requestAnimationFrame(() => {
      if (panelCloseRef.current) panelCloseRef.current.focus();
    });
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setQuickOpen(false);
        if (gearRef.current) gearRef.current.focus();
        return;
      }
      if (event.key === 'Tab') {
        const panel = panelWrapRef.current;
        if (!panel) return;
        const items = Array.from(panel.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )).filter((element) => element.offsetParent !== null);
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    const onPointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (panelWrapRef.current && panelWrapRef.current.contains(target)) return;
      if (gearRef.current && gearRef.current.contains(target)) return;
      if (petBtnRef.current && petBtnRef.current.contains(target)) return;
      setQuickOpen(false);
    };
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [quickOpen]);

  /* Full-settings modal: focus trap, Escape, backdrop close. */
  React.useEffect(() => {
    if (!settingsOpen) return undefined;
    const modal = modalRef.current;
    if (!modal) return undefined;
    const frame = window.requestAnimationFrame(() => {
      if (modalCloseRef.current) modalCloseRef.current.focus();
      else modal.focus();
    });
    const focusables = () => Array.from(modal.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter((element) => element.offsetParent !== null);
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setSettingsOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const list = focusables();
      if (list.length === 0) {
        event.preventDefault();
        modal.focus();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown, true);
      if (gearRef.current) gearRef.current.focus();
    };
  }, [settingsOpen]);

  React.useEffect(() => {
    const syncViewport = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      setViewport((previous) => (previous.width === width && previous.height === height ? previous : { width, height }));
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    let observer = null;
    if (typeof ResizeObserver !== 'undefined' && document.documentElement) {
      observer = new ResizeObserver(syncViewport);
      observer.observe(document.documentElement);
    }
    return () => {
      window.removeEventListener('resize', syncViewport);
      if (observer) observer.disconnect();
    };
  }, []);

  React.useEffect(() => {
    if (visible) return;
    if (petSpeechPacerRef.current) petSpeechPacerRef.current.cancel();
  }, [visible]);

  React.useEffect(() => {
    if (settings.extras.sound.enabled && visible) return;
    closeAudio();
  }, [settings.extras.sound.enabled, visible]);

  /* Time-of-day care: local half-open windows, checked on mount and every
   * five minutes. It stays silent while hidden or while the quick panel /
   * settings modal is open. */
  React.useEffect(() => {
    if (!visible) return undefined;
    let cancelled = false;
    const checkTimeCare = () => {
      if (cancelled) return;
      const l = latestRef.current;
      if (!l.settings.visible.enabled || l.peekHidden || l.quickOpen || l.settingsOpen) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const period = timeCarePeriod(new Date());
      if (period) sayLine('timeCare', period);
    };
    checkTimeCare();
    const id = window.setInterval(checkTimeCare, TIME_CARE_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [visible]);

  React.useEffect(() => {
    if (!contextMenu) return undefined;
    const close = (event) => {
      const target = event && event.target;
      if (contextMenuRef.current && target && typeof target.nodeType === 'number' && contextMenuRef.current.contains(target)) return;
      setContextMenu(null);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setContextMenu(null);
      }
    };
    document.addEventListener('pointerdown', close, true);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', close);
    window.addEventListener('blur', close);
    return () => {
      document.removeEventListener('pointerdown', close, true);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('blur', close);
    };
  }, [contextMenu]);

  React.useEffect(() => {
    if (contextMenu && (!visible || quickOpen || settingsOpen)) setContextMenu(null);
  }, [visible, quickOpen, settingsOpen, contextMenu]);

  React.useEffect(() => {
    return () => {
      if (petSpeechPacerRef.current) petSpeechPacerRef.current.cancel();
      clearDragClickBlock();
      detachPetDrag(dragRef.current);
      dragRef.current = null;
      closeAudio();
    };
  }, []);

  const quickActions = [];
  if (settings.bubbles.enabled) {
    quickActions.push({ key: 'bubble', icon: 'bubble', label: t('dock.bubble'), run: handleBubbleClick });
  }
  if (settings.thoughts.enabled) {
    quickActions.push({ key: 'thought', icon: 'thought', label: t('dock.think'), run: handleThoughtClick });
  }
  if (settings.hearts.enabled) {
    quickActions.push({ key: 'heart', icon: 'heart', label: t('dock.heart'), run: handleHeartClick });
  }
  if (settings.extras.feeding.enabled) {
    quickActions.push({ key: 'feed', icon: 'fish', label: t('dock.feed'), run: handleFeedClick });
  }
  if (settings.actions.enabled) {
    quickActions.push(
      { key: 'dance', icon: 'sparkle', label: t('action.dance'), run: () => handleActionClick('dance') },
      { key: 'run', icon: 'wind', label: t('action.run'), run: () => handleActionClick('run') },
      { key: 'cute', icon: 'flower', label: t('action.cute'), run: () => handleActionClick('cute') },
    );
  }

  const quickPanel = quickOpen && h('div', {
    className: `jj-panel-wrap jj-panel-wrap--${align}${popoverBelow ? ' jj-panel-wrap--below' : ''}`,
    ref: panelWrapRef,
  },
  h('div', {
    className: 'jj-panel',
    id: 'jj-nook-panel',
    role: 'dialog',
    'aria-label': t('dock.title'),
    ref: panelRef,
  },
  h('div', { className: 'jj-panel-head' },
    h('div', { className: 'jj-panel-title' },
      h('span', { className: 'jj-title-mark', 'aria-hidden': true }, h(WhaleNavIcon, { size: 17 })),
      t('dock.title')),
    h('button', {
      type: 'button',
      className: 'jj-icon-btn',
      ref: panelCloseRef,
      'aria-label': t('dock.close'),
      title: t('dock.close'),
      onClick: () => {
        setQuickOpen(false);
        if (gearRef.current) gearRef.current.focus();
      },
    }, h(Icon, { name: 'close', size: 15 }))),
  h('div', { className: 'jj-panel-say', 'aria-live': 'polite' }, bubble ? bubble.text : t('dock.defaultSay')),
  h('div', { className: 'jj-panel-section' },
    h('div', { className: 'jj-panel-label' }, t('row.art.title')),
    h('div', { className: 'jj-mode-row', role: 'radiogroup', 'aria-label': t('aria.art') },
      ART_MODE_IDS.map((id) => h('button', {
        key: id,
        type: 'button',
        role: 'radio',
        className: `jj-mode-chip${artMode === id ? ' is-active' : ''}`,
        'aria-checked': artMode === id ? 'true' : 'false',
        onClick: () => store.setValue('art', id),
      }, t(ART_MODE_LABEL_KEYS[id]))))),
  settings.mood.enabled
    ? h('div', { className: 'jj-panel-section' },
      h('div', { className: 'jj-panel-label' }, t('dock.mood')),
      h('div', { className: 'jj-mood-row', role: 'group', 'aria-label': t('aria.mood') },
        [['happy', 'dock.moodHappy'], ['sad', 'dock.moodSad'], ['tired', 'dock.moodTired']].map(([kind, key]) => h('button', {
          key: kind,
          type: 'button',
          className: `jj-mood-btn${moodActive && mood.kind === kind ? ' is-active' : ''}`,
          'aria-pressed': moodActive && mood.kind === kind ? 'true' : 'false',
          onClick: () => applyMood(kind),
        }, t(key)))))
    : null,
  quickActions.length > 0
    ? h('div', { className: 'jj-panel-section' },
      h('div', { className: 'jj-panel-label' }, t('dock.actions')),
      h('div', { className: 'jj-action-grid', role: 'group', 'aria-label': t('aria.actions') },
        quickActions.map((item) => h('button', {
          key: item.key,
          type: 'button',
          className: 'jj-action-btn',
          onClick: item.run,
        },
        h('span', { className: 'jj-action-icon', 'aria-hidden': true }, h(Icon, { name: item.icon, size: 18 })),
        h('span', null, item.label)))))
    : null,
  h('div', { className: 'jj-panel-footer' },
    h('button', {
      type: 'button',
      className: 'jj-settings-link',
      'aria-haspopup': 'dialog',
      title: t('aria.settings'),
      onClick: openSettings,
    },
    h(Icon, { name: 'gear', size: 14 }),
    h('span', { className: 'jj-settings-link-label' }, t('dock.settings')),
    h(Icon, { name: 'arrow', size: 13 })),
    h('div', { className: 'jj-panel-note-inline' }, t('dock.settingsNote')))));

  const particleLayer = particles.length > 0
    ? h('div', { key: 'fx', className: 'jj-fx', 'aria-hidden': true },
      particles.map((particle) => h('span', {
        key: particle.id,
        className: `jj-particle jj-particle--${particle.kind}`,
        style: particle.style,
      }, h(Icon, { name: particle.kind === 'bubble' ? 'bubble' : particle.kind === 'heart' ? 'heart' : particle.kind === 'fish' ? 'fish' : particle.kind === 'question' ? 'question' : 'sparkle', size: 24 }))))
    : null;

  const speech = bubble && !quickOpen && !settingsOpen
    ? h('div', {
      className: `jj-speech jj-speech--${align}${popoverBelow ? ' jj-speech--below' : ''}`,
      role: 'status',
      'aria-live': 'polite',
    },
    h('div', { className: `jj-bubble${bubble.kind === 'thought' ? ' jj-bubble--thought' : ''}` },
      bubble.kind === 'thought'
        ? h('span', { className: 'jj-thought-dots', 'aria-hidden': true }, h('i'), h('i'), h('i'))
        : null,
      h('span', { className: 'jj-bubble-text' }, bubble.text),
      h('span', { className: 'jj-bubble-tail', 'aria-hidden': true })))
    : null;

  const petGraphic = visible ? h('div', {
    className: 'jj-root',
    ref: rootRef,
    style: rootStyle,
    'data-pos': settings.position.value,
    'data-entry': settings.keepEntry.enabled ? 'always' : 'hover',
    'data-cuddle': cuddle ? 'true' : 'false',
    'data-busy': action ? 'true' : 'false',
    'data-tail': settings.tailWag.enabled ? 'on' : 'off',
    'data-tail-burst': tailBurst ? 'true' : 'false',
    'data-art': artMode,
    'data-expression': displayedExpression,
  },
  h('div', { className: 'jj-stage' },
    h('div', { key: 'aura', className: 'jj-aura', 'aria-hidden': true }),
    h('button', {
      key: 'pet-button',
      type: 'button',
      className: 'jj-pet-btn',
      ref: petBtnRef,
      'aria-label': settings.petting.enabled ? t('aria.pet') : t('aria.openPanel'),
      'aria-haspopup': settings.petting.enabled ? undefined : 'dialog',
      'aria-expanded': settings.petting.enabled ? undefined : (quickOpen ? 'true' : 'false'),
      onClick: handlePetClick,
      onPointerDown: handlePetPointerDown,
      onContextMenu: handlePetContextMenu,
    },
      h('div', { className: `jj-actor${actionClass ? ` ${actionClass}` : ''}`, ref: actorRef },
        h('div', { className: 'jj-character' },
          h(PetPortrait, {
            artMode,
            expression: displayedExpression,
            blink,
            palette,
            logo,
            actionKind: action ? action.kind : null,
            actionId: action ? action.id : 0,
            actionDuration: action ? action.duration : 0,
          }))),
      showZzz ? h('div', { key: 'zzz', className: 'jj-zzz', 'aria-hidden': true }, h('span', null, 'z'), h('span', null, 'z'), h('span', null, 'z')) : null,
      particleLayer)),
    h('button', {
      type: 'button',
      className: 'jj-gear',
      ref: gearRef,
      'aria-label': quickOpen ? t('aria.closePanel') : t('aria.gear'),
      'aria-expanded': quickOpen ? 'true' : 'false',
      'aria-haspopup': 'dialog',
      'aria-controls': quickOpen ? 'jj-nook-panel' : undefined,
      title: quickOpen ? t('aria.closePanel') : t('aria.gear'),
      onClick: handleGearClick,
    }, h(Icon, { name: 'gear', size: 12 })),
    speech,
    quickPanel,
    settings.keepStatus.enabled ? h('div', {
      key: 'status-tag',
      className: 'jj-status-tag',
      role: 'status',
      'aria-label': t(`userStatus.${status}`),
    }, t(`userStatus.${status}`)) : null) : null;

  const statusMenu = contextMenu ? h('div', {
    className: 'jj-context-menu',
    role: 'menu',
    ref: contextMenuRef,
    style: { left: `${contextMenu.x}px`, top: `${contextMenu.y}px` },
    'aria-label': t('aria.status'),
    onContextMenu: (event) => event.preventDefault(),
  }, USER_STATUS_IDS.map((id) => h('button', {
    key: id,
    type: 'button',
    role: 'menuitemradio',
    'aria-checked': status === id ? 'true' : 'false',
    className: `jj-context-item${status === id ? ' is-active' : ''}`,
    onClick: () => {
      handleStatusSelect(id);
      setContextMenu(null);
    },
  },
  h('span', { className: 'jj-context-check', 'aria-hidden': true }, status === id ? '✓' : ''),
  h('span', null, t(`userStatus.${id}`))))) : null;

  const modal = settingsOpen ? h('div', {
    className: 'jj-modal-backdrop',
    onMouseDown: (event) => {
      if (event.target === event.currentTarget) closeSettings();
    },
  },
  h('div', {
    className: 'jj-modal-card',
    ref: modalRef,
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'jj-settings-modal-title',
    tabIndex: -1,
  },
  h('div', { className: 'jj-modal-head' },
    h('div', { className: 'jj-modal-title', id: 'jj-settings-modal-title' }, t('settings.modalTitle')),
    h('button', {
      type: 'button',
      className: 'jj-icon-btn',
      ref: modalCloseRef,
      'aria-label': t('settings.close'),
      title: t('settings.close'),
      onClick: closeSettings,
    }, h(Icon, { name: 'close', size: 16 }))),
  h('div', { className: 'jj-modal-body' },
    h(SettingsContent, { store, t, localeApi })))) : null;

  return h(React.Fragment, null,
    h('style', { key: 'jj-css' }, JJ_CSS),
    petGraphic,
    statusMenu,
    modal);
}
