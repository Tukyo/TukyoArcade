import hebiConfig from "./hebi.config.json";

/**
 * Hebi's view of hebi.config.json, the one file every Hebi number lives in.
 * No values here, only names, types and what each one means.
 */

/** How many squares wide the board is (board.columns). */
export const COLUMNS: number = hebiConfig.board.columns;
/** How many squares tall the board is (board.rows). */
export const ROWS: number = hebiConfig.board.rows;

/**
 * How long the snake waits between steps.
 * - startMs: at the start.
 * - speedUp: each food eaten multiplies the wait by this (0.97 = 3% faster per food).
 * - minMs: never faster than this, however long the snake gets.
 */
export const STEP: Readonly<typeof hebiConfig.step> = hebiConfig.step;

/** How many squares long the snake is at the start. */
export const START_LENGTH: number = hebiConfig.start.length;

/** How many turns can wait for the next steps, so two quick presses between steps (e.g. up, then left) both count. */
export const TURN_QUEUE: number = hebiConfig.turns.queue;

/** Points per food eaten. */
export const FOOD_POINTS: number = hebiConfig.score.food;
