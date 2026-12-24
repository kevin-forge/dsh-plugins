/* Mix & Match portrait.
 *
 * The main artwork is the supplied full-colour reference image, aligned so it
 * can live in the existing 320x400 SVG stage.  Customisable parts stay live:
 *   - every open-eyed expression shares the base artwork's eyes (no painted
 *     eyebrows); a locally blended closed-lid patch covers blink and sleepy;
 *   - the tail is a separate layer behind the body so the existing wag
 *     animation can move it around the real root;
 *   - outfit colours are exact recolours of the original garment pixels;
 *   - the ten expressions are small vector additions over the untouched face.
 * All masks and images are local, build-embedded WebP/PNG data URLs. */

let jjSvgCounter = 0;

function useSvgUid() {
  const [id] = React.useState(() => {
    jjSvgCounter += 1;
    return `jj${jjSvgCounter}`;
  });
  return id;
}

function heartD(cx, cy, size) {
  const s = size;
  return `M${cx} ${cy + s * 0.9} C${cx - s * 1.05} ${cy + s * 0.12} ${cx - s * 1.02} ${cy - s * 0.62} ${cx - s * 0.43} ${cy - s * 0.8} C${cx - s * 0.1} ${cy - s * 0.92} ${cx} ${cy - s * 0.48} ${cx} ${cy - s * 0.35} C${cx} ${cy - s * 0.48} ${cx + s * 0.1} ${cy - s * 0.92} ${cx + s * 0.43} ${cy - s * 0.8} C${cx + s * 1.02} ${cy - s * 0.62} ${cx + s * 1.05} ${cy + s * 0.12} ${cx} ${cy + s * 0.9} Z`;
}

function starD(cx, cy, outer, inner = outer * 0.34) {
  const points = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (-Math.PI / 2) + (i * Math.PI / 4);
    const radius = i % 2 === 0 ? outer : inner;
    points.push(`${(cx + Math.cos(angle) * radius).toFixed(2)} ${(cy + Math.sin(angle) * radius).toFixed(2)}`);
  }
  return `M${points.join(' L')} Z`;
}

function tearD(x, y, size) {
  const s = size;
  return `M${x} ${y} C${x - s * 0.72} ${y + s * 0.55} ${x - s * 0.58} ${y + s * 1.2} ${x} ${y + s * 1.32} C${x + s * 0.58} ${y + s * 1.2} ${x + s * 0.72} ${y + s * 0.55} ${x} ${y} Z`;
}

/* Mean RGB of the selected garment pixels in the aligned base artwork.  The
 * recolor filter divides a target palette colour by these means, which keeps
 * the original fabric shading while hitting the requested colour exactly. */
const MIX_MEAN = {
  dress: [48.927, 51.928, 93.057],
  bow: [82.654, 112.033, 169.904],
  shoe: [45.768, 46.519, 86.574],
};

const FACE_EXPRESSIONS = {
  gentle: { eyes: 'base', mouth: 'soft', blush: 0.1 },
  smile: { eyes: 'base', mouth: 'smile', blush: 0.24 },
  excited: { eyes: 'base', mouth: 'big', blush: 0.28, sparkles: true },
  love: { eyes: 'base', mouth: 'laugh', blush: 0.4, hearts: true },
  shy: { eyes: 'base', mouth: 'wavy', blush: 0.42, blushLines: true },
  sad: { eyes: 'base', mouth: 'frown', blush: 0.06, tears: true },
  sleepy: { eyes: 'closed', mouth: 'sleepy', blush: 0.12 },
  pout: { eyes: 'base', mouth: 'pout', blush: 0.32, blushLines: true, anger: true },
  thinking: { eyes: 'base', mouth: 'tinyO', blush: 0.14, thoughtDots: true, questionMark: true },
  focused: { eyes: 'base', mouth: 'firm', blush: 0.06 },
};

function mixRgb(value) {
  const hex = String(value || '').replace('#', '');
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex.padEnd(6, '0').slice(0, 6);
  const number = parseInt(full, 16);
  if (!Number.isFinite(number)) return [0, 0, 0];
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
}

function PetSprite({ expression = 'gentle', blink = false, palette, logo }) {
  const uid = useSvgUid();
  const exp = FACE_EXPRESSIONS[expression] || FACE_EXPRESSIONS.gentle;
  const logoInfo = logo || { kind: 'whale', text: '' };
  const id = (name) => `${uid}-${name}`;
  const url = (name) => `url(#${id(name)})`;
  const dyed = palette.id !== 'ocean';
  const baseImage = logoInfo.kind === 'whale' ? JJ_MIX_BASE_IMAGE : JJ_MIX_BASE_CLEAN_IMAGE;

  const dyeGroups = [
    { name: 'dress', target: palette.dress, mean: MIX_MEAN.dress },
    { name: 'bow', target: palette.bow, mean: MIX_MEAN.bow },
    { name: 'shoe', target: palette.shoe, mean: MIX_MEAN.shoe },
  ];

  function dyeFilter(group) {
    const target = mixRgb(group.target);
    return h('filter', {
      key: `filter-${group.name}`,
      id: id(`${group.name}Dye`),
      colorInterpolationFilters: 'sRGB',
    }, h('feComponentTransfer', null,
      h('feFuncR', { type: 'linear', slope: target[0] / group.mean[0], intercept: 0 }),
      h('feFuncG', { type: 'linear', slope: target[1] / group.mean[1], intercept: 0 }),
      h('feFuncB', { type: 'linear', slope: target[2] / group.mean[2], intercept: 0 }),
      h('feFuncA', { type: 'identity', slope: 1, intercept: 0 })));
  }

  function dyeMask(group) {
    const mask = group.name === 'dress' ? JJ_MIX_DRESS_MASK_IMAGE
      : group.name === 'bow' ? JJ_MIX_BOW_MASK_IMAGE : JJ_MIX_SHOE_MASK_IMAGE;
    return h('mask', {
      key: `mask-${group.name}`,
      id: id(`${group.name}Mask`),
      maskUnits: 'userSpaceOnUse',
      x: 0,
      y: 0,
      width: 320,
      height: 400,
    }, h('image', {
      href: mask,
      x: 0,
      y: 0,
      width: 320,
      height: 400,
      preserveAspectRatio: 'none',
    }));
  }

  function mouth() {
    const stroke = '#844b55';
    const line = {
      fill: 'none',
      stroke,
      strokeWidth: 1.05,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    };
    switch (exp.mouth) {
      case 'smile':
        return h('path', { ...line, strokeWidth: 1.45, d: 'M101.6 200.0 Q107.5 207.8 113.4 200.0' });
      case 'big':
        return h('g', null,
          h('path', {
            d: 'M102.2 200.4 Q107.5 198.8 112.8 200.4 Q114.2 207.4 107.5 210.7 Q100.8 207.4 102.2 200.4 Z',
            fill: '#a94f5b',
            stroke: '#7c3d47',
            strokeWidth: 0.9,
            strokeLinejoin: 'round',
          }),
          h('ellipse', { cx: 107.5, cy: 207.5, rx: 3.9, ry: 2.2, fill: '#e9909c' }));
      case 'laugh':
        return h('g', null,
          h('path', {
            d: 'M102.8 200.8 Q107.5 204.8 112.2 200.8 Q112.8 206.2 107.5 208.4 Q102.2 206.2 102.8 200.8 Z',
            fill: '#ad5360',
            stroke: '#7c3d47',
            strokeWidth: 0.9,
            strokeLinejoin: 'round',
          }),
          h('ellipse', { cx: 107.5, cy: 205.8, rx: 3.2, ry: 1.6, fill: '#eb98a4' }));
      case 'wavy':
        return h('path', { ...line, strokeWidth: 1.4, d: 'M99.5 202.0 Q101.5 199.2 103.5 202.0 Q105.5 204.8 107.5 202.0 Q109.5 199.2 111.5 202.0 Q113.5 204.8 115.5 202.0' });
      case 'frown':
        return h('path', { ...line, strokeWidth: 1.45, d: 'M101.6 205.8 Q107.5 197.2 113.4 205.8' });
      case 'sleepy':
        return h('ellipse', { cx: 107.5, cy: 203.2, rx: 2.0, ry: 2.5, fill: '#8a4d58', stroke: '#7c3d47', strokeWidth: 0.7 });
      case 'pout':
        return h('path', { ...line, d: 'M104.4 202.0 Q106.1 203.8 107.5 202.5 Q108.9 203.8 110.6 202.0' });
      case 'tinyO':
        return h('ellipse', { cx: 107.5, cy: 203.2, rx: 2.1, ry: 2.6, fill: '#8d4d58' });
      case 'firm':
        return h('g', null,
          h('path', { ...line, d: 'M104.5 203.0 Q107.5 202.1 110.5 203.0' }),
          h('path', { ...line, d: 'M105.6 204.5 Q107.5 204.0 109.4 204.5', strokeWidth: 0.75, opacity: 0.75 }));
      case 'soft':
      default:
        return h('path', { ...line, d: 'M105.4 202.1 Q107.5 203.5 109.6 202.1' });
    }
  }

  function extraLayers() {
    const nodes = [];
    if (exp.blush > 0) {
      nodes.push(h('g', {
        key: 'blush',
        className: 'jj-mix-blush',
        opacity: exp.blush,
      },
      h('ellipse', { cx: 75, cy: 196, rx: 10.5, ry: 5.3, fill: url('blush') }),
      h('ellipse', { cx: 152, cy: 191, rx: 11.5, ry: 5.8, fill: url('blush') })));
    }
    if (exp.blushLines) {
      const marks = [];
      for (let index = 0; index < 3; index += 1) {
        const shift = index * 3.4;
        marks.push(h('path', { key: `bl-${index}`, d: `M${71 + shift} ${194.1 - index * 1.3} l2.1 -3.4`, stroke: '#ee7c98', strokeWidth: 1.0, strokeLinecap: 'round', opacity: 0.7 }));
        marks.push(h('path', { key: `br-${index}`, d: `M${148 + shift} ${190.2 - index * 1.2} l2.1 -3.3`, stroke: '#ee7c98', strokeWidth: 1.0, strokeLinecap: 'round', opacity: 0.7 }));
      }
      nodes.push(h('g', { key: 'blushLines', className: 'jj-mix-blush-lines' }, marks));
    }
    if (exp.hearts) {
      nodes.push(h('g', { key: 'hearts', className: 'jj-mix-hearts' },
        h('path', { d: heartD(82, 178.4, 4.7), fill: '#ff7da4', stroke: '#fff2f7', strokeWidth: 1.1 }),
        h('path', { d: heartD(142.5, 179.8, 5.2), fill: '#ff7da4', stroke: '#fff2f7', strokeWidth: 1.1 }),
        h('path', { d: heartD(176, 128, 3.7), fill: '#ff8fb0', opacity: 0.92 }),
        h('path', { d: heartD(193, 111, 2.7), fill: '#ffacc2', opacity: 0.86 })));
    }
    if (exp.sparkles) {
      nodes.push(h('g', { key: 'sparkles', className: 'jj-mix-sparkles' },
        h('path', { d: starD(68, 156, 4.1), fill: '#ffe7a0', stroke: '#fff7d8', strokeWidth: 0.8 }),
        h('path', { d: starD(160, 151, 3.2), fill: '#fff0b8', stroke: '#fffbe8', strokeWidth: 0.7 }),
        h('path', { d: starD(93, 143, 2.2), fill: '#fff4c7', opacity: 0.9 }),
        h('path', { d: starD(172, 165, 1.9), fill: '#ffeec0', opacity: 0.9 })));
    }
    if (exp.tears) {
      nodes.push(h('g', { key: 'tears', className: 'jj-mix-tears' },
        h('path', { d: tearD(75.5, 198.0, 2.4), fill: '#b9e6ff', stroke: '#8cc7ee', strokeWidth: 0.5 }),
        h('path', { d: tearD(153, 197.5, 2.7), fill: '#b9e6ff', stroke: '#8cc7ee', strokeWidth: 0.5 }),
        h('circle', { cx: 74.8, cy: 201.4, r: 0.55, fill: '#f5fdff', opacity: 0.9 }),
        h('circle', { cx: 152.2, cy: 201.1, r: 0.6, fill: '#f5fdff', opacity: 0.9 })));
    }
    if (exp.anger) {
      nodes.push(h('g', { key: 'anger', className: 'jj-mix-anger', transform: 'translate(161 140) rotate(8)' },
        h('path', { d: 'M-4 -4 Q-1 -1 -4 3', fill: 'none', stroke: '#e75e7b', strokeWidth: 1.45, strokeLinecap: 'round' }),
        h('path', { d: 'M4 -4 Q1 -1 4 3', fill: 'none', stroke: '#e75e7b', strokeWidth: 1.45, strokeLinecap: 'round' }),
        h('path', { d: 'M-4 5 Q-1 8 3 5', fill: 'none', stroke: '#e75e7b', strokeWidth: 1.45, strokeLinecap: 'round' }),
        h('path', { d: 'M4 5 Q1 8 -3 5', fill: 'none', stroke: '#e75e7b', strokeWidth: 1.45, strokeLinecap: 'round' })));
    }
    if (exp.thoughtDots) {
      nodes.push(h('g', { key: 'thoughtDots', className: 'jj-mix-thoughts' },
        h('circle', { cx: 169, cy: 124, r: 2.1, fill: '#f7fcff', stroke: '#9fbcdc', strokeWidth: 0.6, opacity: 0.96 }),
        h('circle', { cx: 180.5, cy: 115, r: 2.8, fill: '#f7fcff', stroke: '#9fbcdc', strokeWidth: 0.6, opacity: 0.96 }),
        h('circle', { cx: 193.5, cy: 104, r: 3.5, fill: '#f7fcff', stroke: '#9fbcdc', strokeWidth: 0.6, opacity: 0.96 })));
    }
    if (exp.questionMark) {
      nodes.push(h('g', { key: 'questionMark', className: 'jj-mix-question' },
        h('ellipse', { cx: 217, cy: 81, rx: 15.5, ry: 14.5, fill: '#eef7ff', stroke: '#86a9dc', strokeWidth: 1.1, opacity: 0.97 }),
        h('path', {
          d: 'M211.5 75.2 C211.5 69.4 215.4 66.8 220.2 67.2 C226.4 67.8 228.8 74.2 224.8 78.0 C222.2 80.5 219.7 81.9 219.7 85.4',
          fill: 'none',
          stroke: '#4f6ec2',
          strokeWidth: 3.1,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('circle', { cx: 219.7, cy: 91, r: 2.1, fill: '#4f6ec2' })));
    }
    return nodes;
  }

  const eyeKey = blink ? 'closed' : exp.eyes;
  const eyeImage = eyeKey === 'closed' ? JJ_MIX_EYES_CLOSED_IMAGE : null;

  const defs = [];
  if (exp.blush > 0) {
    defs.push(h('radialGradient', {
      key: 'blush-gradient',
      id: id('blush'),
      cx: '50%',
      cy: '50%',
      r: '50%',
    },
    h('stop', { offset: '0%', stopColor: '#ff8ea3', stopOpacity: 0.92 }),
    h('stop', { offset: '45%', stopColor: '#ff8ea3', stopOpacity: 0.66 }),
    h('stop', { offset: '78%', stopColor: '#ff8ea3', stopOpacity: 0.2 }),
    h('stop', { offset: '100%', stopColor: '#ff8ea3', stopOpacity: 0 })));
  }
  if (dyed) {
    for (const group of dyeGroups) {
      defs.push(dyeFilter(group));
      defs.push(dyeMask(group));
    }
  }

  const layers = [];
  layers.push(h('g', {
    key: 'tail',
    className: 'jj-tail',
    style: { transformOrigin: '188.9px 298.3px', transformBox: 'view-box' },
  }, h('image', {
    href: JJ_MIX_TAIL_IMAGE,
    x: 0,
    y: 0,
    width: 320,
    height: 400,
    preserveAspectRatio: 'none',
  })));

  layers.push(h('image', {
    key: 'base',
    className: 'jj-mix-base',
    href: baseImage,
    x: 0,
    y: 0,
    width: 320,
    height: 400,
    preserveAspectRatio: 'none',
  }));

  if (dyed) {
    for (const group of dyeGroups) {
      layers.push(h('g', {
        key: `dye-${group.name}`,
        className: `jj-mix-dye jj-mix-dye--${group.name}`,
        mask: url(`${group.name}Mask`),
      }, h('image', {
        href: baseImage,
        x: 0,
        y: 0,
        width: 320,
        height: 400,
        preserveAspectRatio: 'none',
        filter: url(`${group.name}Dye`),
      })));
    }
  }

  if (eyeImage) {
    layers.push(h('image', {
      key: 'eyes',
      className: 'jj-mix-eyes',
      href: eyeImage,
      x: 0,
      y: 0,
      width: 320,
      height: 400,
      preserveAspectRatio: 'none',
    }));
  }
  if (eyeKey === 'closed') {
    layers.push(h('g', {
      key: 'closed-lids',
      className: 'jj-mix-closed-lids',
      fill: 'none',
      stroke: '#3f3142',
      strokeLinecap: 'round',
    },
    h('path', {
      d: 'M69.33 179.0 C75.33 170.67 88.0 170.0 93.33 179.0',
      strokeWidth: 2.15,
    }),
    h('path', {
      d: 'M122.67 180.0 C131.33 170.33 157.33 169.67 168.67 180.0',
      strokeWidth: 2.35,
    })));
  }

  layers.push(...extraLayers());
  layers.push(h('g', { key: 'mouth', className: 'jj-mix-mouth' }, mouth()));

  if (logoInfo.kind !== 'whale') {
    const size = 38;
    layers.push(h('g', { key: 'logo', className: 'jj-mix-logo' },
      h('g', {
        transform: `translate(${114.2 - size / 2} ${291.2 - size / 2}) scale(${size / 24})`,
      }, h(LogoGlyph, {
        logo: logoInfo.kind,
        size: 24,
        ink: palette.logoInk,
        accent: palette.bow,
        text: logoInfo.text,
      }))));
  }

  return h('svg', {
    viewBox: '0 0 320 400',
    className: 'jj-svg jj-mix',
    role: 'presentation',
    'aria-hidden': true,
    focusable: 'false',
    style: { overflow: 'visible' },
  },
  defs.length > 0 ? h('defs', { key: 'defs' }, defs) : null,
  layers);
}
