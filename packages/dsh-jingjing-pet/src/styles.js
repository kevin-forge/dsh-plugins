/* All plugin styles live in one scoped sheet, rendered beside the pet and the settings page. */

const JJ_CSS = String.raw`
.jj-root,
.jj-settings,
.jj-modal-backdrop,
.jj-context-menu {
  --jj-brand: var(--dsw-alias-brand-primary, #3d6df2);
  --jj-brand-tint: rgba(61, 109, 242, 0.12);
  --jj-surface: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1, #ffffff));
  --jj-card: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1, #ffffff));
  --jj-card-stroke: var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l1, rgba(20, 36, 76, 0.1)));
  --jj-border: var(--dsw-alias-border-l2, rgba(20, 36, 76, 0.16));
  --jj-border-soft: var(--dsw-alias-border-l1, rgba(20, 36, 76, 0.08));
  --jj-text: var(--dsw-alias-label-primary, #1e2638);
  --jj-text-soft: var(--dsw-alias-label-secondary, #697386);
  --jj-hover: var(--dsw-alias-interactive-bg-hover, rgba(20, 36, 76, 0.06));
  --jj-radius: var(--dsw-radius-xl, 16px);
}

.jj-root {
  position: fixed;
  z-index: 99990;
  width: 176px;
  height: 220px;
  pointer-events: none;
  color: var(--jj-text);
  font-family: inherit;
  -webkit-font-smoothing: antialiased;
}

.jj-root[data-pos="bottom-right"] { right: 24px; bottom: 24px; }
.jj-root[data-pos="bottom-left"] { left: 24px; bottom: 24px; }
.jj-root[data-pos="top-right"] { right: 24px; top: calc(var(--dsh-frame-chrome-top, 40px) + 72px); }
.jj-root[data-pos="top-left"] { left: 24px; top: calc(var(--dsh-frame-chrome-top, 40px) + 72px); }
.jj-root[data-pos="top-center"] { left: 50%; top: calc(var(--dsh-frame-chrome-top, 40px) + 72px); transform: translateX(-50%); }

.jj-root button,
.jj-settings button,
.jj-modal button {
  font: inherit;
  color: inherit;
}

.jj-root button:focus-visible,
.jj-settings button:focus-visible,
.jj-settings input:focus-visible,
.jj-modal button:focus-visible {
  outline: 2px solid var(--jj-brand);
  outline-offset: 2px;
}

/* ---------- The little stage ---------- */

.jj-stage {
  position: absolute;
  top: 0;
  left: 0;
  width: 176px;
  height: 220px;
  transform: scale(var(--jj-pet-scale, 1));
  transform-origin: top left;
}

.jj-aura {
  position: absolute;
  inset: 14px -12px 0 -12px;
  z-index: 0;
  border-radius: 50%;
  background: radial-gradient(ellipse at 50% 56%, rgba(126, 166, 255, 0.34) 0%, rgba(126, 166, 255, 0.12) 42%, rgba(126, 166, 255, 0) 72%);
  filter: blur(2px);
  pointer-events: none;
  transition: opacity 0.3s ease, background 0.3s ease;
}

.jj-root[data-cuddle="true"] .jj-aura {
  background: radial-gradient(ellipse at 50% 55%, rgba(255, 158, 184, 0.36) 0%, rgba(255, 190, 160, 0.12) 45%, rgba(255, 190, 160, 0) 74%);
}

.jj-pet-btn {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  border-radius: 24px;
  background: transparent;
  cursor: pointer;
  pointer-events: auto;
  -webkit-tap-highlight-color: transparent;
}

.jj-pet-btn:focus-visible {
  outline-offset: 0;
  border-radius: 26px;
}

.jj-root[data-pos="free"] .jj-pet-btn {
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.jj-root[data-pos="free"][data-dragging="true"] .jj-pet-btn { cursor: grabbing; }

.jj-actor {
  position: relative;
  z-index: 2;
  width: 176px;
  height: 220px;
  transform-origin: 50% 64%;
  will-change: transform;
  transition: transform 0.4s ease;
}

.jj-character {
  width: 100%;
  height: 100%;
  transform-origin: 50% 70%;
  animation: jj-float 4.8s ease-in-out infinite;
  filter: drop-shadow(0 10px 12px rgba(20, 35, 85, 0.22));
  will-change: transform;
}

.jj-svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

/* Original artwork: a Three.js canvas or its no-WebGL image fallback. */
.jj-three {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.jj-three-canvas,
.jj-three-img {
  display: block;
  width: 100%;
  height: 100%;
}

.jj-three-img {
  object-fit: contain;
  user-select: none;
  pointer-events: none;
}

/* Three.js owns the motion in both 3D modes and the 2.5D card. */
.jj-root[data-art="original"] .jj-character,
.jj-root[data-art="gallery"] .jj-character,
.jj-root[data-art="card"] .jj-character { animation: none; }

.jj-pet-btn:hover .jj-character {
  animation-duration: 3.8s;
}

.jj-pet-btn:hover .jj-aura {
  opacity: 1;
}

.jj-root[data-tail="off"] .jj-tail { animation: none; }
.jj-root[data-tail-burst="true"] .jj-tail { animation-duration: 0.55s; }

.jj-tail {
  transform-box: view-box;
  transform-origin: 202px 332px;
  animation: jj-tail 4.4s ease-in-out infinite;
}

.jj-ahoge {
  transform-box: view-box;
  transform-origin: 168px 50px;
  animation: jj-ahoge 5.8s ease-in-out infinite;
}

.jj-act-dance { animation: jj-dance 1.95s cubic-bezier(0.3, 0.08, 0.2, 1) both; }
.jj-act-run { animation: jj-run 1.65s cubic-bezier(0.3, 0.1, 0.2, 1) both; }
.jj-act-cute { animation: jj-cute 1.7s ease-in-out both; }
.jj-act-bounce { animation: jj-bounce 0.95s ease-in-out both; }

.jj-root[data-busy="true"] .jj-character { animation-play-state: paused; }

/* ---------- Effects around the pet ---------- */

.jj-fx {
  position: absolute;
  inset: 0;
  z-index: 4;
  overflow: visible;
  pointer-events: none;
}

.jj-particle {
  position: absolute;
  display: grid;
  place-items: center;
  width: var(--jj-size, 16px);
  height: var(--jj-size, 16px);
  margin-left: calc(var(--jj-size, 16px) / -2);
  margin-top: calc(var(--jj-size, 16px) / -2);
  opacity: 0;
  animation: jj-rise var(--jj-dur, 2.3s) cubic-bezier(0.2, 0.6, 0.3, 1) var(--jj-delay, 0s) forwards;
  will-change: transform, opacity;
}

.jj-particle svg { width: 100%; height: 100%; display: block; }
.jj-particle--bubble { color: #8fd4ff; filter: drop-shadow(0 2px 4px rgba(90, 170, 255, 0.35)); }
.jj-particle--heart { color: #ff7fa9; filter: drop-shadow(0 2px 4px rgba(255, 130, 170, 0.3)); }
.jj-particle--star { color: #ffd773; filter: drop-shadow(0 2px 4px rgba(255, 205, 100, 0.35)); }
.jj-particle--fish { color: #7ba9ff; filter: drop-shadow(0 2px 4px rgba(80, 130, 255, 0.3)); }
.jj-particle--question {
  color: #5d7ee8;
  filter: drop-shadow(0 0 1.5px rgba(255, 255, 255, 0.95)) drop-shadow(0 2px 5px rgba(70, 95, 180, 0.32));
}

.jj-zzz {
  position: absolute;
  top: 22px;
  left: 10px;
  z-index: 4;
  display: flex;
  align-items: flex-end;
  gap: 1px;
  pointer-events: none;
  color: var(--jj-brand);
  font-weight: 700;
  line-height: 1;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.7);
}

.jj-zzz span {
  display: block;
  animation: jj-zzz 2.7s ease-in-out infinite;
}

.jj-zzz span:nth-child(1) { font-size: 13px; opacity: 0.55; }
.jj-zzz span:nth-child(2) { font-size: 16px; animation-delay: 0.35s; opacity: 0.75; }
.jj-zzz span:nth-child(3) { font-size: 20px; animation-delay: 0.7s; }

/* ---------- Controls on the pet ---------- */

.jj-gear {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 6;
  display: grid;
  place-items: center;
  width: 25px;
  height: 25px;
  padding: 0;
  border: 0.5px solid var(--jj-border);
  border-radius: 50%;
  background: var(--jj-surface);
  color: var(--jj-text-soft);
  box-shadow: 0 2px 6px rgba(20, 35, 85, 0.12);
  cursor: pointer;
  opacity: 0;
  pointer-events: auto;
  transition: opacity 0.14s ease, color 0.18s ease, transform 0.18s ease, background 0.18s ease;
}

.jj-gear:hover,
.jj-gear:focus-visible { opacity: 1; }
.jj-root[data-entry="always"] .jj-gear { opacity: 1; }
.jj-gear:hover { color: var(--jj-brand); background: var(--jj-card); transform: translateY(-1px); }
.jj-gear:active { transform: scale(0.94); }

.jj-status-tag {
  position: absolute;
  top: calc(100% + 3px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 7;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 8px;
  border: 0.5px solid var(--jj-border);
  border-radius: 999px;
  background: var(--jj-surface);
  color: #082CFF;
  box-shadow: 0 2px 8px rgba(20, 35, 85, 0.12);
  font-family: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 1.25;
  white-space: nowrap;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
}

.jj-context-menu {
  position: fixed;
  z-index: 99997;
  min-width: 108px;
  padding: 4px;
  border: 0.5px solid var(--jj-border);
  border-radius: 11px;
  background: var(--jj-surface);
  color: var(--jj-text);
  box-shadow: 0 8px 24px rgba(20, 35, 85, 0.16);
  backdrop-filter: blur(18px) saturate(130%);
  font-family: inherit;
  font-size: 11px;
  line-height: 1.2;
  user-select: none;
  -webkit-user-select: none;
}

.jj-context-item {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  padding: 5px 7px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.jj-context-item:hover { background: var(--jj-hover); }
.jj-context-item:focus-visible { background: var(--jj-hover); outline: 2px solid var(--jj-brand); outline-offset: -2px; }
.jj-context-item.is-active { color: var(--jj-brand); font-weight: 600; }
.jj-context-check { display: inline-block; width: 11px; flex: none; text-align: center; color: var(--jj-brand); font-size: 10px; }

/* ---------- Speech bubble ---------- */

.jj-speech {
  position: absolute;
  z-index: 8;
  width: min(280px, calc(100vw - 48px));
  max-width: none;
  pointer-events: none;
  opacity: var(--jj-bubble-opacity, 0.6);
  transition: opacity 0.18s ease;
}

.jj-root[data-pos^="bottom-"] .jj-speech { bottom: calc(100% + 10px); }
.jj-root[data-pos^="top-"] .jj-speech { top: calc(100% + 10px); }
.jj-root[data-pos="free"] .jj-speech { bottom: calc(100% + 10px); }
.jj-root[data-pos="free"] .jj-speech.jj-speech--below { bottom: auto; top: calc(100% + 10px); }
.jj-speech--right { right: 0; }
.jj-speech--left { left: 0; }
.jj-speech--center { left: 50%; transform: translateX(-50%); }

.jj-bubble {
  position: relative;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  padding: 10px 11px;
  border: 0;
  border-radius: 16px;
  background: #ffffff;
  backdrop-filter: none;
  color: #3186FF;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.55), 0 0 6px rgba(255, 255, 255, 0.35);
  font-size: 14px;
  line-height: 1.55;
  text-wrap: pretty;
  overflow-wrap: anywhere;
  word-break: break-word;
  animation: jj-bubble-in 0.26s ease-out both;
}

.jj-bubble--thought {
  border-radius: 20px;
}

.jj-bubble-text { display: inline; }

.jj-thought-dots {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-right: 6px;
  vertical-align: 1px;
}

.jj-thought-dots i {
  display: block;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--jj-brand);
  opacity: 0.55;
  animation: jj-thought-dot 1.4s ease-in-out infinite;
}

.jj-thought-dots i:nth-child(2) { animation-delay: 0.18s; }
.jj-thought-dots i:nth-child(3) { animation-delay: 0.36s; }

.jj-bubble-tail {
  position: absolute;
  display: block;
  width: 10px;
  height: 10px;
  background: #ffffff;
  border: 0;
  backdrop-filter: none;
  transform: rotate(45deg);
}

.jj-speech:not(.jj-speech--below) .jj-bubble-tail {
  bottom: -6px;
}

.jj-speech.jj-speech--below .jj-bubble-tail {
  top: -6px;
}

.jj-speech--right .jj-bubble-tail { right: 46px; }
.jj-speech--left .jj-bubble-tail { left: 46px; }
.jj-speech--center .jj-bubble-tail { left: 50%; margin-left: -5px; }

/* ---------- The nook (quick panel) ---------- */

.jj-panel-wrap {
  position: absolute;
  z-index: 12;
  width: 304px;
  max-width: calc(100vw - 32px);
  pointer-events: auto;
}

.jj-root[data-pos^="bottom-"] .jj-panel-wrap { bottom: calc(100% + 10px); }
.jj-root[data-pos^="top-"] .jj-panel-wrap { top: calc(100% + 10px); }
.jj-root[data-pos="free"] .jj-panel-wrap { bottom: calc(100% + 10px); }
.jj-root[data-pos="free"] .jj-panel-wrap.jj-panel-wrap--below { bottom: auto; top: calc(100% + 10px); }
.jj-panel-wrap--right { right: 0; }
.jj-panel-wrap--left { left: 0; }
.jj-panel-wrap--center { left: 50%; transform: translateX(-50%); }

.jj-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  max-height: min(520px, calc(100vh - 280px));
  padding: 12px;
  overflow-y: auto;
  border: 0.5px solid var(--jj-border);
  border-radius: 17px;
  background: var(--jj-surface);
  backdrop-filter: blur(18px) saturate(130%);
  color: var(--jj-text);
  box-shadow: var(--dsw-elevation-prominent, 0 18px 45px rgba(20, 35, 85, 0.22));
  box-sizing: border-box;
  animation: jj-panel-in 0.2s ease-out both;
  overscroll-behavior: contain;
}

.jj-root[data-pos^="top-"] .jj-panel { max-height: min(460px, calc(100vh - 360px)); }
.jj-root[data-pos="free"] .jj-panel { max-height: min(520px, var(--jj-free-panel-room, 360px)); }

.jj-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.jj-panel-title {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  font-size: 13px;
  line-height: 20px;
  font-weight: 600;
  color: var(--jj-text);
}

.jj-title-mark {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  flex: none;
  border-radius: 8px;
  background: var(--jj-brand-tint);
  color: var(--jj-brand);
}

.jj-icon-btn {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--jj-text-soft);
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease;
}

.jj-icon-btn:hover { background: var(--jj-hover); color: var(--jj-text); }

.jj-panel-say {
  padding: 8px 10px;
  border: 0.5px solid var(--jj-border-soft);
  border-radius: 11px;
  background: var(--jj-card);
  color: var(--jj-text-soft);
  font-size: 11.5px;
  line-height: 1.65;
  text-wrap: pretty;
}

.jj-panel-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.jj-panel-label {
  color: var(--jj-text-soft);
  font-size: 10.5px;
  line-height: 1.4;
  font-weight: 500;
  letter-spacing: 0.02em;
}

.jj-mode-row,
.jj-mood-row,
.jj-action-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.jj-mode-chip,
.jj-mood-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 29px;
  padding: 4px 11px;
  border: 0.5px solid var(--jj-border);
  border-radius: 9px;
  background: var(--jj-card);
  color: var(--jj-text);
  font-size: 11.5px;
  line-height: 1.2;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease, transform 0.12s ease;
}

.jj-mode-chip:hover,
.jj-mood-btn:hover { background: var(--jj-hover); }

.jj-mode-chip:active,
.jj-mood-btn:active { transform: scale(0.97); }

.jj-mode-chip.is-active,
.jj-mood-btn.is-active {
  border-color: var(--dsw-alias-label-primary, var(--jj-brand));
  background: var(--dsw-alias-label-primary, var(--jj-brand));
  color: var(--dsw-alias-bg-base, #ffffff);
  font-weight: 500;
}

.jj-mood-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }

.jj-action-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }

.jj-action-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 56px;
  padding: 6px 4px;
  border: 0.5px solid var(--jj-border-soft);
  border-radius: 11px;
  background: var(--jj-card);
  color: var(--jj-text);
  font-size: 10.5px;
  line-height: 1.2;
  text-align: center;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, transform 0.12s ease;
}

.jj-action-btn:hover { background: var(--jj-hover); border-color: var(--jj-border); }
.jj-action-btn:active { transform: scale(0.96); }
.jj-action-icon { color: var(--jj-brand); }

.jj-panel-note {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border: 0.5px solid var(--jj-border-soft);
  border-radius: 11px;
  background: var(--jj-card);
  color: var(--jj-text-soft);
  font-size: 11px;
  line-height: 1.55;
}

.jj-panel-footer {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-top: 9px;
  border-top: 0.5px solid var(--jj-border-soft);
}

.jj-settings-link {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  min-height: 34px;
  padding: 7px 10px;
  border: 0.5px solid var(--jj-border);
  border-radius: 10px;
  background: var(--jj-card);
  color: var(--jj-text);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease;
}

.jj-settings-link:hover { background: var(--jj-hover); border-color: var(--jj-brand); color: var(--jj-brand); }
.jj-settings-link-label { flex: 1; text-align: left; }
.jj-panel-note-inline { padding: 0 2px; color: var(--jj-text-soft); font-size: 10px; line-height: 1.5; }

/* ---------- Full settings, used by the modal and the DSH Settings page ---------- */

.jj-settings {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
  min-width: 0;
  padding: 8px 0;
  box-sizing: border-box;
  color: var(--jj-text);
  font-family: inherit;
}

.jj-hero {
  position: relative;
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 16px 18px;
  overflow: hidden;
  border: 0.5px solid var(--jj-card-stroke);
  border-radius: var(--jj-radius);
  background: linear-gradient(135deg, var(--jj-card) 0%, var(--dsw-alias-bg-layer-2, var(--jj-card)) 100%);
}

.jj-hero::after {
  position: absolute;
  right: -30px;
  bottom: -60px;
  width: 200px;
  height: 200px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(126, 166, 255, 0.22), rgba(126, 166, 255, 0) 68%);
  content: "";
  pointer-events: none;
}

.jj-hero-art {
  position: relative;
  z-index: 1;
  flex: none;
  width: 142px;
  height: 178px;
}

.jj-hero-art .jj-svg {
  width: 142px;
  height: 178px;
  filter: drop-shadow(0 8px 10px rgba(20, 35, 85, 0.16));
}

.jj-hero-art .jj-three {
  filter: drop-shadow(0 8px 10px rgba(20, 35, 85, 0.16));
}

.jj-hero-copy {
  position: relative;
  z-index: 1;
  min-width: 0;
  flex: 1;
}

.jj-kicker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
  color: var(--jj-brand);
  font-size: 10.5px;
  line-height: 1.4;
  font-weight: 600;
  letter-spacing: 0.08em;
}

.jj-kicker::before {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
  content: "";
}

.jj-settings-title {
  margin: 0 0 7px;
  color: var(--jj-text);
  font-size: 21px;
  line-height: 1.35;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.jj-hero-desc {
  margin: 0;
  color: var(--jj-text-soft);
  font-size: 12px;
  line-height: 1.75;
  text-wrap: pretty;
}

.jj-hero-mode {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  padding: 3px 9px;
  border: 0.5px solid var(--jj-border);
  border-radius: 999px;
  background: var(--jj-card);
  color: var(--jj-text-soft);
  font-size: 10.5px;
  line-height: 1.4;
}

.jj-hero-mode strong { color: var(--jj-brand); font-weight: 600; }

.jj-legend {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 11px 13px;
  border: 0.5px solid var(--jj-border-soft);
  border-radius: 13px;
  background: var(--jj-card);
}

.jj-legend-title {
  color: var(--jj-text);
  font-size: 12px;
  line-height: 1.5;
  font-weight: 600;
}

.jj-legend-body {
  color: var(--jj-text-soft);
  font-size: 11.5px;
  line-height: 1.7;
  text-wrap: pretty;
}

.jj-section {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
}

.jj-section-title {
  margin: 0;
  color: var(--jj-text);
  font-size: 13px;
  line-height: 22px;
  font-weight: 500;
}

.jj-rotate-note {
  margin: -2px 0 0;
  color: var(--jj-text-soft);
  font-size: 11px;
  line-height: 1.6;
  text-wrap: pretty;
}

.jj-card {
  min-width: 0;
  padding: 0 16px;
  border: 0.5px solid var(--jj-card-stroke);
  border-radius: var(--jj-radius);
  background: var(--jj-card);
}

.jj-row {
  min-width: 0;
  padding: 12px 0;
  box-sizing: border-box;
}

.jj-row + .jj-row { border-top: 0.5px solid var(--jj-border-soft); }
.jj-row--toggle { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.jj-row--value { display: flex; flex-direction: column; gap: 9px; }
.jj-row--indent { padding-left: 0; }
.jj-row-text { min-width: 0; flex: 1; }
.jj-row-title { color: var(--jj-text); font-size: 13px; line-height: 20px; font-weight: 500; }
.jj-row-desc { margin-top: 2px; color: var(--jj-text-soft); font-size: 11.5px; line-height: 1.65; text-wrap: pretty; }
.jj-row-actions { display: flex; align-items: center; gap: 9px; flex: none; }
.jj-row-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; min-width: 0; }
.jj-row-body { min-width: 0; width: 100%; }

.jj-switch {
  position: relative;
  flex: none;
  width: 38px;
  height: 22px;
  padding: 0;
  border: 0.5px solid rgba(105, 118, 145, 0.45);
  border-radius: 999px;
  background: rgba(120, 133, 160, 0.34);
  cursor: pointer;
  transition: background 0.18s ease, border-color 0.18s ease;
}

.jj-switch-knob {
  position: absolute;
  top: 50%;
  left: 2px;
  width: 17px;
  height: 17px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(20, 35, 85, 0.22);
  transform: translateY(-50%);
  transition: left 0.18s ease;
}

.jj-switch[aria-checked="true"] {
  border-color: var(--dsw-alias-label-primary, var(--jj-brand));
  background: var(--dsw-alias-label-primary, var(--jj-brand));
}

.jj-switch[aria-checked="true"] .jj-switch-knob {
  left: calc(100% - 19px);
  background: var(--dsw-alias-bg-base, #ffffff);
}

.jj-mode-switch {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex: none;
  padding: 2px;
  border: 0.5px solid var(--jj-border);
  border-radius: 9px;
  background: var(--dsw-alias-bg-layer-2, var(--jj-card));
}

.jj-mode-switch button {
  height: 23px;
  padding: 0 8px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--jj-text-soft);
  font-size: 10.5px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease;
}

.jj-mode-switch button:hover { color: var(--jj-text); background: var(--jj-hover); }
.jj-mode-switch button.is-active {
  background: var(--dsw-alias-label-primary, var(--jj-brand));
  color: var(--dsw-alias-bg-base, #ffffff);
  font-weight: 500;
}

.jj-options { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; min-width: 0; }

.jj-option {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 31px;
  padding: 5px 11px;
  border: 0.5px solid var(--jj-border);
  border-radius: 9px;
  background: var(--dsw-alias-bg-layer-1, var(--jj-card));
  color: var(--jj-text);
  font-size: 11.5px;
  line-height: 1.2;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
}

.jj-option:hover { background: var(--jj-hover); }
.jj-option:active { transform: scale(0.98); }

.jj-option.is-active {
  border-color: var(--dsw-alias-label-primary, var(--jj-brand));
  background: var(--dsw-alias-label-primary, var(--jj-brand));
  color: var(--dsw-alias-bg-base, #ffffff);
  font-weight: 500;
}

.jj-option:disabled {
  opacity: 0.55;
  cursor: default;
  pointer-events: none;
}

.jj-option .inner-title[data-old-title] {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.jj-option .inner-title[data-old-title]::after {
  content: attr(data-old-title);
  position: absolute;
  left: 50%;
  bottom: calc(100% + 9px);
  transform: translateX(-50%);
  z-index: 10;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--dsw-alias-label-primary, var(--jj-text));
  color: var(--dsw-alias-bg-base, var(--jj-card));
  box-shadow: 0 4px 14px rgba(6, 16, 42, 0.25);
  font-size: 11px;
  font-weight: 400;
  line-height: 1.35;
  letter-spacing: 0;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  visibility: hidden;
}

.jj-option:hover .inner-title[data-old-title]::after,
.jj-option:focus-visible .inner-title[data-old-title]::after {
  opacity: 1;
  visibility: visible;
}

.jj-art-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
  width: 100%;
}

.jj-art-grid .jj-option {
  position: relative;
  min-height: 36px;
  padding: 8px 10px;
}

.jj-art-grid .jj-option:hover,
.jj-art-grid .jj-option:focus-visible {
  z-index: 4;
}

.jj-art-badge {
  display: inline-flex;
  align-items: center;
  flex: none;
  color: var(--jj-text-soft);
  font-size: 10.5px;
  line-height: 1.4;
  font-weight: 500;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.jj-art-inline-note {
  padding: 10px 0 2px;
  color: var(--jj-text-soft);
  font-size: 11px;
  line-height: 1.65;
  text-wrap: pretty;
}

.jj-art-note {
  padding: 10px 0 12px;
  border-top: 0.5px solid var(--jj-border-soft);
  color: var(--jj-text-soft);
  font-size: 11px;
  line-height: 1.65;
  text-wrap: pretty;
}

.jj-expression-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 7px;
  width: 100%;
}

.jj-expression-grid .jj-option { padding: 6px 4px; min-height: 32px; }

.jj-position-control { display: flex; flex-direction: column; gap: 7px; }
.jj-position-grid { display: flex; flex-wrap: wrap; gap: 7px; }
.jj-petsize-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.jj-position-hint { color: var(--jj-text-soft); font-size: 11px; line-height: 1.6; text-wrap: pretty; }

.jj-transparency-control {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
}

.jj-transparency-slider {
  flex: 1 1 auto;
  min-width: 0;
  accent-color: var(--jj-brand);
  cursor: pointer;
}

.jj-transparency-value {
  flex: none;
  min-width: 40px;
  color: var(--jj-text-soft);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.jj-color-grid { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }

.jj-color-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 5px 10px 5px 6px;
  border: 0.5px solid var(--jj-border);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1, var(--jj-card));
  color: var(--jj-text);
  font-size: 11.5px;
  line-height: 1.2;
  cursor: pointer;
  box-sizing: border-box;
  transition: background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}

.jj-color-btn:hover { background: var(--jj-hover); }
.jj-color-btn.is-active { border-color: var(--jj-brand); box-shadow: 0 0 0 1.5px var(--jj-brand); }
.jj-color-btn.is-locked { opacity: 0.55; cursor: default; pointer-events: none; }

.jj-swatch {
  width: 19px;
  height: 19px;
  flex: none;
  border: 1px solid rgba(20, 35, 85, 0.14);
  border-radius: 50%;
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.28);
}

.jj-color-input {
  width: 21px;
  height: 21px;
  flex: none;
  padding: 0;
  overflow: hidden;
  border: 1px solid rgba(20, 35, 85, 0.14);
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
}

.jj-color-input::-webkit-color-swatch-wrapper { padding: 0; }
.jj-color-input::-webkit-color-swatch { border: 0; border-radius: 50%; }
.jj-color-input:disabled { cursor: default; opacity: 0.6; }

.jj-logo-grid { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }

.jj-logo-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 5px 10px 5px 8px;
  border: 0.5px solid var(--jj-border);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1, var(--jj-card));
  color: var(--jj-text);
  font-size: 11.5px;
  line-height: 1.2;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}

.jj-logo-btn:hover { background: var(--jj-hover); }
.jj-logo-btn.is-active { border-color: var(--jj-brand); background: var(--jj-brand-tint); box-shadow: 0 0 0 1px var(--jj-brand); }
.jj-logo-btn.is-locked { opacity: 0.55; cursor: default; pointer-events: none; }

.jj-custom-field {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}

.jj-custom-label { color: var(--jj-text-soft); font-size: 11px; line-height: 1.4; }

.jj-custom-input {
  width: 190px;
  max-width: 100%;
  height: 32px;
  padding: 0 10px;
  border: 0.5px solid var(--jj-border);
  border-radius: 9px;
  background: var(--dsw-alias-bg-layer-1, var(--jj-card));
  color: var(--jj-text);
  font: inherit;
  font-size: 12px;
  box-sizing: border-box;
  outline: none;
}

.jj-custom-input::placeholder { color: var(--jj-text-soft); opacity: 0.8; }
.jj-custom-input:focus { border-color: var(--jj-brand); box-shadow: 0 0 0 2px var(--jj-brand-tint); }
.jj-custom-input:disabled { opacity: 0.55; }

.jj-status-buttons { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; padding: 5px 3px; }
.jj-status-buttons .jj-status-btn { min-height: 36px; padding: 8px 10px; }

.jj-settings-footer {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 4px;
}

.jj-footer-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.jj-reset-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 5px 12px;
  border: 0.5px solid var(--jj-border);
  border-radius: 9px;
  background: transparent;
  color: var(--jj-text-soft);
  font-size: 11.5px;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.jj-reset-btn:hover { background: var(--jj-hover); color: var(--jj-text); }
.jj-reset-btn.is-armed { border-color: var(--dsw-alias-state-warn-primary, #d48a24); color: var(--dsw-alias-state-warn-primary, #d48a24); }
.jj-reset-done { color: var(--dsw-alias-state-success-primary, #2c9b62); font-size: 11.5px; }
.jj-footer-saved { color: var(--jj-text-soft); font-size: 11.5px; }

.jj-footer-notes {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: var(--jj-text-soft);
  font-size: 10.5px;
  line-height: 1.65;
}

.jj-footer-kicker { color: var(--jj-text); font-size: 11.5px; line-height: 1.5; }

/* ---------- Full settings modal opened from the nook ---------- */

.jj-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 99995;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--dsw-alias-bg-mask-1, rgba(16, 27, 58, 0.28));
  backdrop-filter: var(--dsw-mask-blur, blur(2px));
  box-sizing: border-box;
  pointer-events: auto;
  animation: jj-fade-in 0.18s ease-out both;
}

.jj-modal-card {
  display: flex;
  flex-direction: column;
  width: min(700px, 100%);
  max-height: min(88vh, 880px);
  overflow: hidden;
  border: 0.5px solid var(--jj-card-stroke);
  border-radius: var(--dsw-radius-panel, 20px);
  background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-2, #f6f7fa));
  backdrop-filter: blur(18px) saturate(130%);
  color: var(--jj-text);
  box-shadow: var(--dsw-elevation-prominent, 0 28px 90px rgba(6, 16, 42, 0.35));
  outline: none;
  animation: jj-modal-in 0.22s cubic-bezier(0.2, 0.7, 0.3, 1) both;
}

.jj-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex: none;
  padding: 14px 18px 10px 20px;
  border-bottom: 0.5px solid var(--jj-border-soft);
}

.jj-modal-title { color: var(--jj-text); font-size: 15px; line-height: 24px; font-weight: 600; }

.jj-modal-body {
  min-height: 0;
  padding: 14px 20px 22px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.jj-modal-body .jj-settings { padding: 0; }

/* ---------- Motion ---------- */

@keyframes jj-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

@keyframes jj-tail {
  0%, 100% { transform: rotate(-3.5deg); }
  50% { transform: rotate(4.5deg); }
}

@keyframes jj-ahoge {
  0%, 100% { transform: rotate(-3deg); }
  50% { transform: rotate(4deg); }
}

@keyframes jj-dance {
  0% { transform: translateY(0) rotate(0deg) scale(1); }
  18% { transform: translateY(-11px) rotate(150deg) scale(1.02); }
  58% { transform: translateY(-7px) rotate(510deg) scale(1.02); }
  82% { transform: translateY(-2px) rotate(680deg) scale(1.01); }
  100% { transform: translateY(0) rotate(720deg) scale(1); }
}

@keyframes jj-run {
  0% { transform: translateX(0) translateY(0) rotate(0deg); }
  22% { transform: translateX(-22px) translateY(-3px) rotate(-4deg); }
  55% { transform: translateX(19px) translateY(-5px) rotate(4deg); }
  82% { transform: translateX(-8px) translateY(-2px) rotate(-2deg); }
  100% { transform: translateX(0) translateY(0) rotate(0deg); }
}

@keyframes jj-cute {
  0% { transform: translateY(0) rotate(0deg) scale(1); }
  18% { transform: translateY(-5px) rotate(-5deg) scale(1.035); }
  38% { transform: translateY(-2px) rotate(5deg) scale(1.02); }
  58% { transform: translateY(-5px) rotate(-4deg) scale(1.035); }
  78% { transform: translateY(-1px) rotate(3deg) scale(1.015); }
  100% { transform: translateY(0) rotate(0deg) scale(1); }
}

@keyframes jj-bounce {
  0%, 100% { transform: translateY(0) scale(1); }
  35% { transform: translateY(-13px) scale(1.025); }
  65% { transform: translateY(-4px) scale(1.01); }
}

@keyframes jj-rise {
  0% { opacity: 0; transform: translate3d(0, 10px, 0) scale(0.55) rotate(-7deg); }
  14% { opacity: 0.95; }
  72% { opacity: 0.85; }
  100% { opacity: 0; transform: translate3d(var(--jj-dx, 0px), var(--jj-rise, -74px), 0) scale(1) rotate(7deg); }
}

@keyframes jj-zzz {
  0% { opacity: 0.25; transform: translateY(3px) rotate(-6deg); }
  45% { opacity: 0.95; transform: translateY(-4px) rotate(4deg); }
  100% { opacity: 0.15; transform: translateY(-10px) rotate(-4deg); }
}

@keyframes jj-bubble-in {
  from { opacity: 0; transform: translateY(6px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes jj-panel-in {
  from { opacity: 0; transform: translateY(6px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes jj-thought-dot {
  0%, 100% { opacity: 0.35; transform: translateY(0); }
  50% { opacity: 0.95; transform: translateY(-2px); }
}

@keyframes jj-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes jj-modal-in {
  from { opacity: 0; transform: translateY(10px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* ---------- Responsive & reduced motion ---------- */

@media (max-width: 620px) {
  .jj-hero { flex-direction: column; align-items: flex-start; gap: 10px; }
  .jj-hero-art { width: 112px; height: 140px; }
  .jj-hero-art .jj-svg { width: 112px; height: 140px; }
  .jj-expression-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .jj-row--toggle { flex-wrap: wrap; align-items: flex-start; }
  .jj-row-actions { margin-left: auto; }
  .jj-modal-backdrop { padding: 12px; }
  .jj-modal-card { max-height: 92vh; }
  .jj-modal-body { padding: 12px 14px 18px; }
  .jj-modal-head { padding: 12px 12px 8px 16px; }
  .jj-root[data-pos="bottom-right"] { right: 14px; bottom: 16px; }
  .jj-root[data-pos="bottom-left"] { left: 14px; bottom: 16px; }
  .jj-root[data-pos="top-right"] { right: 14px; }
  .jj-root[data-pos="top-left"] { left: 14px; }
}

@media (max-width: 420px) {
  .jj-row-actions { flex-wrap: wrap; justify-content: flex-end; }
  .jj-expression-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .jj-options .jj-option { flex: 1 1 auto; }
}

@media (prefers-reduced-motion: reduce) {
  .jj-root *,
  .jj-root *::before,
  .jj-root *::after,
  .jj-settings *,
  .jj-modal-backdrop *,
  .jj-modal-backdrop *::before,
  .jj-modal-backdrop *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
    scroll-behavior: auto !important;
  }
  .jj-particle { display: none; }
  .jj-character { animation: none; }
}
`;
