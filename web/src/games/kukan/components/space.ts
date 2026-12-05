import { FIELD } from "../config";

import type { Body, Point } from "../types";

/** `value` wrapped into 0…size: off one edge means back in at the other. */
export function wrap(value: number, size: number): number {
    return ((value % size) + size) % size;
}

/** The shortest way across the wrapping field on one axis: a gap of 1590 on a 1600-wide field is really 10 the other way. */
export function wrapDelta(delta: number, size: number): number {
    return delta - size * Math.round(delta / size);
}

/** The distance between two points, the short way round (across an edge if that's closer). */
export function distance(a: Point, b: Point): number {
    return Math.hypot(wrapDelta(a.x - b.x, FIELD.width), wrapDelta(a.y - b.y, FIELD.height));
}

/** Moves `body` by its velocity for `seconds`, wrapping around the edges. */
export function moveBody(body: Body, seconds: number): void {
    body.x = wrap(body.x + body.vx * seconds, FIELD.width);
    body.y = wrap(body.y + body.vy * seconds, FIELD.height);
}

/** A random number between `min` and `max`. */
export function between(min: number, max: number): number {
    return min + Math.random() * (max - min);
}
