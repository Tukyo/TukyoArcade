import okoruConfig from "./okoru.config.json";

/**
 * Okoru's view of okoru.config.json, the one file every Okoru number lives in.
 * No values here, only names, types and what each one means.
 * Sizes and positions are in field units (the field is FIELD.width × FIELD.height); draw.ts scales them to the screen.
 * Speeds are field units per second.
 */

/** The playing field's size in field units (4:3). */
export const FIELD: Readonly<typeof okoruConfig.field> = okoruConfig.field;

/**
 * The wall of bricks.
 * - rows / columns: how many bricks (each row gets its own color, --okoru-row-0 and up in styles/root.css).
 * - height: one brick's height; the width follows from the columns.
 * - gap: space between bricks.
 * - top: space above the wall. side: space left and right of it.
 */
export const BRICKS: Readonly<typeof okoruConfig.bricks> = okoruConfig.bricks;

/**
 * The paddle.
 * - width / height: its normal size (Wide makes it wider).
 * - bottom: space between it and the bottom edge.
 * - speed: its top speed while left or right is held.
 * - acceleration: how quickly it gets up to speed and slows down again when let go (speed per second), so it has weight.
 * - spinDegrees: a paddle moving at top speed bends the ball this many degrees its way (half speed, half as much).
 */
export const PADDLE: Readonly<typeof okoruConfig.paddle> = okoruConfig.paddle;

/**
 * The ball.
 * - radius: its size.
 * - startSpeed: at level 1. levelSpeedUp: each level starts this much faster.
 * - speedUp: every brick hit multiplies the speed by this. maxSpeed: never faster than this.
 * - maxBounceDegrees: how far from straight up the paddle's very edge sends it (the middle sends it straight up).
 * - minVerticalShare: at least this share of its speed always goes up or down, so it never flies almost flat.
 * - serveMinDegrees / serveMaxDegrees: a serve from the paddle's middle leaves at a random slant between these, left or right.
 */
export const BALL: Readonly<typeof okoruConfig.ball> = okoruConfig.ball;

/** Balls per game. */
export const LIVES: number = okoruConfig.lives;

/** Points per brick, times the level. */
export const BRICK_POINTS: number = okoruConfig.score.brick;

/** The longest time one frame may move things by, so a hiccup (or switching tabs) can't fling the ball through bricks. */
export const MAX_STEP_MS: number = okoruConfig.frame.maxStepMs;

/**
 * Power-ups: capsules that fall from broken bricks; catch one with the paddle to use it.
 * - chance: how likely a broken brick drops one (0.18 = 18%).
 * - fallSpeed: how fast capsules fall. width / height: a capsule's size.
 * - durationMs: how long Wide, Slow, Laser, Catch and Fire last (Multi and Life act once).
 * - expandFactor: Wide makes the paddle this much wider. slowFactor: Slow runs the balls at this share of their speed.
 * - multiSpreadDegrees: Multi adds two balls, this many degrees left and right of the first one's direction.
 * - maxLives: Life never goes above this.
 * - weights: how often each kind drops compared to the others (3 is three times as common as 1).
 */
export const POWERUPS: Readonly<typeof okoruConfig.powerups> = okoruConfig.powerups;

/** Laser shots (while Laser is on, holding OK fires two at a time): speed, time between shots, and a shot's size. */
export const LASER: Readonly<typeof okoruConfig.laser> = okoruConfig.laser;

/**
 * Eye candy.
 * - particles: how many bits fly off a broken brick; particleSpeed / particleGravity: how fast they fly and fall;
 *   particleLifeMs: how long they take to fade out.
 * - trail: how many past positions the ball's motion trail shows.
 */
export const EFFECTS: Readonly<typeof okoruConfig.effects> = okoruConfig.effects;
