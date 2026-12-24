import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sources = [
  'src/copy.js',
  'src/core.js',
  'src/icons.js',
  'src/art.js',
  'src/whale3d.js',
  'src/whalegallery.js',
  'src/pet3d.js',
  'src/styles.js',
  'src/hooks.js',
  'src/settings.js',
  'src/pet.js',
  'src/index.js',
];

const parts = [];
for (const file of sources) {
  const text = await readFile(join(root, file), 'utf8');
  parts.push(`/* ===== ${file} ===== */\n${text.trim()}\n`);
}

/* three.js is vendored as a tree-shaken IIFE so the client stays offline and
 * needs no import map. The Q-version card, the classic five-view 3D set and
 * the newer twenty-image 3D set (five front poses plus fifteen rotation
 * frames) are embedded as WebP data URLs. */
const vendorThree = await readFile(join(root, 'src/vendor-three.min.js'), 'utf8');
const referenceImage = await readFile(join(root, 'src/assets/reference.webp'));
const referenceEyesClosed = await readFile(join(root, 'src/assets/reference-eyes-closed.webp'));
const whaleImages = {
  front: await readFile(join(root, 'src/assets/whale-front.webp')),
  frontUp: await readFile(join(root, 'src/assets/whale-front-up.webp')),
  right: await readFile(join(root, 'src/assets/whale-right.webp')),
  left: await readFile(join(root, 'src/assets/whale-left.webp')),
  back: await readFile(join(root, 'src/assets/whale-back.webp')),
};
/* Transparent closed-lid layer aligned to the Standard 3D front view. */
const whaleFrontEyesClosed = await readFile(join(root, 'src/assets/whale-front-eyes-closed.webp'));
/* Simple Mode blinks with a transparent closed-lid plane aligned to the same
 * 884x1200 artwork; the overlay is embedded like every other local asset. */
const referenceConst = `const JJ_REFERENCE_IMAGE = 'data:image/webp;base64,${referenceImage.toString('base64')}';\n`
  + `const JJ_REFERENCE_EYES_CLOSED_IMAGE = 'data:image/webp;base64,${referenceEyesClosed.toString('base64')}';\n`;
const whaleConst = [
  `const JJ_WHALE_FRONT_IMAGE = 'data:image/webp;base64,${whaleImages.front.toString('base64')}';\n`,
  `const JJ_WHALE_FRONT_UP_IMAGE = 'data:image/webp;base64,${whaleImages.frontUp.toString('base64')}';\n`,
  `const JJ_WHALE_RIGHT_IMAGE = 'data:image/webp;base64,${whaleImages.right.toString('base64')}';\n`,
  `const JJ_WHALE_LEFT_IMAGE = 'data:image/webp;base64,${whaleImages.left.toString('base64')}';\n`,
  `const JJ_WHALE_BACK_IMAGE = 'data:image/webp;base64,${whaleImages.back.toString('base64')}';\n`,
  `const JJ_WHALE_FRONT_EYES_CLOSED_IMAGE = 'data:image/webp;base64,${whaleFrontEyesClosed.toString('base64')}';\n`,
].join('');
/* Front/expression frames and rotation frames, in the same order as
 * JJ_GALLERY_FRONT_IDS and JJ_GALLERY_TURN_IDS in src/whalegallery.js. */
const galleryFrontFiles = ['title', 'smile', 'relaxed', 'open', 'excited'];
const galleryTurnFiles = Array.from({ length: 15 }, (_, index) => `turn-${String(index + 1).padStart(2, '0')}`);
const galleryImageUrl = (buffer) => `'data:image/webp;base64,${buffer.toString('base64')}'`;
const galleryFrontImages = await Promise.all(galleryFrontFiles.map(
  (name) => readFile(join(root, `src/assets/gallery-front-${name}.webp`)),
));
const galleryTurnImages = await Promise.all(galleryTurnFiles.map(
  (name) => readFile(join(root, `src/assets/gallery-${name}.webp`)),
));
/* Transparent closed-lid layer aligned to the resting Simulated 3D front. */
const galleryFrontTitleEyesClosed = await readFile(join(root, 'src/assets/gallery-front-title-eyes-closed.webp'));
const galleryConst = [
  `const JJ_GALLERY_FRONT_IMAGES = [${galleryFrontImages.map(galleryImageUrl).join(', ')}];\n`,
  `const JJ_GALLERY_TURN_IMAGES = [${galleryTurnImages.map(galleryImageUrl).join(', ')}];\n`,
  `const JJ_GALLERY_TITLE_IMAGE = JJ_GALLERY_FRONT_IMAGES[0];\n`,
  `const JJ_GALLERY_FRONT_TITLE_EYES_CLOSED_IMAGE = 'data:image/webp;base64,${galleryFrontTitleEyesClosed.toString('base64')}';\n`,
].join('');
/* Mix & Match layers: the main reference, the cleaned apron base, the
 * separated tail, the closed-lid patch, and the three outfit recolour masks.
 * All are 480x600 canvases aligned to the 320x400 stage. */
const mixFiles = {
  base: 'mix-base.webp',
  baseClean: 'mix-base-clean.webp',
  tail: 'mix-tail.webp',
  eyesClosed: 'mix-eyes-closed.webp',
  dressMask: 'mix-mask-dress.webp',
  bowMask: 'mix-mask-bow.webp',
  shoeMask: 'mix-mask-shoe.webp',
};
const mixImages = {};
for (const [key, file] of Object.entries(mixFiles)) {
  mixImages[key] = await readFile(join(root, 'src/assets', file));
}
const mixConst = [
  `const JJ_MIX_BASE_IMAGE = 'data:image/webp;base64,${mixImages.base.toString('base64')}';\n`,
  `const JJ_MIX_BASE_CLEAN_IMAGE = 'data:image/webp;base64,${mixImages.baseClean.toString('base64')}';\n`,
  `const JJ_MIX_TAIL_IMAGE = 'data:image/webp;base64,${mixImages.tail.toString('base64')}';\n`,
  `const JJ_MIX_EYES_CLOSED_IMAGE = 'data:image/webp;base64,${mixImages.eyesClosed.toString('base64')}';\n`,
  `const JJ_MIX_DRESS_MASK_IMAGE = 'data:image/webp;base64,${mixImages.dressMask.toString('base64')}';\n`,
  `const JJ_MIX_BOW_MASK_IMAGE = 'data:image/webp;base64,${mixImages.bowMask.toString('base64')}';\n`,
  `const JJ_MIX_SHOE_MASK_IMAGE = 'data:image/webp;base64,${mixImages.shoeMask.toString('base64')}';\n`,
].join('');

const header = `/* Generated by scripts/build.mjs — edit src/*.js and rebuild instead. */
window.__ModuleLoader__.load({
  id: '@kevin-forge/dsh-jingjing-pet',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
`;
const footer = `  },
});
`;

const output = header
  + `/* ===== src/vendor-three.min.js ===== */\n${vendorThree.trim()}\n`
  + referenceConst
  + whaleConst
  + galleryConst
  + mixConst
  + parts.join('\n')
  + footer;
await writeFile(join(root, 'client.js'), output, 'utf8');
console.log(`built client.js (${output.length} bytes, ${sources.length + 1} source parts incl. bundled three.js)`);
