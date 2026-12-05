import { BALL } from "../config";

import type { Ball } from "../types";

/** A new ball resting on the paddle, `offset` from its middle (paddle.ts puts it in place). */
export function restingBall(offset: number): Ball {
    return { x: 0, y: 0, vx: 0, vy: 0, stuck: true, offset, trail: [] };
}

/** Points `ball` `degrees` away from straight up (negative = left), at `speed`. */
export function aim(ball: Ball, speed: number, degrees: number): void {
    const radians: number = (degrees * Math.PI) / 180;
    ball.vx = speed * Math.sin(radians);
    ball.vy = -speed * Math.cos(radians);
    keepSteep(ball);
}

/** How far `ball`'s direction is from straight up, in degrees (negative = left). */
export function angleOf(ball: Ball): number {
    return (Math.atan2(ball.vx, -ball.vy) * 180) / Math.PI;
}

/** Keeps the ball's direction but changes how fast it goes. */
export function setSpeed(ball: Ball, speed: number): void {
    const current: number = Math.hypot(ball.vx, ball.vy);
    if (current === 0) return;
    ball.vx = (ball.vx / current) * speed;
    ball.vy = (ball.vy / current) * speed;
}

/**
 * Never lets the ball fly too flat: at least BALL.minVerticalShare of its speed goes up or down. Without this, a ball
 * at a shallow angle bounces wall to wall for ages without coming down.
 */
export function keepSteep(ball: Ball): void {
    const speed: number = Math.hypot(ball.vx, ball.vy);
    const minVertical: number = speed * BALL.minVerticalShare;
    if (speed === 0 || Math.abs(ball.vy) >= minVertical) return;
    ball.vy = (ball.vy < 0 ? -1 : 1) * minVertical;
    ball.vx = (ball.vx < 0 ? -1 : 1) * Math.sqrt(speed ** 2 - minVertical ** 2);
}

/** A random serve slant: between serveMinDegrees and serveMaxDegrees, left or right. */
export function serveDegrees(): number {
    const side: number = Math.random() < 0.5 ? -1 : 1;
    return side * (BALL.serveMinDegrees + Math.random() * (BALL.serveMaxDegrees - BALL.serveMinDegrees));
}
