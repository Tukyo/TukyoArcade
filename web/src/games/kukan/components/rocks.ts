import { ASTEROIDS, FIELD, WAVES } from "../config";
import { between, distance } from "./space";

import type { Asteroid, Crater, Round } from "../types";

/**
 * A new rock of `size` (0 large, 1 medium, 2 small) at x, y, flying off in a random direction at its size's speed,
 * plus `vx`, `vy` (pieces of a split rock keep some of its momentum). Its outline, craters and tumble are random.
 */
export function newAsteroid(size: number, x: number, y: number, vx = 0, vy = 0): Asteroid {
    const kind = ASTEROIDS.sizes[size];
    if (!kind) throw new Error(`No rock size ${size} in kukan.config.json`);
    const heading: number = Math.random() * Math.PI * 2;
    const speed: number = between(kind.minSpeed, kind.maxSpeed);
    return {
        x,
        y,
        vx: vx + Math.cos(heading) * speed,
        vy: vy + Math.sin(heading) * speed,
        size,
        radius: kind.radius,
        angle: Math.random() * Math.PI * 2,
        spin: between(-ASTEROIDS.maxSpin, ASTEROIDS.maxSpin),
        shape: Array.from({ length: ASTEROIDS.corners }, () => 1 - Math.random() * ASTEROIDS.roughness),
        craters: placeCraters(),
    };
}

/**
 * ASTEROIDS.craters craters at random spots (shares of the rock's radius) that never overlap: a spot that would touch an
 * earlier crater is skipped and another tried. Gives up after 100 tries, so a crowded rock just has fewer craters.
 */
function placeCraters(): Crater[] {
    const craters: Crater[] = [];
    for (let tries = 0; craters.length < ASTEROIDS.craters && tries < 100; tries++) {
        const crater: Crater = { x: between(-0.45, 0.45), y: between(-0.45, 0.45), radius: between(0.1, 0.22) };
        const free: boolean = craters.every((other) => Math.hypot(crater.x - other.x, crater.y - other.y) >= crater.radius + other.radius);
        if (free) craters.push(crater);
    }
    return craters;
}

/** Starts the round's current wave: its number of large rocks, each appearing somewhere at least WAVES.safeDistance from the ship. */
export function spawnWave(round: Round): void {
    const count: number = Math.min(WAVES.max, WAVES.first + (round.wave - 1) * WAVES.growth);
    for (let index = 0; index < count; index++) {
        let x: number = Math.random() * FIELD.width;
        let y: number = Math.random() * FIELD.height;
        while (distance({ x, y }, round.ship) < WAVES.safeDistance) {
            x = Math.random() * FIELD.width;
            y = Math.random() * FIELD.height;
        }
        round.asteroids.push(newAsteroid(0, x, y));
    }
}

/** A shot rock splits into two of the next size, flying apart and keeping half its momentum; the smallest just break. */
export function split(round: Round, asteroid: Asteroid): void {
    const next: number = asteroid.size + 1;
    if (!ASTEROIDS.sizes[next]) return;
    for (let piece = 0; piece < 2; piece++) {
        round.asteroids.push(newAsteroid(next, asteroid.x, asteroid.y, asteroid.vx * 0.5, asteroid.vy * 0.5));
    }
}

/** Points for breaking `asteroid` (smaller is worth more). */
export function pointsFor(asteroid: Asteroid): number {
    return ASTEROIDS.sizes[asteroid.size]?.points ?? 0;
}
