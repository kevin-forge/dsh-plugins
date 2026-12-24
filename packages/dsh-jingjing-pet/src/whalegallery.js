/* Helpers for the newer 3D image set.
 *
 * The gallery mode uses twenty supplied poses:
 *   - five front/expression frames for showing reactions and actions;
 *   - fifteen ordered rotation frames for a continuous counter-clockwise
 *     turn (front -> screen right -> back -> screen left -> front).
 *
 * The renderer crossfades between the supplied planes, so every switch is a
 * smooth opacity blend instead of a hard cut. The five expression frames are
 * the only non-turning poses; a dance or the periodic idle turn plays the full
 * fifteen-frame rotation. */

const JJ_GALLERY_ASPECT = 560 / 640;
const JJ_GALLERY_FOV = 18;

/* Front/expression frames, in build-array order. `title` is the resting front
 * face and `open` is the cute / Heart-flutter pose; their supplied sources
 * were exchanged together with the artwork files. */
const JJ_GALLERY_FRONT_IDS = ['title', 'smile', 'relaxed', 'open', 'excited'];
const JJ_GALLERY_FRONT_SOURCES = ['10', '6', '7', 'title', '115'];

/* Rotation frames, in counter-clockwise playback order. The IDs are stable
 * renderer keys; JJ_GALLERY_TURN_SOURCES documents which supplied image each
 * one came from (title/6/7/10/115 are the five front pictures). The last
 * four frames were re-ordered to 15 -> 14 -> 13 -> 12 and re-numbered
 * 12–15 so the turn stays continuous. */
const JJ_GALLERY_TURN_IDS = [
  'turn01', 'turn02', 'turn03', 'turn04', 'turn05', 'turn06', 'turn07', 'turn08',
  'turn09', 'turn10', 'turn11', 'turn12', 'turn13', 'turn14', 'turn15',
];
const JJ_GALLERY_TURN_SOURCES = [
  '1', '118', '110', '2', '4', '113', '103', '5',
  '114', '102', '105', '108', '3', '107', '112',
];
const JJ_GALLERY_TURN_COUNT = 15;
const JJ_GALLERY_TURN_PERIOD = 26;
const JJ_GALLERY_TURN_START = 19;
const JJ_GALLERY_TURN_END = 24.2;
/* The supplied frames after turn13 are cheerful front poses and read as extra
 * arm waving once the turn is done. The idle turn stops on turn13 (arms
 * raised) and settles back to the resting front face; the full fifteen-frame
 * set stays available for the dance spin. */
const JJ_GALLERY_IDLE_TURN_LAST = 12;

function jjGalleryClamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function jjGallerySmooth(value) {
  const t = jjGalleryClamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

/* One counter-clockwise turn every 26 seconds. */
function jjGalleryIdleTurn(elapsed) {
  const period = JJ_GALLERY_TURN_PERIOD;
  const phase = ((elapsed % period) + period) % period;
  if (phase <= JJ_GALLERY_TURN_START || phase >= JJ_GALLERY_TURN_END) return 0;
  const progress = (phase - JJ_GALLERY_TURN_START) / (JJ_GALLERY_TURN_END - JJ_GALLERY_TURN_START);
  return Math.PI * 2 * (JJ_GALLERY_IDLE_TURN_LAST / JJ_GALLERY_TURN_COUNT) * jjGallerySmooth(progress);
}

/* Return the base frame, the next frame and the blend between them for a turn
 * angle. Positive yaw advances through JJ_GALLERY_TURN_IDS, which by design
 * turns the pet counter-clockwise when seen from above (front, right, back,
 * left). The renderer keeps the base frame fully opaque and fades the next
 * frame in above it, so the pet stays solid instead of turning see-through
 * while two frames are mixed. */
function jjGalleryRotationLayers(yaw) {
  const twoPi = Math.PI * 2;
  const angle = ((Number.isFinite(yaw) ? yaw : 0) % twoPi + twoPi) % twoPi;
  const position = angle / twoPi * JJ_GALLERY_TURN_COUNT;
  const base = Math.floor(position) % JJ_GALLERY_TURN_COUNT;
  const next = (base + 1) % JJ_GALLERY_TURN_COUNT;
  const blend = position - Math.floor(position);
  return { base, next, blend };
}

/* Normalized crossfade weights, useful for tests and documentation. */
function jjGalleryRotationWeights(yaw) {
  const layers = jjGalleryRotationLayers(yaw);
  const weights = new Array(JJ_GALLERY_TURN_COUNT).fill(0);
  weights[layers.base] = 1 - layers.blend;
  weights[layers.next] += layers.blend;
  return weights;
}

/* Pick the front expression for actions. The five dedicated
 * front pictures are title (default), smile, relaxed, open and excited; every
 * non-turning state uses one of them. Dancing and the idle turn play the
 * fifteen-frame rotation itself instead. */
function jjGalleryFrontPose(action) {
  if (action === 'run') return 'excited';
  if (action === 'cute') return 'open';
  if (action === 'bounce') return 'excited';
  return 'title';
}
