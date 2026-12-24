/* Small line icons and the whale logo family, shared by the pet and settings. */

function Icon({ name, size = 16 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    'aria-hidden': true,
    focusable: 'false',
    style: { display: 'block', flex: 'none' },
  };
  switch (name) {
    case 'gear':
      return h('svg', { ...common, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('circle', { cx: 12, cy: 12, r: 3.1 }),
        h('path', { d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z' }));
    case 'close':
      return h('svg', { ...common, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
        h('path', { d: 'M6 6l12 12M18 6L6 18' }));
    case 'bubble':
      return h('svg', { ...common, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' },
        h('circle', { cx: 10.6, cy: 13.2, r: 6.4 }),
        h('path', { d: 'M7.7 11.3c.5-1.5 1.7-2.4 3.2-2.5' }),
        h('circle', { cx: 19, cy: 5.5, r: 2.2 }),
        h('circle', { cx: 17.2, cy: 19.8, r: 1.2 }));
    case 'thought':
      return h('svg', { ...common, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M17.4 18.5H9.3a6.3 6.3 0 1 1 6-8.1h2.1a4 4 0 0 1 0 8.1z' }),
        h('circle', { cx: 5.6, cy: 19.4, r: 1.5 }));
    case 'question':
      return h('svg', { ...common, fill: 'none', stroke: 'currentColor', strokeWidth: 2.3, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M8.6 8.6a3.6 3.6 0 1 1 6.2 2.4c-1.9 1.5-2.8 2.3-2.8 4.4' }),
        h('circle', { cx: 12, cy: 19, r: 1.35, fill: 'currentColor', stroke: 'none' }));
    case 'heart':
      return h('svg', { ...common, fill: 'currentColor' },
        h('path', { d: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21l8.84-8.61a5.5 5.5 0 0 0 0-7.78z' }));
    case 'sparkle':
      return h('svg', { ...common, fill: 'currentColor' },
        h('path', { d: 'M12 2.3l2.2 6.4 6.4 2.2-6.4 2.2L12 19.5l-2.2-6.4L3.4 10.9l6.4-2.2z' }),
        h('circle', { cx: 19.2, cy: 18.3, r: 1.4 }));
    case 'fish':
      return h('svg', { ...common, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M2.8 12c2.7-3.5 6.1-4.9 9.6-4.9 3 0 5.4 1.6 7.1 4.1L23 8.4v7.2l-3.5-2.8c-1.7 2.5-4.1 4.1-7.1 4.1-3.5 0-6.9-1.4-9.6-4.9z' }),
        h('circle', { cx: 16.3, cy: 11.4, r: 1.05, fill: 'currentColor', stroke: 'none' }));
    case 'moon':
      return h('svg', { ...common, fill: 'currentColor' },
        h('path', { d: 'M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z' }));
    case 'focus':
      return h('svg', { ...common, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7 },
        h('circle', { cx: 12, cy: 12, r: 7.8 }),
        h('circle', { cx: 12, cy: 12, r: 3.1 }),
        h('circle', { cx: 12, cy: 12, r: 0.8, fill: 'currentColor', stroke: 'none' }));
    case 'clock':
      return h('svg', { ...common, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' },
        h('circle', { cx: 12, cy: 12, r: 8.6 }),
        h('path', { d: 'M12 7.2V12l3.1 2' }));
    case 'wind':
      return h('svg', { ...common, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' },
        h('path', { d: 'M3 8h10.5a2.8 2.8 0 1 0-2.8-2.8M3 12h15.5a2.8 2.8 0 1 1-2.8 2.8M3 16h7.2a2.4 2.4 0 1 1-2.4 2.4' }));
    case 'flower':
      return h('svg', { ...common, fill: 'currentColor' },
        h('circle', { cx: 12, cy: 6.4, r: 2.9 }),
        h('circle', { cx: 17.3, cy: 10.3, r: 2.9, opacity: 0.85 }),
        h('circle', { cx: 15.3, cy: 16.4, r: 2.9, opacity: 0.85 }),
        h('circle', { cx: 8.7, cy: 16.4, r: 2.9, opacity: 0.85 }),
        h('circle', { cx: 6.7, cy: 10.3, r: 2.9, opacity: 0.85 }),
        h('circle', { cx: 12, cy: 12.2, r: 2.1, fill: 'var(--dsw-alias-bg-layer-1, #ffffff)' }));
    case 'arrow':
      return h('svg', { ...common, fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M5 12h13M13 6.5l5.5 5.5L13 17.5' }));
    default:
      return h('svg', { ...common, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 },
        h('circle', { cx: 12, cy: 12, r: 7.5 }));
  }
}

function WhaleNavIcon({ size = 16 }) {
  return h('svg', {
    width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, focusable: 'false',
    style: { display: 'block' },
  },
  h('path', { d: 'M4.2 13.2c0-3.5 2.9-5.9 6.8-5.9 3.6 0 6.2 1.8 7.2 4.8.8 3-1 5.7-4 6.7-3.2 1-6.7.2-8.7-2.1-.8-.9-1.3-2.1-1.3-3.5z', fill: 'currentColor' }),
  h('path', { d: 'M6.4 12.4C5.1 11.4 4.2 9.8 3.8 8c1.7-.1 3 .6 3.8 1.8.3-1.2 1-2.1 2-2.7.4 1.5.1 3-.7 4.2z', fill: 'currentColor', opacity: 0.8 }),
  h('path', { d: 'M12.2 18.7c.6-1.8 2.3-2.9 4.6-3.1 1.4-.1 2.6.2 3.7.8-.4 1.1-1.2 2-2.3 2.6-1.8 1.2-4.3 1-6-.3z', fill: 'currentColor', opacity: 0.35 }),
  h('circle', { cx: 14.9, cy: 12.9, r: 0.95, fill: 'var(--dsw-alias-bg-layer-1, #ffffff)' }),
  h('path', { d: 'M10.6 3.5c-.7-.7-1.9-.4-1.9.6 0 .9 1.9 2 1.9 2s1.9-1.1 1.9-2c0-1-1.2-1.3-1.9-.6z', fill: 'currentColor', opacity: 0.55 }));
}

function LogoGlyph({ logo, size = 20, ink = 'currentColor', accent = 'currentColor', text = '' }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, focusable: 'false', style: { display: 'block', flex: 'none' } };
  switch (logo) {
    case 'whale':
      return h('svg', { ...common },
        h('path', { d: 'M4.2 13.2c0-3.5 2.9-5.9 6.8-5.9 3.6 0 6.2 1.8 7.2 4.8.8 3-1 5.7-4 6.7-3.2 1-6.7.2-8.7-2.1-.8-.9-1.3-2.1-1.3-3.5z', fill: ink }),
        h('path', { d: 'M6.4 12.4C5.1 11.4 4.2 9.8 3.8 8c1.7-.1 3 .6 3.8 1.8.3-1.2 1-2.1 2-2.7.4 1.5.1 3-.7 4.2z', fill: ink, opacity: 0.85 }),
        h('path', { d: 'M12.2 18.7c.6-1.8 2.3-2.9 4.6-3.1 1.4-.1 2.6.2 3.7.8-.4 1.1-1.2 2-2.3 2.6-1.8 1.2-4.3 1-6-.3z', fill: accent }),
        h('circle', { cx: 14.9, cy: 12.9, r: 0.95, fill: accent }),
        h('path', { d: 'M10.7 4.5c-.7-.7-1.9-.4-1.9.6 0 .9 1.9 2 1.9 2s1.9-1.1 1.9-2c0-1-1.2-1.3-1.9-.6z', fill: accent }));
    case 'heart':
      return h('svg', { ...common },
        h('path', { d: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21l8.84-8.61a5.5 5.5 0 0 0 0-7.78z', fill: ink }),
        h('path', { d: 'M8.6 7.6c1.3-.7 2.7-.4 3.6.7', fill: 'none', stroke: accent, strokeWidth: 1.3, strokeLinecap: 'round' }));
    case 'star':
      return h('svg', { ...common },
        h('path', { d: 'M12 2.4l2.3 6.6L21 11.4l-6.7 2.3L12 20.6l-2.3-6.9L3 11.4l6.7-2.4z', fill: ink }),
        h('circle', { cx: 18.7, cy: 18.1, r: 1.25, fill: accent }));
    case 'shell':
      return h('svg', { ...common },
        h('path', { d: 'M12 20.2c-4.6 0-8.4-3.3-8.4-7.8C3.6 7.7 7.4 3.8 12 3.8s8.4 3.9 8.4 8.6c0 4.5-3.8 7.8-8.4 7.8z', fill: ink, opacity: 0.18 }),
        h('path', { d: 'M12 20.2c-4.6 0-8.4-3.3-8.4-7.8C3.6 7.7 7.4 3.8 12 3.8s8.4 3.9 8.4 8.6c0 4.5-3.8 7.8-8.4 7.8z', fill: 'none', stroke: ink, strokeWidth: 1.6 }),
        h('path', { d: 'M12 20.2V8.4M12 20.2L7.2 9.4M12 20.2l4.8-10.8M12 20.2L4.4 13M12 20.2l7.6-7.2', fill: 'none', stroke: ink, strokeWidth: 1.3, strokeLinecap: 'round' }),
        h('path', { d: 'M9.4 19.8h5.2', fill: 'none', stroke: ink, strokeWidth: 1.8, strokeLinecap: 'round' }));
    case 'moon':
      return h('svg', { ...common },
        h('path', { d: 'M20.6 13.2A8.6 8.6 0 1 1 10.8 3.4a6.7 6.7 0 0 0 9.8 9.8z', fill: ink }),
        h('path', { d: 'M17.4 5.1l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z', fill: accent }));
    case 'custom':
    default:
      return h('svg', { ...common },
        h('text', {
          x: 12, y: 16.3, textAnchor: 'middle',
          fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
          fontSize: Array.from(text || 'Aa').length > 2 ? 9 : 12,
          fontWeight: 700, fill: ink,
        }, Array.from(text || 'Aa').slice(0, 2).join('')));
  }
}
