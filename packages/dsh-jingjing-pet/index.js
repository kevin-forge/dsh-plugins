/**
 * Host half of the Jingjing companion bundle.
 *
 * Everything the user sees is owned by the browser module: the overlay, the
 * settings page, local persistence, and the pet's own mini audio synth. The
 * Host half deliberately stays empty so the bundle adds no routes, tools, or
 * extra processes.
 */
export const name = 'dsh-jingjing-pet';

export function apply() {}
