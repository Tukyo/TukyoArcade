import "../styles/stage.css";

import { prepareCanvas } from "../../../shared/ui/canvas";
import { element } from "../../../shared/ui/element";
import { EFFECTS, FIELD, LANES, SCROLL } from "../config";
import { LANE_ACTIONS, LANE_TURNS, laneX, lanesLeft } from "./lanes";

import type { Play } from "../types";

/** The play field's canvas, added to `parent` and shaped like the field (16:9, the whole screen). `parent` must be on the page. */
export function createStageCanvas(parent: HTMLElement): HTMLCanvasElement {
    const canvas = element("canvas", "ongaku-stage");
    parent.append(canvas);
    prepareCanvas(canvas, FIELD.width, FIELD.height);
    return canvas;
}

/**
 * Paints the stage at song time `time`: a warm dark room lit by the bass, a turning vinyl record behind the lanes, an
 * equalizer on both sides moving with the music (`spectrum`: the analyser's frequency levels, 0–255), the four lanes
 * (lit while `pressed`), the arrows at the hit line with their hit flashes, the falling notes and hold trails, the
 * combo and the latest judgment. `now` (ms) turns the record. Drawn in field units; colors and sizes from styles/root.css.
 */
export function drawStage(canvas: HTMLCanvasElement, play: Play, time: number, spectrum: Uint8Array, pressed: Set<number>, now: number): void {
    const context: CanvasRenderingContext2D | null = canvas.getContext("2d");
    if (!context) return;

    const style: CSSStyleDeclaration = getComputedStyle(canvas);
    const token = (name: string): string => style.getPropertyValue(name).trim();
    const amount = (name: string): number => Number(token(name));
    const scale: number = canvas.width / FIELD.width;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const level = (from: number, to: number): number => average(spectrum, from, to) / 255;
    const bass: number = level(0, 8);

    // The room: warm dark, with a glow in the middle that swells with the bass.
    const centerX: number = FIELD.width / 2;
    const centerY: number = FIELD.height * 0.45;
    const room: CanvasGradient = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, FIELD.width * 0.75);
    room.addColorStop(0, token("--ongaku-room-center"));
    room.addColorStop(1, token("--ongaku-room-edge"));
    context.fillStyle = room;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const glow: CanvasGradient = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, FIELD.width * (0.2 + bass * 0.25));
    glow.addColorStop(0, token("--ongaku-glow"));
    glow.addColorStop(1, token("--ongaku-glow-fade"));
    context.globalAlpha = 0.3 + bass * 0.7;
    context.fillStyle = glow;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.globalAlpha = 1;

    // The record: grooves, a label, and two sheens turning with it.
    const record: number = amount("--ongaku-record-size");
    circle(context, centerX, centerY, record, token("--ongaku-record"));
    context.strokeStyle = token("--ongaku-groove");
    context.lineWidth = 1.5;
    for (let groove = record * 0.36; groove < record; groove += 9) {
        context.beginPath();
        context.arc(centerX, centerY, groove, 0, Math.PI * 2);
        context.stroke();
    }
    const turn: number = (now / amount("--ongaku-spin-ms")) * Math.PI * 2;
    context.fillStyle = token("--ongaku-sheen");
    for (const side of [0, Math.PI]) {
        context.beginPath();
        context.moveTo(centerX, centerY);
        context.arc(centerX, centerY, record, turn + side, turn + side + 0.35);
        context.closePath();
        context.fill();
    }
    circle(context, centerX, centerY, record * 0.3, token("--ongaku-label"));
    circle(context, centerX, centerY, record * 0.03, token("--ongaku-room-edge"));

    // The equalizer: bars rising from the hit line on both sides of the lanes, mirrored, low notes nearest the lanes.
    const lanesWidth: number = FIELD.width - lanesLeft() * 2;
    const bars: number = amount("--ongaku-eq-bars");
    const step: number = (lanesLeft() - 60) / bars;
    context.fillStyle = token("--ongaku-eq");
    for (let bar = 0; bar < bars; bar++) {
        const value: number = level(Math.floor((bar * spectrum.length * 0.7) / bars), Math.floor(((bar + 1) * spectrum.length * 0.7) / bars));
        const height: number = 8 + value * amount("--ongaku-eq-height");
        context.globalAlpha = 0.2 + value * 0.7;
        context.fillRect(lanesLeft() - 30 - (bar + 1) * step, LANES.hitLine - height, step * 0.7, height);
        context.fillRect(lanesLeft() + lanesWidth + 30 + bar * step + step * 0.3, LANES.hitLine - height, step * 0.7, height);
    }
    context.globalAlpha = 1;

    // The lanes: dark glass columns; a pressed lane lights up in its color.
    for (let lane = 0; lane < LANE_ACTIONS.length; lane++) {
        const left: number = laneX(lane) - LANES.width / 2;
        context.fillStyle = token("--ongaku-lane-glass");
        context.beginPath();
        context.roundRect(left, 0, LANES.width, FIELD.height, 12);
        context.fill();
        if (pressed.has(lane)) {
            const beam: CanvasGradient = context.createLinearGradient(0, LANES.hitLine, 0, LANES.hitLine - FIELD.height * 0.6);
            beam.addColorStop(0, token(`--ongaku-lane-${lane}`));
            beam.addColorStop(1, token("--ongaku-beam-fade"));
            context.globalAlpha = 0.28;
            context.fillStyle = beam;
            context.fillRect(left, 0, LANES.width, LANES.hitLine);
            context.globalAlpha = 1;
        }
    }
    context.fillStyle = token("--ongaku-hit-line");
    context.fillRect(lanesLeft(), LANES.hitLine - 2, lanesWidth, 4);

    // The arrows at the hit line (filled while pressed), and the flash of a hit.
    const size: number = LANES.noteSize;
    for (let lane = 0; lane < LANE_ACTIONS.length; lane++) {
        const color: string = token(`--ongaku-lane-${lane}`);
        arrow(context, laneX(lane), LANES.hitLine, size, LANE_TURNS[lane] ?? 0);
        context.strokeStyle = color;
        context.lineWidth = 4;
        context.lineJoin = "round";
        context.globalAlpha = 0.75;
        context.stroke();
        if (pressed.has(lane)) {
            context.globalAlpha = 0.45;
            context.fillStyle = color;
            context.fill();
        }
        context.globalAlpha = 1;
    }
    for (const flash of play.flashes) {
        const done: number = Math.min(1, (flash.age * 1000) / EFFECTS.flashMs);
        context.globalAlpha = 1 - done;
        context.strokeStyle = token(`--ongaku-${flash.judgment}`);
        context.lineWidth = 6 * (1 - done) + 1;
        context.beginPath();
        context.arc(laneX(flash.lane), LANES.hitLine, size * (0.7 + done * 0.6), 0, Math.PI * 2);
        context.stroke();
    }
    context.globalAlpha = 1;

    // Notes: they fall toward the hit line, arriving exactly when they should be pressed. Holds trail a bar to their end.
    const heightOf = (at: number): number => LANES.hitLine - (at - time) * SCROLL.speed;
    for (const note of play.notes) {
        const head: number = heightOf(note.time);
        // Notes are in time order: once one is still above the screen, so are all after it.
        if (head < -size * 2) break;
        const color: string = token(`--ongaku-lane-${note.lane}`);
        const x: number = laneX(note.lane);
        const missed: boolean = note.judged === "miss" || note.held === false;

        if (note.hold) {
            if (note.held === true) continue;
            const tail: number = heightOf(note.end);
            const from: number = note.holding ? LANES.hitLine : head;
            if (tail > FIELD.height) continue;
            context.globalAlpha = missed ? 0.25 : note.holding ? 0.85 : 0.55;
            context.fillStyle = color;
            context.beginPath();
            context.roundRect(x - LANES.width * 0.2, tail, LANES.width * 0.4, Math.max(0, from - tail), LANES.width * 0.2);
            context.fill();
            context.globalAlpha = 1;
            if (note.holding || note.judged === undefined || note.judged === "miss") {
                drawNote(context, token, x, note.holding ? LANES.hitLine : head, size, note.lane, color, missed);
            }
            continue;
        }

        if (note.judged && note.judged !== "miss") continue;
        if (head > FIELD.height + size) continue;
        drawNote(context, token, x, head, size, note.lane, color, missed);
    }

    // The combo, and the latest judgment popping in and fading.
    context.textAlign = "center";
    context.textBaseline = "middle";
    if (play.combo >= 2) {
        context.fillStyle = token("--ongaku-text");
        context.font = `800 ${amount("--ongaku-combo-size")}px system-ui, sans-serif`;
        context.fillText(String(play.combo), centerX, LANES.hitLine - 360);
        context.globalAlpha = 0.6;
        context.font = `600 ${amount("--ongaku-combo-size") * 0.28}px system-ui, sans-serif`;
        context.fillText("COMBO", centerX, LANES.hitLine - 300);
        context.globalAlpha = 1;
    }
    if (play.shown) {
        const done: number = Math.min(1, (play.shown.age * 1000) / EFFECTS.judgmentMs);
        const pop: number = 1 + 0.25 * Math.max(0, 1 - done * 5);
        context.globalAlpha = 1 - done * done;
        context.fillStyle = token(`--ongaku-${play.shown.judgment}`);
        context.font = `800 ${amount("--ongaku-judgment-size") * pop}px system-ui, sans-serif`;
        context.fillText(play.shown.judgment.toUpperCase(), centerX, LANES.hitLine - 220);
        context.globalAlpha = 1;
    }
}

/** One falling note: a filled arrow in its lane's color, with a lighter inner shine (faded if it was missed). */
function drawNote(context: CanvasRenderingContext2D, token: (name: string) => string, x: number, y: number, size: number, lane: number, color: string, faded: boolean): void {
    const turn: number = LANE_TURNS[lane] ?? 0;
    context.globalAlpha = faded ? 0.3 : 1;
    arrow(context, x, y, size, turn);
    context.fillStyle = color;
    context.fill();
    arrow(context, x, y, size * 0.55, turn);
    context.fillStyle = token("--ongaku-note-shine");
    context.fill();
    context.globalAlpha = 1;
}

/** A chunky arrow's outline (starts a new path), `size` across, pointing `turn` radians round from up, centered on x, y. */
function arrow(context: CanvasRenderingContext2D, x: number, y: number, size: number, turn: number): void {
    const points: number[][] = [[0, -1], [1, 0], [0.42, 0], [0.42, 0.95], [-0.42, 0.95], [-0.42, 0], [-1, 0]];
    const cos: number = Math.cos(turn);
    const sin: number = Math.sin(turn);
    const half: number = size / 2;
    context.beginPath();
    for (const [px = 0, py = 0] of points) {
        context.lineTo(x + (px * cos - py * sin) * half, y + (px * sin + py * cos) * half);
    }
    context.closePath();
}

/** A filled circle. */
function circle(context: CanvasRenderingContext2D, x: number, y: number, radius: number, fill: string): void {
    context.fillStyle = fill;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
}

/** The average of `values` from index `from` up to (not including) `to`. */
function average(values: Uint8Array, from: number, to: number): number {
    let sum = 0;
    const end: number = Math.max(from + 1, Math.min(to, values.length));
    for (let index = from; index < end; index++) sum += values[index] ?? 0;
    return sum / (end - from);
}
