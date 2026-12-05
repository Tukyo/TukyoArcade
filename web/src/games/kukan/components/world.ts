import { ASTEROIDS, BULLETS, EFFECTS, FIELD, HYPERSPACE, LIVES, RESPAWN, SHIP, WAVES } from "../config";
import { burst, createStars, driftStars, exhaust, moveParticles } from "./effects";
import { pointsFor, spawnWave, split } from "./rocks";
import { hullAt, outlineAt, overlap, pathHits } from "./shapes";
import { newShip, shoot, steerShip } from "./ship";
import { distance, moveBody, wrapDelta } from "./space";

import type { Asteroid, Controls, Point, Round, Ship } from "../types";

/** A new game: wave 1, a fresh ship in the middle, a starry sky, LIVES.start ships. */
export function newRound(): Round {
    const round: Round = {
        ship: newShip(),
        bullets: [],
        asteroids: [],
        particles: [],
        stars: createStars(),
        wave: 1,
        waveTimer: undefined,
        score: 0,
        lives: LIVES.start,
        nextLife: LIVES.extraEvery,
        message: { text: "Wave 1", age: 0 },
        over: false,
    };
    spawnWave(round);
    return round;
}

/** ↓: the ship vanishes in a shimmer and reappears somewhere random, standing still. Then it has to cool down. */
export function hyperspace(round: Round): void {
    const ship = round.ship;
    if (round.over || !ship.alive || ship.hyperCooldown > 0) return;
    burst(round, ship, "spark", EFFECTS.particles, EFFECTS.particleSpeed * 0.6);
    ship.x = Math.random() * FIELD.width;
    ship.y = Math.random() * FIELD.height;
    ship.vx = 0;
    ship.vy = 0;
    ship.hyperCooldown = HYPERSPACE.cooldownMs / 1000;
    burst(round, ship, "spark", EFFECTS.particles, EFFECTS.particleSpeed * 0.6);
}

/**
 * Moves the game on by `seconds`. Stars, debris, rocks and shots always move (also after game over, so the last
 * explosion plays out). While playing: the ship flies by `controls` (firing while OK is held), shots break rocks,
 * a rock hitting an unshielded ship wrecks it, a lost ship comes back once the middle is clear, and a cleared wave
 * brings the next, bigger one.
 */
export function advance(round: Round, controls: Controls, seconds: number): void {
    const ship = round.ship;
    driftStars(round, seconds);
    moveParticles(round, seconds);
    if (round.message) {
        round.message.age += seconds;
        if (round.message.age * 1000 >= EFFECTS.messageMs) round.message = undefined;
    }
    for (const asteroid of round.asteroids) {
        moveBody(asteroid, seconds);
        asteroid.angle += asteroid.spin * seconds;
    }
    for (const bullet of round.bullets) {
        moveBody(bullet, seconds);
        bullet.life -= seconds;
    }
    round.bullets = round.bullets.filter((bullet) => bullet.life > 0);
    if (round.over) return;

    if (ship.alive) {
        steerShip(ship, controls, seconds);
        ship.shield = Math.max(0, ship.shield - seconds);
        ship.cooldown = Math.max(0, ship.cooldown - seconds);
        ship.hyperCooldown = Math.max(0, ship.hyperCooldown - seconds);
        if (ship.thrusting) exhaust(round, ship);
        // No shooting while shielded: a fresh ship can't fire from safety (and the OK that started the game doesn't fire a shot).
        if (controls.fire && ship.shield === 0 && ship.cooldown === 0 && round.bullets.length < BULLETS.max) {
            round.bullets.push(shoot(ship));
            ship.cooldown = BULLETS.cooldownMs / 1000;
        }
    } else {
        ship.respawn -= seconds;
        const middle = { x: FIELD.width / 2, y: FIELD.height / 2 };
        const clear: boolean = round.asteroids.every((asteroid) => distance(asteroid, middle) > RESPAWN.safeDistance + asteroid.radius);
        if (ship.respawn <= 0 && clear) round.ship = newShip();
    }

    // Shots: the whole line each one flew this frame against each rock's real outline (so a fast shot can't skip
    // through a small rock, and a shot through a dent misses). Rocks are placed next to the shot the short way round.
    for (const bullet of [...round.bullets]) {
        const from: Point = { x: bullet.x - bullet.vx * seconds, y: bullet.y - bullet.vy * seconds };
        const hit: Asteroid | undefined = round.asteroids.find((asteroid) => {
            const reach: number = asteroid.radius + Math.hypot(bullet.vx, bullet.vy) * seconds;
            if (distance(bullet, asteroid) > reach) return false;
            const at: Point = nearby(asteroid, bullet);
            return pathHits(outlineAt(asteroid, at.x, at.y), from, bullet);
        });
        if (!hit) continue;
        round.bullets.splice(round.bullets.indexOf(bullet), 1);
        destroy(round, hit);
    }

    // The ship (a new one, if it just came back): its real hull against each rock's real outline. Only rocks close
    // enough to possibly touch are checked exactly.
    const flying: Ship = round.ship;
    if (flying.alive && flying.shield === 0) {
        const hull: Point[] = hullAt(flying, flying.x, flying.y);
        const hit: Asteroid | undefined = round.asteroids.find((asteroid) => {
            if (distance(flying, asteroid) > asteroid.radius + SHIP.radius * SHIP.nose) return false;
            const at: Point = nearby(asteroid, flying);
            return overlap(hull, outlineAt(asteroid, at.x, at.y));
        });
        if (hit) {
            crash(round);
            destroy(round, hit);
        }
    }

    if (round.asteroids.length === 0 && !round.over) {
        round.waveTimer = (round.waveTimer ?? WAVES.delayMs / 1000) - seconds;
        if (round.waveTimer <= 0) {
            round.waveTimer = undefined;
            round.wave += 1;
            spawnWave(round);
            round.message = { text: `Wave ${round.wave}`, age: 0 };
        }
    }
}

/**
 * Where `asteroid` is as seen from `from`, the short way round: next to it, even if that's across an edge (a rock at
 * x 1590 seen from x 10 is at x -10). Collision checks place outlines here, so wrapping never hides a hit.
 */
function nearby(asteroid: Asteroid, from: Point): Point {
    return { x: from.x + wrapDelta(asteroid.x - from.x, FIELD.width), y: from.y + wrapDelta(asteroid.y - from.y, FIELD.height) };
}

/** A rock breaks: points (an extra ship every LIVES.extraEvery), a puff of dust, and maybe two smaller pieces. */
function destroy(round: Round, asteroid: Asteroid): void {
    round.asteroids.splice(round.asteroids.indexOf(asteroid), 1);
    round.score += pointsFor(asteroid);
    while (round.score >= round.nextLife) {
        round.nextLife += LIVES.extraEvery;
        if (round.lives < LIVES.max) {
            round.lives += 1;
            round.message = { text: "Extra ship!", age: 0 };
        }
    }
    // Bigger rocks throw more dust: EFFECTS.particles for a large one, fewer for the smaller sizes.
    const largest: number = ASTEROIDS.sizes[0]?.radius ?? asteroid.radius;
    burst(round, asteroid, "dust", Math.round(EFFECTS.particles * (asteroid.radius / largest)) + 4);
    split(round, asteroid);
}

/** The ship is wrecked: a fiery explosion, one ship less. With ships left, the next comes after RESPAWN.delayMs; else game over. */
function crash(round: Round): void {
    const ship = round.ship;
    burst(round, ship, "fire", EFFECTS.particles * 2, EFFECTS.particleSpeed * 1.3);
    burst(round, ship, "spark", EFFECTS.particles);
    ship.alive = false;
    ship.thrusting = false;
    ship.vx = 0;
    ship.vy = 0;
    ship.respawn = RESPAWN.delayMs / 1000;
    round.lives -= 1;
    if (round.lives <= 0) round.over = true;
}
