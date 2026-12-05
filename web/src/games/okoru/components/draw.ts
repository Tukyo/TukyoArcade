import "../styles/field.css";

import { prepareCanvas } from "../../../shared/ui/canvas";
import { element } from "../../../shared/ui/element";
import { BALL, EFFECTS, FIELD, LASER } from "../config";
import { paddleRect } from "./paddle";
import { shotRect } from "./physics";
import { capsuleRect, POWERS } from "./powerups";

import type { Rect, Round } from "../types";

/** The field's canvas, added to `parent` and shaped like the field (FIELD.width : FIELD.height). `parent` must be on the page. */
export function createFieldCanvas(parent: HTMLElement): HTMLCanvasElement {
    const canvas = element("canvas", "okoru-field");
    parent.append(canvas);
    prepareCanvas(canvas, FIELD.width, FIELD.height);
    return canvas;
}

/**
 * Paints the field, neon-arcade style: a night-sky gradient with a faint neon grid, glassy bricks colored by row,
 * particles from broken bricks, falling power-up capsules, laser shots, the glowing paddle (green with Catch, with
 * cannons with Laser) and the balls with their motion trails (orange with Fire). Everything is drawn in field units;
 * one scale turns them into canvas pixels. Colors and sizes come from styles/root.css.
 */
export function drawField(canvas: HTMLCanvasElement, round: Round): void {
    const context: CanvasRenderingContext2D | null = canvas.getContext("2d");
    if (!context) return;

    const style: CSSStyleDeclaration = getComputedStyle(canvas);
    const token = (name: string): string => style.getPropertyValue(name).trim();
    const amount = (name: string): number => Number(token(name));
    const scale: number = canvas.width / FIELD.width;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    // Glow (shadowBlur) is measured in canvas pixels, not field units, so it's scaled by hand.
    const glow: number = amount("--okoru-glow") * scale;

    /** A filled rounded rectangle. */
    const block = (rect: Rect, fill: string, corner: number): void => {
        context.fillStyle = fill;
        context.beginPath();
        context.roundRect(rect.x, rect.y, rect.width, rect.height, corner);
        context.fill();
    };

    /** A filled circle. */
    const circle = (x: number, y: number, radius: number, fill: string): void => {
        context.fillStyle = fill;
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fill();
    };

    // The sky, with a faint neon grid over it.
    const sky: CanvasGradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, token("--okoru-sky-top"));
    sky.addColorStop(1, token("--okoru-sky-bottom"));
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    const spacing: number = amount("--okoru-grid-spacing");
    context.strokeStyle = token("--okoru-grid");
    context.lineWidth = amount("--okoru-grid-width");
    context.beginPath();
    for (let x = spacing; x < FIELD.width; x += spacing) {
        context.moveTo(x, 0);
        context.lineTo(x, FIELD.height);
    }
    for (let y = spacing; y < FIELD.height; y += spacing) {
        context.moveTo(0, y);
        context.lineTo(FIELD.width, y);
    }
    context.stroke();

    // Bricks: the row's neon color, with a glassy shine over the top part.
    const corner: number = amount("--okoru-radius");
    const shine: string = token("--okoru-brick-shine");
    for (const brick of round.bricks) {
        block(brick, token(`--okoru-row-${brick.row}`), corner);
        block({ ...brick, height: brick.height * 0.4 }, shine, corner);
    }

    // Particles: little squares in their brick's color, fading out.
    const particleSize: number = amount("--okoru-particle-size");
    const particleLife: number = EFFECTS.particleLifeMs / 1000;
    for (const particle of round.particles) {
        context.globalAlpha = Math.max(0, particle.life / particleLife);
        context.fillStyle = token(`--okoru-row-${particle.row}`);
        context.fillRect(particle.x - particleSize / 2, particle.y - particleSize / 2, particleSize, particleSize);
    }
    context.globalAlpha = 1;

    // Capsules: a pill in the power-up's color with its letter.
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (const capsule of round.capsules) {
        const rect: Rect = capsuleRect(capsule);
        context.shadowColor = token(`--okoru-power-${capsule.kind}`);
        context.shadowBlur = glow;
        block(rect, token(`--okoru-power-${capsule.kind}`), rect.height / 2);
        context.shadowBlur = 0;
        context.fillStyle = token("--okoru-capsule-text");
        context.font = `800 ${rect.height * 0.7}px system-ui, sans-serif`;
        context.fillText(POWERS[capsule.kind].letter, capsule.x, capsule.y + rect.height * 0.05);
    }

    // Laser shots.
    const laser: string = token("--okoru-laser");
    context.shadowColor = laser;
    context.shadowBlur = glow;
    for (const shot of round.shots) block(shotRect(shot), laser, LASER.width / 2);

    // The paddle: glowing; green while Catch is on; with a cannon at each end while Laser is on.
    const paddle: Rect = paddleRect(round);
    const paddleColor: string = round.effects.catch > 0 ? token("--okoru-catch") : token("--okoru-paddle");
    context.shadowColor = paddleColor;
    block(paddle, paddleColor, paddle.height / 2);
    if (round.effects.laser > 0) {
        context.shadowColor = laser;
        for (const x of [paddle.x + paddle.height, paddle.x + paddle.width - paddle.height]) {
            block({ x: x - LASER.width, y: paddle.y - paddle.height * 0.7, width: LASER.width * 2, height: paddle.height }, laser, LASER.width / 2);
        }
    }

    // The balls: a fading, shrinking trail behind each, then the ball itself (orange while Fire is on).
    const ballColor: string = round.effects.fire > 0 ? token("--okoru-fire") : token("--okoru-ball");
    for (const ball of round.balls) {
        context.shadowBlur = 0;
        ball.trail.forEach((point, index) => {
            const share: number = (index + 1) / (ball.trail.length + 1);
            context.globalAlpha = share * 0.45;
            circle(point.x, point.y, BALL.radius * (0.35 + 0.65 * share), ballColor);
        });
        context.globalAlpha = 1;
        context.shadowColor = ballColor;
        context.shadowBlur = glow;
        circle(ball.x, ball.y, BALL.radius, ballColor);
    }
    context.shadowBlur = 0;
}
