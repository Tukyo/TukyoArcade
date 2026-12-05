import hosekiConfig from "./hoseki.config.json";

/**
 * Hōseki's view of hoseki.config.json, the one file every Hōseki number lives in.
 * No values here, only names, types and what each one means.
 * Positions and speeds are in cells (one gem square = 1).
 */

/** How many gems wide the board is (board.columns). */
export const COLUMNS: number = hosekiConfig.board.columns;
/** How many gems tall the board is (board.rows). */
export const ROWS: number = hosekiConfig.board.rows;

/**
 * Levels: every level gives `moves` swaps to score its goal.
 * - goal: points needed on level 1. goalGrowth: each level needs this much more (1.35 = 35% more).
 * Points beyond a level's goal count toward the next one.
 */
export const LEVEL: Readonly<typeof hosekiConfig.level> = hosekiConfig.level;

/** Points per cleared gem, times the chain (the second clear of one move counts double, the third triple, …). */
export const GEM_POINTS: number = hosekiConfig.score.gem;

/**
 * How gems move.
 * - swapSpeed: cells per second for sliding (swaps, swaps back, reshuffles).
 * - gravity: how fast falling gems speed up (cells per second, per second).
 * - growSpeed: how fast a new special gem grows to full size (sizes per second).
 * - clearMs: how long matched gems take to burst before the gems above fall.
 */
export const MOTION: Readonly<typeof hosekiConfig.motion> = hosekiConfig.motion;

/** How long the player can wait before a possible swap is pointed out. */
export const HINT_MS: number = hosekiConfig.hint.afterMs;

/**
 * Eye candy.
 * - sparks: how many sparkles fly off each cleared gem; sparkSpeed (cells per second); sparkLifeMs: how long they last.
 * - popupMs: how long a score pop-up ("+60", "Chain ×2") floats; popupRise: how far it rises per second (cells).
 */
export const EFFECTS: Readonly<typeof hosekiConfig.effects> = hosekiConfig.effects;

/** The longest time one frame may move things by, so a hiccup (or switching tabs) can't jump the animations. */
export const MAX_STEP_MS: number = hosekiConfig.frame.maxStepMs;
