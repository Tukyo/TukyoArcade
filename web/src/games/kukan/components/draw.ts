import "../styles/field.css";

import { prepareCanvas } from "../../../shared/ui/canvas";
import { element } from "../../../shared/ui/element";
import { EFFECTS, FIELD, SHIP } from "../config";
import { hullCorners, outlineAt } from "./shapes";

import type { Asteroid, Round, Ship } from "../types";

/** The field's canvas, added to `parent` and shaped like the field (16:9, the whole screen). `parent` must be on the page. */
export function createFieldCanvas(parent: HTMLElement): HTMLCanvasElement {
    const canvas = element("canvas", "kukan-field");
    parent.append(canvas);
    prepareCanvas(canvas, FIELD.width, FIELD.height);
    return canvas;
}

/**
 * Paints deep space: a midnight-blue void with two soft nebulae, twinkling stars, shaded cratered rocks, amber shot
 * streaks, debris, the ship (with its thruster flame; blinking with a shield ring while shielded) and the wave message.
 * Anything crossing an edge is drawn on both sides, so the field wraps seamlessly. Drawn in field units; one scale
 * turns them into canvas pixels. `now` (ms) drives twinkling, blinking and the flame's flicker. Colors from styles/root.css.
 */
export function drawField(canvas: HTMLCanvasElement, round: Round, now: number): void {
    const context: CanvasRenderingContext2D | null = canvas.getContext("2d");
    if (!context) return;

    const style: CSSStyleDeclaration = getComputedStyle(canvas);
    const token = (name: string): string => style.getPropertyValue(name).trim();
    const amount = (name: string): number => Number(token(name));
    const scale: number = canvas.width / FIELD.width;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const glow: number = amount("--kukan-glow") * scale;

    /** Calls `paint` at x, y and, if the thing reaches across an edge, again on the other side(s). */
    const wrapped = (x: number, y: number, reach: number, paint: (x: number, y: number) => void): void => {
        for (const shiftX of [-FIELD.width, 0, FIELD.width]) {
            for (const shiftY of [-FIELD.height, 0, FIELD.height]) {
                const px: number = x + shiftX;
                const py: number = y + shiftY;
                if (px + reach < 0 || px - reach > FIELD.width || py + reach < 0 || py - reach > FIELD.height) continue;
                paint(px, py);
            }
        }
    };

    // The void, with two soft nebulae.
    const center = FIELD.width / 2;
    const middle = FIELD.height / 2;
    const space: CanvasGradient = context.createRadialGradient(center, middle, 0, center, middle, FIELD.width * 0.7);
    space.addColorStop(0, token("--kukan-space-center"));
    space.addColorStop(1, token("--kukan-space-edge"));
    context.fillStyle = space;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Nebula 1 up left, nebula 2 down right (positions as shares of the field).
    for (const [which, x, y] of [[1, 0.25, 0.3], [2, 0.75, 0.72]] as const) {
        const nebula: CanvasGradient = context.createRadialGradient(FIELD.width * x, FIELD.height * y, 0, FIELD.width * x, FIELD.height * y, FIELD.width * 0.35);
        nebula.addColorStop(0, token(`--kukan-nebula-${which}`));
        nebula.addColorStop(1, token("--kukan-nebula-fade"));
        context.fillStyle = nebula;
        context.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    // Stars: nearer ones bigger and brighter; each twinkles on its own beat.
    const starSize: number = amount("--kukan-star-size");
    const twinkle: number = amount("--kukan-twinkle-ms");
    context.fillStyle = token("--kukan-star");
    for (const star of round.stars) {
        context.globalAlpha = star.depth * (0.55 + 0.45 * Math.sin((now / twinkle) * Math.PI * 2 + star.phase));
        const size: number = starSize * (0.4 + star.depth * 0.6);
        context.fillRect(star.x - size / 2, star.y - size / 2, size, size);
    }
    context.globalAlpha = 1;

    for (const asteroid of round.asteroids) {
        wrapped(asteroid.x, asteroid.y, asteroid.radius, (x, y) => drawAsteroid(context, token, asteroid, x, y));
    }

    // Shots: short amber streaks, glowing.
    const streak: number = amount("--kukan-streak");
    context.strokeStyle = token("--kukan-bullet");
    context.shadowColor = token("--kukan-bullet");
    context.shadowBlur = glow;
    context.lineCap = "round";
    context.lineWidth = amount("--kukan-bullet-width");
    for (const bullet of round.bullets) {
        wrapped(bullet.x, bullet.y, Math.hypot(bullet.vx, bullet.vy) * streak, (x, y) => {
            context.beginPath();
            context.moveTo(x - bullet.vx * streak, y - bullet.vy * streak);
            context.lineTo(x, y);
            context.stroke();
        });
    }
    context.shadowBlur = 0;

    // Debris: fire glows and fades, dust and sparks fade.
    const particleSize: number = amount("--kukan-particle-size");
    for (const particle of round.particles) {
        const share: number = Math.max(0, particle.life / particle.maxLife);
        context.globalAlpha = share;
        context.fillStyle = token(`--kukan-${particle.kind}`);
        const size: number = particleSize * (0.4 + share * 0.6);
        context.fillRect(particle.x - size / 2, particle.y - size / 2, size, size);
    }
    context.globalAlpha = 1;

    // The ship, blinking while shielded.
    const ship: Ship = round.ship;
    const blinkOff: boolean = ship.shield > 0 && Math.floor(now / amount("--kukan-blink-ms")) % 2 === 1;
    if (ship.alive && !blinkOff) {
        wrapped(ship.x, ship.y, SHIP.radius * 3, (x, y) => drawShip(context, token, ship, x, y, glow));
    }

    // The wave message, fading out at the end.
    if (round.message) {
        const left: number = 1 - (round.message.age * 1000) / EFFECTS.messageMs;
        context.globalAlpha = Math.min(1, left * 3);
        context.fillStyle = token("--kukan-message");
        context.shadowColor = token("--kukan-message");
        context.shadowBlur = glow;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.font = `300 ${amount("--kukan-message-size")}px system-ui, sans-serif`;
        context.fillText(round.message.text, center, middle * 0.55);
        context.shadowBlur = 0;
        context.globalAlpha = 1;
    }
}

/**
 * A rock at x, y: its dented outline turned by its angle, shaded as if lit from the top left (the light stays put while
 * the rock tumbles), a dark edge, and craters that turn with it.
 */
function drawAsteroid(context: CanvasRenderingContext2D, token: (name: string) => string, asteroid: Asteroid, x: number, y: number): void {
    const radius: number = asteroid.radius;
    const cos: number = Math.cos(asteroid.angle);
    const sin: number = Math.sin(asteroid.angle);

    context.beginPath();
    for (const corner of outlineAt(asteroid, x, y)) context.lineTo(corner.x, corner.y);
    context.closePath();

    const light: CanvasGradient = context.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.1, x, y, radius * 1.1);
    light.addColorStop(0, token("--kukan-rock-light"));
    light.addColorStop(0.55, token("--kukan-rock"));
    light.addColorStop(1, token("--kukan-rock-dark"));
    context.fillStyle = light;
    context.fill();
    context.strokeStyle = token("--kukan-rock-edge");
    context.lineWidth = 2;
    context.stroke();

    context.fillStyle = token("--kukan-crater");
    for (const crater of asteroid.craters) {
        const cx: number = x + (crater.x * cos - crater.y * sin) * radius;
        const cy: number = y + (crater.x * sin + crater.y * cos) * radius;
        context.beginPath();
        context.arc(cx, cy, crater.radius * radius, 0, Math.PI * 2);
        context.fill();
    }
}

/**
 * The ship at x, y: a pale arrowhead hull with a notched tail, an amber cockpit glow, a flickering flame while
 * thrusting, and a faint shield ring while shielded. Drawn pointing right, then turned to the ship's angle.
 */
function drawShip(context: CanvasRenderingContext2D, token: (name: string) => string, ship: Ship, x: number, y: number, glow: number): void {
    const radius: number = SHIP.radius;
    context.save();
    context.translate(x, y);
    context.rotate(ship.angle);

    if (ship.thrusting) {
        const length: number = radius * (1 + Math.random() * 0.6);
        const flame: CanvasGradient = context.createLinearGradient(-radius * 0.5, 0, -radius * 0.5 - length, 0);
        flame.addColorStop(0, token("--kukan-flame-core"));
        flame.addColorStop(0.4, token("--kukan-flame"));
        flame.addColorStop(1, token("--kukan-flame-fade"));
        context.fillStyle = flame;
        context.beginPath();
        context.moveTo(-radius * 0.5, -radius * 0.38);
        context.lineTo(-radius * 0.5 - length, 0);
        context.lineTo(-radius * 0.5, radius * 0.38);
        context.closePath();
        context.fill();
    }

    context.beginPath();
    for (const corner of hullCorners()) context.lineTo(corner.x, corner.y);
    context.closePath();
    context.fillStyle = token("--kukan-hull");
    context.fill();
    context.strokeStyle = token("--kukan-hull-edge");
    context.lineWidth = 2;
    context.stroke();

    context.fillStyle = token("--kukan-cockpit");
    context.shadowColor = token("--kukan-cockpit");
    context.shadowBlur = glow;
    context.beginPath();
    context.ellipse(radius * 0.25, 0, radius * 0.32, radius * 0.17, 0, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;

    if (ship.shield > 0) {
        context.strokeStyle = token("--kukan-shield");
        context.globalAlpha = 0.5;
        context.lineWidth = 2;
        context.beginPath();
        context.arc(0, 0, radius * 1.7, 0, Math.PI * 2);
        context.stroke();
        context.globalAlpha = 1;
    }
    context.restore();
}
