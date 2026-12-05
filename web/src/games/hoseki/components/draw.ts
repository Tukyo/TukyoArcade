import "../styles/board.css";

import { prepareCanvas } from "../../../shared/ui/canvas";
import { element } from "../../../shared/ui/element";
import { COLUMNS, EFFECTS, MOTION, ROWS } from "../config";

import type { Cell, Gem, GemKind, Round } from "../types";

/** The board's canvas, added to `parent` and sized for the board (COLUMNS × ROWS). `parent` must be on the page. */
export function createBoardCanvas(parent: HTMLElement): HTMLCanvasElement {
    const canvas = element("canvas", "hoseki-board");
    parent.append(canvas);
    prepareCanvas(canvas, COLUMNS, ROWS);
    return canvas;
}

/**
 * Paints the board like a jewelry box: plum velvet tiles; a pulsing glow on a hinted swap; the gems (each kind its own
 * shape and color, with a shine; the picked-up one lifted and bobbing); bursting gems and sparkles; the gold cursor;
 * and floating score pop-ups. `now` (ms) drives the pulsing and bobbing. Colors and sizes come from styles/root.css.
 */
export function drawBoard(canvas: HTMLCanvasElement, round: Round, now: number): void {
    const context: CanvasRenderingContext2D | null = canvas.getContext("2d");
    if (!context) return;

    const style: CSSStyleDeclaration = getComputedStyle(canvas);
    const token = (name: string): string => style.getPropertyValue(name).trim();
    const amount = (name: string): number => Number(token(name));
    const size: number = canvas.height / ROWS;
    /** 0 → 1 → 0 once every `ms`. */
    const wave = (ms: number): number => (Math.sin((now / ms) * Math.PI * 2) + 1) / 2;

    /** A rounded square on `cell`, inset by `inset` (share of a cell). */
    const tile = ([row, col]: Cell, inset: number): void => {
        const edge: number = size * inset;
        context.beginPath();
        context.roundRect(col * size + edge, row * size + edge, size - edge * 2, size - edge * 2, size * amount("--hoseki-tile-radius"));
    };

    context.clearRect(0, 0, canvas.width, canvas.height);

    // Velvet tiles, in two shades.
    const tileInset: number = amount("--hoseki-tile-inset");
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLUMNS; col++) {
            context.fillStyle = token((row + col) % 2 === 0 ? "--hoseki-tile-a" : "--hoseki-tile-b");
            tile([row, col], tileInset);
            context.fill();
        }
    }

    // A hinted swap: both gems' tiles glow softly.
    if (round.hint && round.phase === "idle") {
        context.globalAlpha = 0.3 + 0.7 * wave(amount("--hoseki-pulse-ms"));
        context.fillStyle = token("--hoseki-hint");
        for (const cell of round.hint) {
            tile(cell, tileInset);
            context.fill();
        }
        context.globalAlpha = 1;
    }

    // The picked-up gem's tile lights up.
    if (round.selected) {
        context.fillStyle = token("--hoseki-selected");
        tile(round.cursor, tileInset);
        context.fill();
    }

    // The gems, where their visuals are (sliding, falling, growing). The picked-up one is lifted, a bit bigger, and bobs.
    const radius: number = (size * amount("--hoseki-gem-size")) / 2;
    round.grid.forEach((line, row) => line.forEach((gem, col) => {
        if (!gem) return;
        const visual = round.visuals.get(gem.id);
        const x: number = visual?.x ?? col;
        const y: number = visual?.y ?? row;
        const lifted: boolean = round.selected && round.cursor[0] === row && round.cursor[1] === col;
        const lift: number = lifted ? amount("--hoseki-lift") + amount("--hoseki-bob") * wave(amount("--hoseki-bob-ms")) : 0;
        drawGem(context, token, gem, (x + 0.5) * size, (y + 0.5 - lift) * size, radius * (visual?.scale ?? 1) * (lifted ? 1.1 : 1), now, size);
    }));

    // Bursting gems: they swell and fade out where they were.
    for (const fading of round.fading) {
        const done: number = Math.min(1, (fading.age * 1000) / MOTION.clearMs);
        context.globalAlpha = 1 - done;
        drawGem(context, token, fading.gem, (fading.x + 0.5) * size, (fading.y + 0.5) * size, radius * (1 + 0.35 * done), now, size);
    }

    // Sparkles: little diamonds in their gem's color, fading as they fly.
    const sparkSize: number = size * amount("--hoseki-spark-size");
    for (const spark of round.sparks) {
        context.globalAlpha = Math.max(0, 1 - (spark.age * 1000) / EFFECTS.sparkLifeMs);
        context.fillStyle = token(`--hoseki-${spark.kind}`);
        context.beginPath();
        polygon(context, spark.x * size, spark.y * size, sparkSize, 4, -Math.PI / 2);
        context.fill();
    }
    context.globalAlpha = 1;

    // The cursor: a gold frame that breathes.
    if (!round.over) {
        context.globalAlpha = 0.6 + 0.4 * wave(amount("--hoseki-pulse-ms"));
        context.strokeStyle = token("--hoseki-cursor");
        context.lineWidth = size * amount("--hoseki-cursor-width");
        tile(round.cursor, tileInset);
        context.stroke();
        context.globalAlpha = 1;
    }

    // Pop-ups: gold text with a dark outline, rising and fading.
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    for (const popup of round.popups) {
        context.globalAlpha = Math.max(0, 1 - (popup.age * 1000) / EFFECTS.popupMs);
        context.font = `800 ${size * (popup.big ? 0.8 : 0.45)}px system-ui, sans-serif`;
        context.lineWidth = size * 0.1;
        context.strokeStyle = token("--hoseki-popup-outline");
        context.strokeText(popup.text, popup.x * size, popup.y * size);
        context.fillStyle = token("--hoseki-popup");
        context.fillText(popup.text, popup.x * size, popup.y * size);
    }
    context.globalAlpha = 1;
}

/**
 * One gem centered on `x`, `y` (pixels), `radius` big: its shape in its color, a glossy shine from the top left and a
 * thin dark edge. A Blast gem glows gold with a gold ring inside; a Prism glows white with a turning four-point sparkle.
 */
function drawGem(context: CanvasRenderingContext2D, token: (name: string) => string, gem: Gem, x: number, y: number, radius: number, now: number, size: number): void {
    if (radius <= 0) return;

    if (gem.power !== "none") {
        context.shadowColor = token(gem.power === "blast" ? "--hoseki-blast" : "--hoseki-prism");
        context.shadowBlur = size * Number(token("--hoseki-glow"));
    }
    shape(context, gem.kind, x, y, radius);
    context.fillStyle = token(`--hoseki-${gem.kind}`);
    context.fill();
    context.shadowBlur = 0;

    const shine: CanvasGradient = context.createRadialGradient(x - radius * 0.35, y - radius * 0.45, 0, x - radius * 0.35, y - radius * 0.45, radius * 1.2);
    shine.addColorStop(0, token("--hoseki-shine"));
    shine.addColorStop(1, token("--hoseki-shine-fade"));
    context.fillStyle = shine;
    context.fill();
    context.strokeStyle = token("--hoseki-edge");
    context.lineWidth = radius * 0.08;
    context.stroke();

    if (gem.power === "blast") {
        context.strokeStyle = token("--hoseki-blast");
        context.lineWidth = radius * 0.14;
        context.beginPath();
        context.arc(x, y, radius * 0.42, 0, Math.PI * 2);
        context.stroke();
    } else if (gem.power === "prism") {
        context.fillStyle = token("--hoseki-prism");
        context.beginPath();
        star(context, x, y, radius * 0.55, radius * 0.14, 4, now / 1000);
        context.fill();
    }
}

/** The outline of a `kind` gem (starts a new path): ruby diamond, sapphire round, emerald octagon, topaz triangle, amethyst hexagon, citrine star. */
function shape(context: CanvasRenderingContext2D, kind: GemKind, x: number, y: number, radius: number): void {
    const up: number = -Math.PI / 2;
    context.beginPath();
    switch (kind) {
        case "ruby":
            polygon(context, x, y, radius * 1.05, 4, up);
            break;
        case "sapphire":
            context.arc(x, y, radius * 0.95, 0, Math.PI * 2);
            break;
        case "emerald":
            polygon(context, x, y, radius, 8, up + Math.PI / 8);
            break;
        case "topaz":
            polygon(context, x, y + radius * 0.15, radius * 1.1, 3, up);
            break;
        case "amethyst":
            polygon(context, x, y, radius, 6, up);
            break;
        case "citrine":
            star(context, x, y, radius * 1.05, radius * 0.52, 5, up);
            break;
    }
    context.closePath();
}

/** A regular polygon's points (adds to the current path): `sides` corners on a circle of `radius`, the first at angle `start`. */
function polygon(context: CanvasRenderingContext2D, x: number, y: number, radius: number, sides: number, start: number): void {
    for (let corner = 0; corner < sides; corner++) {
        const angle: number = start + (corner * Math.PI * 2) / sides;
        context.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
}

/** A star's points (adds to the current path): `points` tips at `outer`, dips at `inner` between them, the first tip at angle `start`. */
function star(context: CanvasRenderingContext2D, x: number, y: number, outer: number, inner: number, points: number, start: number): void {
    for (let corner = 0; corner < points * 2; corner++) {
        const angle: number = start + (corner * Math.PI) / points;
        const reach: number = corner % 2 === 0 ? outer : inner;
        context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
}
