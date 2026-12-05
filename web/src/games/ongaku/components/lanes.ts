import { FIELD, LANES } from "../config";

import type { Action } from "../../../shared/input/types";

/** Which arrow plays which lane, left to right: ← ↓ ↑ → (the order of LANES.pitches: C D E F). */
export const LANE_ACTIONS: Action[] = ["left", "down", "up", "right"];

/** Which way each lane's arrow points, as a turn from pointing up (radians). */
export const LANE_TURNS: number[] = [-Math.PI / 2, Math.PI, 0, Math.PI / 2];

/** The left edge of the four lanes together (they sit in the middle of the field). */
export function lanesLeft(): number {
    return (FIELD.width - (LANE_ACTIONS.length * LANES.width + (LANE_ACTIONS.length - 1) * LANES.gap)) / 2;
}

/** The middle of lane `lane` (0–3). */
export function laneX(lane: number): number {
    return lanesLeft() + lane * (LANES.width + LANES.gap) + LANES.width / 2;
}
