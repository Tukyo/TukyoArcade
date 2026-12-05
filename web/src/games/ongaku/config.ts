import ongakuConfig from "./ongaku.config.json";

/**
 * Ongaku's view of ongaku.config.json, the one file every Ongaku number lives in.
 * No values here, only names, types and what each one means.
 * Sizes and positions are in field units (the play field is FIELD.width × FIELD.height, the whole screen).
 */

/** The play field's size in field units (16:9, the whole screen). */
export const FIELD: Readonly<typeof ongakuConfig.field> = ongakuConfig.field;

/**
 * The lanes (← ↓ ↑ →, left to right).
 * - count: how many (the charting script spreads notes over this many; the game has one arrow per lane, see lanes.ts).
 * - width / gap: a lane's width and the space between lanes. hitLine: how far down the hit line is.
 * - noteSize: how big a note's arrow is.
 */
export const LANES: Readonly<typeof ongakuConfig.lanes> = ongakuConfig.lanes;

/**
 * The difficulties, easiest first: the names of charting.levels. The rules that make each one (which note values it
 * keeps, how far apart notes must be, when a note becomes a hold) are only used by `npm run ongaku` (scripts/ongaku.ts),
 * which writes every song's build/chart.json; the game just reads those.
 */
export const DIFFICULTIES: string[] = ongakuConfig.charting.levels.map((level) => level.name);

/** Notes fall at `speed` field units per second. A song starts `leadInMs` after you pick it, so the first notes can fall in. */
export const SCROLL: Readonly<typeof ongakuConfig.scroll> = ongakuConfig.scroll;

/**
 * Timing windows: a press this close (ms, early or late) to a note is Perfect / Great / Good; later than goodMs is a
 * Miss. holdGraceMs: letting go of a hold note this close to its end still counts as holding it to the end.
 */
export const TIMING: Readonly<typeof ongakuConfig.timing> = ongakuConfig.timing;

/** Points per Perfect / Great / Good, and per hold note held to the end. */
export const SCORE: Readonly<typeof ongakuConfig.score> = ongakuConfig.score;

/** How much each judgment counts toward accuracy (1 = full). A Miss counts 0. */
export const ACCURACY: Readonly<typeof ongakuConfig.accuracy> = ongakuConfig.accuracy;

/** Grades: the first whose `min` accuracy (%) is reached. */
export const GRADES: Readonly<typeof ongakuConfig.grades> = ongakuConfig.grades;

/**
 * Calibration: a click track at `bpm` for `beats` beats; the first `skip` beats don't count (time to find the beat).
 * clickHz / clickMs: the click's pitch and length.
 */
export const CALIBRATION: Readonly<typeof ongakuConfig.calibration> = ongakuConfig.calibration;

/** How long after the last note (or the end of the audio, whichever is later) the results come up. */
export const ENDING_MS: number = ongakuConfig.ending.afterMs;

/** How long a lane's hit flash lasts, and how long the judgment word ("Perfect") stays up. */
export const EFFECTS: Readonly<typeof ongakuConfig.effects> = ongakuConfig.effects;

/** The name Ongaku's saves (best scores, calibration) are kept under on the device. */
export const SAVES_KEY: string = ongakuConfig.saves.key;
