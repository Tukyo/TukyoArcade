import "../styles/field.css";

import { prepareCanvas } from "../../../shared/ui/canvas";
import { element } from "../../../shared/ui/element";
import { BUBBLE, EFFECTS, FIELD, FIELD_WIDTH } from "../config";
import { center, occupied, colorAt } from "./grid";
import { danger, dangerLine } from "./play";
import { guidePath, launcherPoint } from "./shot";

import type { BubbleColor, Point, Round } from "../types";

/** The field's canvas, added to `parent` and shaped like the field (FIELD_WIDTH × FIELD.height). `parent` must be on the page. */
export function createFieldCanvas(parent: HTMLElement): HTMLCanvasElement {
    const canvas = element("canvas", "awa-field");
    parent.append(canvas);
    prepareCanvas(canvas, FIELD_WIDTH, FIELD.height);
    return canvas;
}

/**
 * Paints the underwater field: deep teal water with swaying light rays and little bubbles drifting up, the ceiling
 * band pressing down, the danger line (glowing red as bubbles get close), the bubble grid, pop rings, falling bubbles,
 * the aiming guide, the shot, and the shell launcher with the loaded and next bubbles. Drawn in field units; one scale
 * turns them into canvas pixels. `now` (ms) drives the rays and wobble. Colors and sizes from styles/root.css.
 */
export function drawField(canvas: HTMLCanvasElement, round: Round, now: number): void {
    const context: CanvasRenderingContext2D | null = canvas.getContext("2d");
    if (!context) return;

    const style: CSSStyleDeclaration = getComputedStyle(canvas);
    const token = (name: string): string => style.getPropertyValue(name).trim();
    const amount = (name: string): number => Number(token(name));
    context.setTransform(canvas.width / FIELD_WIDTH, 0, 0, canvas.width / FIELD_WIDTH, 0, 0);
    const radius: number = BUBBLE.radius * (1 - amount("--awa-gap"));

    // Water: bright teal near the surface, deep blue below.
    const water: CanvasGradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    water.addColorStop(0, token("--awa-water-top"));
    water.addColorStop(1, token("--awa-water-bottom"));
    context.fillStyle = water;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD.height);

    // Light rays from the surface, slowly swaying.
    const sway: number = Math.sin((now / amount("--awa-ray-ms")) * Math.PI * 2);
    context.fillStyle = token("--awa-ray");
    for (const [start, width] of [[0.15, 0.12], [0.45, 0.18], [0.75, 0.1]] as const) {
        const top: number = FIELD_WIDTH * start;
        const lean: number = FIELD_WIDTH * (0.18 + sway * 0.06);
        context.beginPath();
        context.moveTo(top, 0);
        context.lineTo(top + FIELD_WIDTH * width, 0);
        context.lineTo(top + FIELD_WIDTH * width + lean, FIELD.height);
        context.lineTo(top + lean, FIELD.height);
        context.closePath();
        context.fill();
    }

    // Little bubbles drifting up, wobbling side to side.
    context.strokeStyle = token("--awa-mote");
    context.lineWidth = 1.5;
    for (const mote of round.motes) {
        const wobble: number = Math.sin(now / 700 + mote.phase) * 4;
        context.beginPath();
        context.arc(mote.x + wobble, mote.y, mote.radius, 0, Math.PI * 2);
        context.stroke();
    }

    // The ceiling: a dark band down to where it's pressed, with a bright edge.
    const band: number = Math.max(round.ceiling, 6);
    context.fillStyle = token("--awa-ceiling");
    context.fillRect(0, 0, FIELD_WIDTH, band);
    context.fillStyle = token("--awa-ceiling-edge");
    context.fillRect(0, band - 3, FIELD_WIDTH, 3);

    // The danger line: faint, turning red and pulsing as bubbles get close.
    const warning: number = danger(round);
    const pulse: number = (Math.sin((now / amount("--awa-pulse-ms")) * Math.PI * 2) + 1) / 2;
    context.strokeStyle = warning > 0 ? token("--awa-danger") : token("--awa-line");
    context.globalAlpha = warning > 0 ? 0.4 + 0.6 * warning * pulse : 1;
    context.lineWidth = 3;
    context.setLineDash([14, 12]);
    context.beginPath();
    context.moveTo(0, dangerLine());
    context.lineTo(FIELD_WIDTH, dangerLine());
    context.stroke();
    context.setLineDash([]);
    context.globalAlpha = 1;

    for (const cell of occupied(round.grid)) {
        const color: BubbleColor | null = colorAt(round.grid, cell);
        if (color) drawBubble(context, token, color, center(cell, round.ceiling), radius);
    }
    for (const falling of round.falling) drawBubble(context, token, falling.color, falling, radius);

    // Pops: a ring in the bubble's color that grows and fades.
    for (const burst of round.bursts) {
        const done: number = Math.min(1, (burst.age * 1000) / EFFECTS.popMs);
        context.globalAlpha = 1 - done;
        context.strokeStyle = token(`--awa-${burst.color}`);
        context.lineWidth = 6 * (1 - done) + 1;
        context.beginPath();
        context.arc(burst.x, burst.y, radius * (1 + done * 0.6), 0, Math.PI * 2);
        context.stroke();
    }
    context.globalAlpha = 1;

    if (!round.over) {
        // The aiming guide: dots fading out along the path.
        const dots: Point[] = guidePath(round);
        const dotSize: number = amount("--awa-guide-size");
        context.fillStyle = token("--awa-guide");
        dots.forEach((dot, index) => {
            context.globalAlpha = 1 - index / Math.max(1, dots.length);
            context.beginPath();
            context.arc(dot.x, dot.y, dotSize, 0, Math.PI * 2);
            context.fill();
        });
        context.globalAlpha = 1;
    }

    if (round.shot) drawBubble(context, token, round.shot.color, round.shot, radius);

    drawLauncher(context, token, round, radius);
}

/** The shell launcher: its barrel turned to the aim, the loaded bubble in it, and the next bubble waiting beside it. */
function drawLauncher(context: CanvasRenderingContext2D, token: (name: string) => string, round: Round, radius: number): void {
    const base: Point = launcherPoint();

    context.save();
    context.translate(base.x, base.y);
    context.rotate(round.aim);
    context.fillStyle = token("--awa-barrel");
    context.beginPath();
    context.roundRect(-radius * 0.4, -radius * 2.3, radius * 0.8, radius * 2.3, radius * 0.4);
    context.fill();
    context.restore();

    context.fillStyle = token("--awa-launcher");
    context.beginPath();
    context.arc(base.x, base.y + radius * 0.4, radius * 1.5, Math.PI, 0);
    context.closePath();
    context.fill();

    if (!round.over && !round.shot) drawBubble(context, token, round.loaded, base, radius);

    const next: Point = { x: base.x - radius * 4, y: base.y + radius * 0.2 };
    drawBubble(context, token, round.next, next, radius * 0.7);
    context.fillStyle = token("--awa-text");
    context.globalAlpha = 0.7;
    context.font = `600 ${radius * 0.5}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("NEXT", next.x, next.y - radius * 1.2);
    context.globalAlpha = 1;
}

/**
 * One glossy bubble of `color` centered on `at`: its color, a darker rim, a white shine up and to the left, and its
 * color's faint symbol in the middle (dot, triangle, star, square, diamond or ring), so colors are easy to tell apart.
 */
function drawBubble(context: CanvasRenderingContext2D, token: (name: string) => string, color: BubbleColor, at: Point, radius: number): void {
    context.fillStyle = token(`--awa-${color}`);
    context.beginPath();
    context.arc(at.x, at.y, radius, 0, Math.PI * 2);
    context.fill();

    const rim: CanvasGradient = context.createRadialGradient(at.x, at.y, radius * 0.55, at.x, at.y, radius);
    rim.addColorStop(0, token("--awa-rim-fade"));
    rim.addColorStop(1, token("--awa-rim"));
    context.fillStyle = rim;
    context.fill();

    context.fillStyle = token("--awa-symbol");
    context.beginPath();
    symbol(context, color, at.x, at.y + radius * 0.08, radius * 0.32);
    if (color === "purple") {
        context.strokeStyle = token("--awa-symbol");
        context.lineWidth = radius * 0.12;
        context.stroke();
    } else {
        context.fill();
    }

    context.fillStyle = token("--awa-shine");
    context.beginPath();
    context.ellipse(at.x - radius * 0.35, at.y - radius * 0.42, radius * 0.32, radius * 0.18, -0.6, 0, Math.PI * 2);
    context.fill();
}

/** Each color's symbol outline (adds to the current path): red dot, orange triangle, yellow star, green square, blue diamond, purple ring. */
function symbol(context: CanvasRenderingContext2D, color: BubbleColor, x: number, y: number, size: number): void {
    const up: number = -Math.PI / 2;
    switch (color) {
        case "red":
            context.arc(x, y, size * 0.6, 0, Math.PI * 2);
            break;
        case "orange":
            corners(context, x, y, size, 3, up, size);
            break;
        case "yellow":
            corners(context, x, y, size, 10, up, size * 0.45);
            break;
        case "green":
            corners(context, x, y, size * 0.95, 4, up + Math.PI / 4, size * 0.95);
            break;
        case "blue":
            corners(context, x, y, size, 4, up, size);
            break;
        case "purple":
            context.arc(x, y, size * 0.7, 0, Math.PI * 2);
            break;
    }
    context.closePath();
}

/** A shape's corners around x, y (adds to the current path): `count` corners from angle `start`, alternating `outer` and `inner` reach (equal for a polygon, different for a star). */
function corners(context: CanvasRenderingContext2D, x: number, y: number, outer: number, count: number, start: number, inner: number): void {
    for (let corner = 0; corner < count; corner++) {
        const angle: number = start + (corner * Math.PI * 2) / count;
        const reach: number = corner % 2 === 0 ? outer : inner;
        context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
}
