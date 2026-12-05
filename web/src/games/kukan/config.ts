import kukanConfig from "./kukan.config.json";

/**
 * Kūkan's view of kukan.config.json, the one file every Kūkan number lives in.
 * No values here, only names, types and what each one means.
 * Sizes and positions are in field units (the field is FIELD.width × FIELD.height and wraps around at every edge);
 * draw.ts scales them to the screen. Speeds are field units per second, angles radians.
 */

/** The playing field's size in field units (16:9, the whole screen). */
export const FIELD: Readonly<typeof kukanConfig.field> = kukanConfig.field;

/**
 * The ship.
 * - radius: its size. Its hull (drawn, and what rocks hit) is an arrowhead: the nose `nose` × radius ahead (shots leave
 *   from there), the wing tips `wing` × radius out to the sides at the back, the tail notch `notch` × radius behind the middle.
 * - thrust: how fast ↑ speeds it up (per second). maxSpeed: its top speed.
 * - drag: how quickly it coasts to a stop (higher = stops sooner; 0 would drift forever).
 * - turnSpeed: its fastest turn (radians per second). turnStart: a turn starts at this share of it (a tap nudges);
 *   turnAcceleration: holding winds it up to full speed this fast. Letting go stops the turn at once.
 */
export const SHIP: Readonly<typeof kukanConfig.ship> = kukanConfig.ship;

/** Shots: speed (on top of the ship's own), how long one flies, time between shots while OK is held, most on screen at once. */
export const BULLETS: Readonly<typeof kukanConfig.bullets> = kukanConfig.bullets;

/**
 * Rocks.
 * - sizes: large, medium, small (each: radius, speed range, points). A shot rock splits into two of the next size;
 *   small ones just break.
 * - maxSpin: fastest tumble (radians per second, either way).
 * - corners / roughness: the outline's corner count, and how deep its dents go (share of the radius).
 * - craters: how many craters each rock has.
 */
export const ASTEROIDS: Readonly<typeof kukanConfig.asteroids> = kukanConfig.asteroids;

/**
 * Waves: `first` large rocks in wave 1, `growth` more each wave, never more than `max`. After a cleared wave the next
 * starts `delayMs` later. New rocks appear at least `safeDistance` from the ship.
 */
export const WAVES: Readonly<typeof kukanConfig.waves> = kukanConfig.waves;

/** Ships: `start` at the beginning, one more every `extraEvery` points, never more than `max`. */
export const LIVES: Readonly<typeof kukanConfig.lives> = kukanConfig.lives;

/**
 * After a crash: a new ship comes `delayMs` later, once no rock is within `safeDistance` of the middle, and can't be
 * hurt for `shieldMs` (it blinks). It can't shoot while shielded either. Every game starts with a shielded ship too.
 */
export const RESPAWN: Readonly<typeof kukanConfig.respawn> = kukanConfig.respawn;

/** Hyperspace (↓): jumps the ship somewhere random; then it has to wait `cooldownMs` before jumping again. */
export const HYPERSPACE: Readonly<typeof kukanConfig.hyperspace> = kukanConfig.hyperspace;

/**
 * Eye candy.
 * - particles / particleSpeed / particleLifeMs: debris from explosions (how many, how fast, how long they glow).
 * - exhaustSpeed / exhaustLifeMs: the sparks behind a thrusting ship.
 * - stars: how many in the background. starDrift: how much they slide against the ship's movement (deeper stars less).
 * - messageMs: how long "Wave 2" or "Extra ship!" stays up.
 */
export const EFFECTS: Readonly<typeof kukanConfig.effects> = kukanConfig.effects;

/** The longest time one frame may move things by, so a hiccup (or switching tabs) can't jump everything. */
export const MAX_STEP_MS: number = kukanConfig.frame.maxStepMs;
