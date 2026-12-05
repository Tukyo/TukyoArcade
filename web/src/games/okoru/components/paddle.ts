import { BALL, FIELD, PADDLE, POWERUPS } from "../config";
import { clamp } from "./math";

import type { Rect, Round } from "../types";

/** The paddle's width right now: wider while Wide is on. */
export function paddleWidth(round: Round): number {
    return PADDLE.width * (round.effects.expand > 0 ? POWERUPS.expandFactor : 1);
}

/** The paddle as a rectangle (for bounces, catching capsules and drawing). */
export function paddleRect(round: Round): Rect {
    const width: number = paddleWidth(round);
    return {
        x: round.paddleX - width / 2,
        y: FIELD.height - PADDLE.bottom - PADDLE.height,
        width,
        height: PADDLE.height,
    };
}

/**
 * Slides the paddle with a bit of weight: it speeds up toward the held direction (`move`: -1 left, 0 none, 1 right) at
 * PADDLE.acceleration and slows down the same way when let go. Hitting a wall stops it dead.
 */
export function movePaddle(round: Round, seconds: number, move: number): void {
    const target: number = move * PADDLE.speed;
    const change: number = PADDLE.acceleration * seconds;
    round.paddleVelocity += clamp(target - round.paddleVelocity, -change, change);

    const half: number = paddleWidth(round) / 2;
    const wanted: number = round.paddleX + round.paddleVelocity * seconds;
    round.paddleX = clamp(wanted, half, FIELD.width - half);
    if (round.paddleX !== wanted) round.paddleVelocity = 0;
}

/** Keeps every resting ball on top of the paddle, where it sits on it (never past its ends). */
export function carryBalls(round: Round): void {
    const paddle: Rect = paddleRect(round);
    const reach: number = Math.max(0, paddle.width / 2 - BALL.radius);
    for (const ball of round.balls) {
        if (!ball.stuck) continue;
        ball.offset = clamp(ball.offset, -reach, reach);
        ball.x = round.paddleX + ball.offset;
        ball.y = paddle.y - BALL.radius;
    }
}
