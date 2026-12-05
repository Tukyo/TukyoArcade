import { EFFECTS, FIELD, SHIP } from "../config";
import { between, moveBody, wrap } from "./space";

import type { Body, ParticleKind, Round, Ship, Star } from "../types";

/** Debris flying out of `from` in every direction (`count` bits of `kind`, up to `speed` fast), drifting along with it. */
export function burst(round: Round, from: Body, kind: ParticleKind, count: number, speed: number = EFFECTS.particleSpeed): void {
    for (let index = 0; index < count; index++) {
        const angle: number = Math.random() * Math.PI * 2;
        const push: number = speed * between(0.3, 1);
        const life: number = (EFFECTS.particleLifeMs / 1000) * between(0.5, 1);
        round.particles.push({
            x: from.x,
            y: from.y,
            vx: from.vx * 0.5 + Math.cos(angle) * push,
            vy: from.vy * 0.5 + Math.sin(angle) * push,
            life,
            maxLife: life,
            kind,
        });
    }
}

/** One spark of exhaust out of the back of a thrusting ship, shooting backward with a little scatter. */
export function exhaust(round: Round, ship: Ship): void {
    const back: number = ship.angle + Math.PI + between(-0.35, 0.35);
    const tail: number = SHIP.radius * 0.7;
    const life: number = (EFFECTS.exhaustLifeMs / 1000) * between(0.6, 1);
    round.particles.push({
        x: ship.x - Math.cos(ship.angle) * tail,
        y: ship.y - Math.sin(ship.angle) * tail,
        vx: ship.vx + Math.cos(back) * EFFECTS.exhaustSpeed,
        vy: ship.vy + Math.sin(back) * EFFECTS.exhaustSpeed,
        life,
        maxLife: life,
        kind: "fire",
    });
}

/** Debris flies (wrapping like everything else) and fades; burnt-out bits are gone. */
export function moveParticles(round: Round, seconds: number): void {
    for (const particle of round.particles) {
        moveBody(particle, seconds);
        particle.life -= seconds;
    }
    round.particles = round.particles.filter((particle) => particle.life > 0);
}

/** A sky of EFFECTS.stars stars at random places and depths. */
export function createStars(): Star[] {
    return Array.from({ length: EFFECTS.stars }, () => ({
        x: Math.random() * FIELD.width,
        y: Math.random() * FIELD.height,
        depth: between(0.2, 1),
        phase: Math.random() * Math.PI * 2,
    }));
}

/** Stars slide slowly against the ship's movement (nearer stars more), so flying feels like flying. */
export function driftStars(round: Round, seconds: number): void {
    for (const star of round.stars) {
        star.x = wrap(star.x - round.ship.vx * EFFECTS.starDrift * star.depth * seconds, FIELD.width);
        star.y = wrap(star.y - round.ship.vy * EFFECTS.starDrift * star.depth * seconds, FIELD.height);
    }
}
