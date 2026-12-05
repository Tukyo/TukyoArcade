import awaConfig from "./awa.config.json";

/**
 * Awa's view of awa.config.json, the one file every Awa number lives in.
 * No values of its own, only names, types and what each one means (plus the few sizes that follow directly from them).
 * Sizes and positions are in field units; draw.ts scales them to the screen. Speeds are field units per second.
 */

/** The field's height. Its width follows from the grid: GRID.columns bubbles side by side (FIELD_WIDTH). */
export const FIELD: Readonly<typeof awaConfig.field> = awaConfig.field;

/**
 * The bubble grid: a honeycomb (every other row is shifted half a bubble and holds one bubble less).
 * - columns: bubbles in a full row. rows: how many rows the grid can hold (the ceiling pushes them down).
 * - startRows: filled rows on level 1, rowsPerLevel more each level, never more than maxStartRows.
 */
export const GRID: Readonly<typeof awaConfig.grid> = awaConfig.grid;

/**
 * Bubbles.
 * - radius: a bubble's size.
 * - stick: a flying bubble sticks once it's this share of a bubble's width from another one (below 1 lets it squeeze
 *   a little into gaps, which feels fair).
 */
export const BUBBLE: Readonly<typeof awaConfig.bubble> = awaConfig.bubble;

/** Colors: `start` on level 1, one more every `levelsPerColor` levels, never more than `max` (6 exist). */
export const COLORS: Readonly<typeof awaConfig.colors> = awaConfig.colors;

/**
 * The launcher: its center sits `bottom` above the field's bottom edge. The danger line is `dangerLine` above the bottom:
 * a bubble reaching it ends the game.
 */
export const LAUNCHER: Readonly<typeof awaConfig.launcher> = awaConfig.launcher;

/**
 * Aiming: the launcher turns up to `maxDegrees` left or right of straight up. `turnSpeed` is its fastest turn (radians per
 * second); a turn starts at `turnStart` of that (a tap nudges) and winds up by `turnAcceleration` while held.
 */
export const AIM: Readonly<typeof awaConfig.aim> = awaConfig.aim;

/** A shot bubble's speed. */
export const SHOT_SPEED: number = awaConfig.shot.speed;

/** The aiming guide: dots along the shot's path (bounces included), up to `length` far, `dotSpacing` apart. */
export const GUIDE: Readonly<typeof awaConfig.guide> = awaConfig.guide;

/** The ceiling presses down one row every `shotsPerDrop` shots, one shot sooner each level, but never sooner than `minShotsPerDrop`. */
export const CEILING: Readonly<typeof awaConfig.ceiling> = awaConfig.ceiling;

/**
 * Points. pop: per popped bubble. drop: per falling bubble, times how many fall at once (so big drops pay off a lot).
 * clear: for clearing the board, times the level.
 */
export const SCORE: Readonly<typeof awaConfig.score> = awaConfig.score;

/**
 * Eye candy. popMs: how long a pop's ring lasts. dropGravity: how fast falling bubbles speed up. motes / moteSpeed:
 * the little background bubbles drifting up. messageMs: how long "Level 2" stays up.
 */
export const EFFECTS: Readonly<typeof awaConfig.effects> = awaConfig.effects;

/** The longest time one frame may move things by, so a hiccup (or switching tabs) can't jump the shot. */
export const MAX_STEP_MS: number = awaConfig.frame.maxStepMs;

/** The field's width: a full row of bubbles. */
export const FIELD_WIDTH: number = GRID.columns * BUBBLE.radius * 2;

/** How far apart rows are: honeycomb rows nest into each other, so less than a bubble's width (√3 × radius). */
export const ROW_HEIGHT: number = Math.sqrt(3) * BUBBLE.radius;
