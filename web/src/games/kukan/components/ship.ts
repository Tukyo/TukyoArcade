import { BULLETS, FIELD, RESPAWN, SHIP } from "../config";
import { moveBody } from "./space";

import type { Bullet, Controls, Ship } from "../types";

/** A ship in the middle of the field, nose up, standing still, with a fresh shield. */
export function newShip(): Ship {
    return {
        x: FIELD.width / 2,
        y: FIELD.height / 2,
        vx: 0,
        vy: 0,
        angle: -Math.PI / 2,
        turn: 0,
        thrusting: false,
        alive: true,
        shield: RESPAWN.shieldMs / 1000,
        cooldown: 0,
        hyperCooldown: 0,
        respawn: 0,
    };
}

/**
 * Flies the ship for `seconds`. Turning starts gently (a tap nudges the aim) and winds up to full speed while held;
 * letting go stops it at once, so aiming feels exact. Thrust pushes along the nose; the ship keeps its momentum and only
 * slowly coasts down (drag), never faster than SHIP.maxSpeed.
 */
export function steerShip(ship: Ship, controls: Controls, seconds: number): void {
    if (controls.turn === 0) {
        ship.turn = 0;
    } else {
        const sameWay: boolean = Math.sign(ship.turn) === controls.turn;
        const wanted: number = sameWay
            ? ship.turn + controls.turn * SHIP.turnAcceleration * seconds
            : controls.turn * SHIP.turnSpeed * SHIP.turnStart;
        ship.turn = Math.max(-SHIP.turnSpeed, Math.min(SHIP.turnSpeed, wanted));
    }
    ship.angle += ship.turn * seconds;

    ship.thrusting = controls.thrust;
    if (ship.thrusting) {
        ship.vx += Math.cos(ship.angle) * SHIP.thrust * seconds;
        ship.vy += Math.sin(ship.angle) * SHIP.thrust * seconds;
    }
    const drag: number = Math.exp(-SHIP.drag * seconds);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed: number = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
        ship.vx *= SHIP.maxSpeed / speed;
        ship.vy *= SHIP.maxSpeed / speed;
    }
    moveBody(ship, seconds);
}

/** A shot from the ship's nose, flying where it points plus the ship's own speed (so shots never fall behind a fast ship). */
export function shoot(ship: Ship): Bullet {
    const nose: number = SHIP.radius * SHIP.nose;
    return {
        x: ship.x + Math.cos(ship.angle) * nose,
        y: ship.y + Math.sin(ship.angle) * nose,
        vx: ship.vx + Math.cos(ship.angle) * BULLETS.speed,
        vy: ship.vy + Math.sin(ship.angle) * BULLETS.speed,
        life: BULLETS.lifeMs / 1000,
    };
}
