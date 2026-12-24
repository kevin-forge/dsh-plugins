/* Five-view 3D character helpers.
 *
 * The supplied front / side / back illustrations are rendered as camera-facing
 * planes in a Three.js scene. Turning the character resolves the matching view
 * from the four canonical angles, with a short blend at the boundaries. This
 * keeps the original illustration fidelity while still giving the pet a real
 * 3D camera, perspective, depth and pointer parallax. */

const JJ_WHALE_VIEW_IDS = ['front', 'right', 'back', 'left'];
const JJ_WHALE_ASPECT = 660 / 800;
const JJ_WHALE_FOV = 18;
const JJ_WHALE_TURN_PERIOD = 26;
const JJ_WHALE_TURN_START = 19;
const JJ_WHALE_TURN_END = 24.2;
const JJ_WHALE_VIEW_BLEND = 0.08;

function jjWhaleClamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function jjWhaleSmooth(value) {
  const t = jjWhaleClamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

/* A slow continuous sway plus one full turn every 26 seconds. */
function jjWhaleIdleTurn(elapsed) {
  const period = JJ_WHALE_TURN_PERIOD;
  const phase = ((elapsed % period) + period) % period;
  if (phase <= JJ_WHALE_TURN_START || phase >= JJ_WHALE_TURN_END) return 0;
  const progress = (phase - JJ_WHALE_TURN_START) / (JJ_WHALE_TURN_END - JJ_WHALE_TURN_START);
  return Math.PI * 2 * jjWhaleSmooth(progress);
}

/* Returns per-view opacity weights in JJ_WHALE_VIEW_IDS order. Views are
 * centred at 0, 90, 180 and 270 degrees. The blend is intentionally narrow so
 * the character stays crisp for most of a turn and only dissolves briefly at
 * the midpoints between two supplied illustrations. */
function jjWhaleViewWeights(yaw) {
  const twoPi = Math.PI * 2;
  const step = Math.PI / 2;
  const angle = ((Number.isFinite(yaw) ? yaw : 0) % twoPi + twoPi) % twoPi;
  const position = angle / step;
  const base = Math.min(3, Math.floor(position));
  const fraction = position - base;
  const next = (base + 1) % 4;
  const weights = [0, 0, 0, 0];
  const edge = JJ_WHALE_VIEW_BLEND;
  if (fraction <= 0.5 - edge) {
    weights[base] = 1;
  } else if (fraction >= 0.5 + edge) {
    weights[next] = 1;
  } else {
    const mix = jjWhaleSmooth((fraction - (0.5 - edge)) / (2 * edge));
    weights[base] = 1 - mix;
    weights[next] = mix;
  }
  return weights;
}
