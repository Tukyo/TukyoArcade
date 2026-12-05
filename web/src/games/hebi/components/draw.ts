import "../styles/board.css";

import { prepareCanvas } from "../../../shared/ui/canvas";
import { element } from "../../../shared/ui/element";
import { COLUMNS, ROWS } from "../config";
import { MOVES } from "./snake";

import type { Round, Square } from "../types";

/** The board's canvas, added to `parent` and sized for the board (COLUMNS × ROWS). `parent` must be on the page. */
export function createBoardCanvas(parent: HTMLElement): HTMLCanvasElement {
    const canvas = element("canvas", "hebi-board");
    parent.append(canvas);
    prepareCanvas(canvas, COLUMNS, ROWS);
    return canvas;
}

/**
 * Paints the board: a two-tone checkerboard, the glowing food (gently pulsing), and the snake as one smooth, rounded body
 * that fades from a bright head to a darker tail, with eyes looking where it's heading.
 * `progress` (0–1) is how far into the current step we are: every part glides from where it was (`round.previous`) to
 * where it is now, so the snake slides instead of jumping square to square. `now` (ms) drives the food's pulse.
 * Colors and sizes come from styles/root.css.
 */
export function drawBoard(canvas: HTMLCanvasElement, round: Round, progress: number, now: number): void {
    const context: CanvasRenderingContext2D | null = canvas.getContext("2d");
    if (!context) return;

    const style: CSSStyleDeclaration = getComputedStyle(canvas);
    const token = (name: string): string => style.getPropertyValue(name).trim();
    const share = (name: string): number => Number(token(name));
    const size: number = canvas.height / ROWS;

    // Checkerboard: the dark color everywhere, then every other square in the light one.
    context.fillStyle = token("--hebi-tile-dark");
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = token("--hebi-tile-light");
    for (let row = 0; row < ROWS; row++) {
        for (let col = row % 2; col < COLUMNS; col += 2) context.fillRect(col * size, row * size, size, size);
    }

    if (round.food) {
        const [row, col] = round.food;
        const x: number = (col + 0.5) * size;
        const y: number = (row + 0.5) * size;
        const pulse: number = 1 + share("--hebi-food-pulse") * Math.sin((now / share("--hebi-food-pulse-ms")) * Math.PI * 2);
        const radius: number = (size * share("--hebi-food-size") * pulse) / 2;

        context.shadowColor = token("--hebi-food-glow");
        context.shadowBlur = size * share("--hebi-food-glow-size");
        context.fillStyle = token("--hebi-food");
        circle(context, x, y, radius);
        context.shadowBlur = 0;

        context.fillStyle = token("--hebi-food-shine");
        circle(context, x - radius * 0.3, y - radius * 0.3, radius * 0.3);
    }

    // Every part's center, glided `progress` of the way from where it was to where it is.
    const points: number[][] = round.snake.map((square, index) => {
        const from: Square = round.previous[index] ?? square;
        return [
            (from[1] + (square[1] - from[1]) * progress + 0.5) * size,
            (from[0] + (square[0] - from[0]) * progress + 0.5) * size,
        ];
    });

    // The body: one rounded stroke per piece, drawn tail first so the pieces nearer the head lie on top.
    const head: string = token("--hebi-head");
    const tail: string = token("--hebi-tail");
    context.lineWidth = size * share("--hebi-body-width");
    context.lineCap = "round";
    context.lineJoin = "round";
    for (let index = points.length - 2; index >= 0; index--) {
        const a: number[] | undefined = points[index];
        const b: number[] | undefined = points[index + 1];
        if (!a || !b) continue;
        context.strokeStyle = mix(head, tail, index / Math.max(1, points.length - 2));
        context.beginPath();
        context.moveTo(a[0] ?? 0, a[1] ?? 0);
        context.lineTo(b[0] ?? 0, b[1] ?? 0);
        context.stroke();
    }

    // The head: a slightly bigger circle, with two eyes looking the way the snake is heading.
    const [headX = 0, headY = 0] = points[0] ?? [];
    context.fillStyle = head;
    circle(context, headX, headY, (size * share("--hebi-head-size")) / 2);

    const [rowStep, colStep] = MOVES[round.heading];
    const forward: number = size * share("--hebi-eye-forward");
    const spread: number = size * share("--hebi-eye-spread");
    const eye: number = size * share("--hebi-eye-size");
    for (const sideways of [-1, 1]) {
        // Forward is the heading; sideways is across it (the heading turned a quarter).
        const x: number = headX + colStep * forward - rowStep * spread * sideways;
        const y: number = headY + rowStep * forward + colStep * spread * sideways;
        context.fillStyle = token("--hebi-eye");
        circle(context, x, y, eye);
        context.fillStyle = token("--hebi-eye-shine");
        circle(context, x + colStep * eye * 0.35, y + rowStep * eye * 0.35, eye * 0.4);
    }
}

/** A filled circle in the current fill style. */
function circle(context: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
}

/** The color `amount` (0–1) of the way from `from` to `to`, both "#rrggbb" tokens, as a CSS rgb() color. */
function mix(from: string, to: string, amount: number): string {
    const a: number[] = channels(from);
    const b: number[] = channels(to);
    return `rgb(${a.map((value, index) => Math.round(value + ((b[index] ?? value) - value) * amount)).join(" ")})`;
}

/** "#rrggbb" as [red, green, blue], 0–255 each. */
function channels(hex: string): number[] {
    const value: number = parseInt(hex.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}
