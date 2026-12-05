import { AIM, BUBBLE, FIELD, FIELD_WIDTH, GUIDE, LAUNCHER, SHOT_SPEED } from "../config";
import { center, occupied } from "./grid";

import type { Body, BubbleColor, Grid, Point, Round, Shot } from "../types";

/** Where the launcher (and the loaded bubble) sits: bottom middle. */
export function launcherPoint(): Point {
    return { x: FIELD_WIDTH / 2, y: FIELD.height - LAUNCHER.bottom };
}

/**
 * Turns the launcher by `turn` (-1 left, 0 none, 1 right) for `seconds`. A turn starts gently (a tap nudges the aim) and
 * winds up while held; letting go stops it at once. It never points more than AIM.maxDegrees off straight up.
 */
export function turnLauncher(round: Round, turn: number, seconds: number): void {
    if (turn === 0) {
        round.turn = 0;
    } else {
        const sameWay: boolean = Math.sign(round.turn) === turn;
        const wanted: number = sameWay ? round.turn + turn * AIM.turnAcceleration * seconds : turn * AIM.turnSpeed * AIM.turnStart;
        round.turn = Math.max(-AIM.turnSpeed, Math.min(AIM.turnSpeed, wanted));
    }
    const limit: number = (AIM.maxDegrees * Math.PI) / 180;
    round.aim = Math.max(-limit, Math.min(limit, round.aim + round.turn * seconds));
}

/** A `color` bubble leaving the launcher the way it points. */
export function fire(round: Round, color: BubbleColor): Shot {
    const from: Point = launcherPoint();
    return { ...from, vx: Math.sin(round.aim) * SHOT_SPEED, vy: -Math.cos(round.aim) * SHOT_SPEED, color };
}

/**
 * Flies the shot for `seconds` in small steps (never more than half a bubble at a time, so it can't slip through a gap),
 * bouncing off the side walls. Returns true once it touches the ceiling or another bubble (it stops there).
 */
export function flyShot(round: Round, seconds: number): boolean {
    const shot: Shot | undefined = round.shot;
    if (!shot) return false;
    const steps: number = Math.max(1, Math.ceil((Math.hypot(shot.vx, shot.vy) * seconds) / (BUBBLE.radius / 2)));
    for (let step = 0; step < steps; step++) {
        move(shot, seconds / steps);
        if (touching(round.grid, round.ceiling, shot)) return true;
    }
    return false;
}

/** The aiming guide: dots along the path a shot would fly now (wall bounces included), until it would stop. */
export function guidePath(round: Round): Point[] {
    const from: Point = launcherPoint();
    const traveler: Body = { ...from, vx: Math.sin(round.aim), vy: -Math.cos(round.aim) };
    const stride: number = BUBBLE.radius / 2;
    const dots: Point[] = [];
    let next: number = GUIDE.dotSpacing;
    for (let travelled = 0; travelled < GUIDE.length; travelled += stride) {
        move(traveler, stride);
        if (touching(round.grid, round.ceiling, traveler)) break;
        if (travelled >= next) {
            dots.push({ x: traveler.x, y: traveler.y });
            next += GUIDE.dotSpacing;
        }
    }
    return dots;
}

/** Moves `body` by its velocity for `seconds`, bouncing off the side walls (mirrored, so no distance is lost). */
function move(body: Body, seconds: number): void {
    body.x += body.vx * seconds;
    body.y += body.vy * seconds;
    if (body.x < BUBBLE.radius) {
        body.x = BUBBLE.radius * 2 - body.x;
        body.vx = Math.abs(body.vx);
    }
    if (body.x > FIELD_WIDTH - BUBBLE.radius) {
        body.x = (FIELD_WIDTH - BUBBLE.radius) * 2 - body.x;
        body.vx = -Math.abs(body.vx);
    }
}

/** Whether a bubble at `point` touches the ceiling or comes within BUBBLE.stick bubble-widths of a bubble on the board. */
function touching(grid: Grid, ceiling: number, point: Point): boolean {
    if (point.y - BUBBLE.radius <= ceiling) return true;
    const reach: number = BUBBLE.radius * 2 * BUBBLE.stick;
    return occupied(grid).some((cell) => {
        const spot: Point = center(cell, ceiling);
        return Math.hypot(spot.x - point.x, spot.y - point.y) < reach;
    });
}
