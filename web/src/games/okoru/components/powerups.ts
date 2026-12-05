import { BALL, FIELD, POWERUPS } from "../config";
import { aim, angleOf } from "./ball";
import { overlaps } from "./math";
import { paddleRect } from "./paddle";

import type { Ball, Brick, Capsule, PowerInfo, PowerKind, Rect, Round, TimedPower } from "../types";

/** Every power-up's name (side panel) and the letter on its capsule. Capsule colors are --okoru-power-<kind> in styles/root.css. */
export const POWERS: Record<PowerKind, PowerInfo> = {
    expand: { name: "Wide", letter: "W" },
    multi: { name: "Multi", letter: "M" },
    slow: { name: "Slow", letter: "S" },
    laser: { name: "Laser", letter: "L" },
    catch: { name: "Catch", letter: "C" },
    fire: { name: "Fire", letter: "F" },
    life: { name: "Life", letter: "+" },
};

/** The power-ups that last POWERUPS.durationMs, in the order the side panel lists them. */
export const TIMED: TimedPower[] = ["expand", "slow", "laser", "catch", "fire"];

/** No timed power-up running. */
export function noEffects(): Record<TimedPower, number> {
    return { expand: 0, slow: 0, laser: 0, catch: 0, fire: 0 };
}

/** Maybe (POWERUPS.chance) drops a capsule from where `brick` was, of a kind picked by POWERUPS.weights. */
export function maybeDrop(round: Round, brick: Brick): void {
    if (Math.random() >= POWERUPS.chance) return;
    round.capsules.push({ x: brick.x + brick.width / 2, y: brick.y + brick.height / 2, kind: pickKind() });
}

/** Capsules fall; one the paddle touches starts its power-up, one that reaches the bottom is gone. */
export function moveCapsules(round: Round, seconds: number): void {
    const paddle: Rect = paddleRect(round);
    for (const capsule of [...round.capsules]) {
        capsule.y += POWERUPS.fallSpeed * seconds;
        const rect: Rect = capsuleRect(capsule);
        const caught: boolean = overlaps(rect, paddle);
        if (caught) collect(round, capsule.kind);
        if (caught || rect.y > FIELD.height) round.capsules.splice(round.capsules.indexOf(capsule), 1);
    }
}

/** Counts every timed power-up down; at 0 it's off. */
export function tickEffects(round: Round, seconds: number): void {
    for (const kind of TIMED) round.effects[kind] = Math.max(0, round.effects[kind] - seconds);
}

/** A capsule as a rectangle (it's centered on its x, y). */
export function capsuleRect(capsule: Capsule): Rect {
    return {
        x: capsule.x - POWERUPS.width / 2,
        y: capsule.y - POWERUPS.height / 2,
        width: POWERUPS.width,
        height: POWERUPS.height,
    };
}

/** Starts a caught power-up: Multi and Life act right away, the others run for POWERUPS.durationMs (catching one again restarts its time). */
function collect(round: Round, kind: PowerKind): void {
    if (kind === "multi") {
        split(round);
    } else if (kind === "life") {
        round.lives = Math.min(POWERUPS.maxLives, round.lives + 1);
    } else {
        round.effects[kind] = POWERUPS.durationMs / 1000;
    }
}

/**
 * Multi: two more balls. They copy a flying ball and leave multiSpreadDegrees left and right of its direction; if every
 * ball is resting on the paddle, the new ones rest next to it.
 */
function split(round: Round): void {
    const source: Ball | undefined = round.balls.find((ball) => !ball.stuck) ?? round.balls[0];
    if (!source) return;
    for (const side of [-1, 1]) {
        const ball: Ball = { ...source, trail: [] };
        if (source.stuck) {
            ball.offset = source.offset + side * BALL.radius * 3;
        } else {
            aim(ball, round.speed, angleOf(source) + side * POWERUPS.multiSpreadDegrees);
        }
        round.balls.push(ball);
    }
}

/** A random kind, each as likely as its weight in POWERUPS.weights. */
function pickKind(): PowerKind {
    const entries = Object.entries(POWERUPS.weights) as [PowerKind, number][];
    let roll: number = Math.random() * entries.reduce((sum, [, weight]) => sum + weight, 0);
    for (const [kind, weight] of entries) {
        roll -= weight;
        if (roll < 0) return kind;
    }
    // Only reached through rounding at the very top end of the roll.
    return entries[entries.length - 1]?.[0] ?? "expand";
}
