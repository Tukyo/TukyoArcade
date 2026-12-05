import { CEILING, FIELD, LAUNCHER, ROW_HEIGHT, SCORE } from "../config";
import { createMotes, moveEffects } from "./effects";
import { center, colorAt, colorsOnBoard, createGrid, floating, freeSpot, group, levelColors, lowestEdge, occupied, setColor } from "./grid";
import { fire, flyShot, turnLauncher } from "./shot";

import type { BubbleColor, Cell, Grid, Round, Shot } from "../types";

/** A new game: level 1's grid, the ceiling up top, two bubbles ready, the launcher pointing straight up. */
export function newRound(): Round {
    const grid: Grid = createGrid(1);
    return {
        grid,
        ceiling: 0,
        shotsUntilDrop: shotsPerDrop(1),
        level: 1,
        aim: 0,
        turn: 0,
        loaded: pickColor(grid, 1),
        next: pickColor(grid, 1),
        shot: undefined,
        bursts: [],
        falling: [],
        motes: createMotes(),
        message: { text: "Level 1", age: 0 },
        score: 0,
        over: false,
    };
}

/** OK: fires the loaded bubble (one shot in the air at a time); the next one moves up and a new one is picked. */
export function shoot(round: Round): void {
    if (round.over || round.shot) return;
    round.shot = fire(round, round.loaded);
    round.loaded = round.next;
    round.next = pickColor(round.grid, round.level);
}

/** ↓: swaps the loaded bubble and the next one. */
export function swap(round: Round): void {
    if (round.over) return;
    [round.loaded, round.next] = [round.next, round.loaded];
}

/**
 * Moves the game on by `seconds`: the eye candy always; while playing, the launcher turns by `turn` (-1 left, 0, 1
 * right) and the shot flies. A shot that stops settles into the nearest free spot, then everything that follows happens.
 */
export function advance(round: Round, turn: number, seconds: number): void {
    moveEffects(round, seconds);
    if (round.over) return;
    turnLauncher(round, turn, seconds);

    const shot: Shot | undefined = round.shot;
    if (!shot || !flyShot(round, seconds)) return;
    round.shot = undefined;
    const cell: Cell | undefined = freeSpot(round.grid, shot, round.ceiling);
    if (!cell) {
        round.over = true;
        return;
    }
    setColor(round.grid, cell, shot.color);
    settle(round, cell);
}

/** The line a bubble's bottom edge mustn't reach (just above the launcher). */
export function dangerLine(): number {
    return FIELD.height - LAUNCHER.dangerLine;
}

/**
 * After a bubble settles at `cell`: 3+ connected of its color pop, and then everything that lost its hold on the
 * ceiling falls (worth more the more fall at once). A cleared board is the next level. Otherwise the shot counts toward
 * the ceiling dropping a row, the launcher swaps out colors that are gone from the board, and bubbles at the danger
 * line end the game.
 */
function settle(round: Round, cell: Cell): void {
    const popped: Cell[] = group(round.grid, cell);
    if (popped.length >= 3) {
        for (const spot of popped) {
            const color: BubbleColor | null = colorAt(round.grid, spot);
            if (color) round.bursts.push({ ...center(spot, round.ceiling), color, age: 0 });
            setColor(round.grid, spot, null);
        }
        round.score += popped.length * SCORE.pop;

        const loose: Cell[] = floating(round.grid);
        for (const spot of loose) {
            const color: BubbleColor | null = colorAt(round.grid, spot);
            // A little random push sideways and up, so falling bubbles tumble apart instead of dropping as a block.
            if (color) round.falling.push({ ...center(spot, round.ceiling), vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 200, color });
            setColor(round.grid, spot, null);
        }
        if (loose.length > 0) {
            const points: number = SCORE.drop * loose.length * loose.length;
            round.score += points;
            round.message = { text: `+${points}`, age: 0 };
        }
    }

    if (occupied(round.grid).length === 0) {
        round.score += SCORE.clear * round.level;
        round.level += 1;
        round.grid = createGrid(round.level);
        round.ceiling = 0;
        round.shotsUntilDrop = shotsPerDrop(round.level);
        round.loaded = pickColor(round.grid, round.level);
        round.next = pickColor(round.grid, round.level);
        round.message = { text: `Level ${round.level}`, age: 0 };
        return;
    }

    round.shotsUntilDrop -= 1;
    if (round.shotsUntilDrop <= 0) {
        round.ceiling += ROW_HEIGHT;
        round.shotsUntilDrop = shotsPerDrop(round.level);
    }

    const present: BubbleColor[] = colorsOnBoard(round.grid);
    if (!present.includes(round.loaded)) round.loaded = pickColor(round.grid, round.level);
    if (!present.includes(round.next)) round.next = pickColor(round.grid, round.level);

    if (lowestEdge(round.grid, round.ceiling) >= dangerLine()) round.over = true;
}

/** Shots between ceiling drops on `level`: CEILING.shotsPerDrop, one fewer per level, never fewer than CEILING.minShotsPerDrop. */
function shotsPerDrop(level: number): number {
    return Math.max(CEILING.minShotsPerDrop, CEILING.shotsPerDrop - (level - 1));
}

/** A random color that's still on the board (so every shot can match something); the level's colors if the board is empty. */
function pickColor(grid: Grid, level: number): BubbleColor {
    const present: BubbleColor[] = colorsOnBoard(grid);
    const pool: BubbleColor[] = present.length > 0 ? present : levelColors(level);
    return pool[Math.floor(Math.random() * pool.length)] ?? "red";
}

/** How close the lowest bubble is to the danger line, 0 (far, a few rows away) to 1 (touching), for the warning glow. */
export function danger(round: Round): number {
    const gap: number = dangerLine() - lowestEdge(round.grid, round.ceiling);
    return Math.max(0, Math.min(1, 1 - gap / (ROW_HEIGHT * 3)));
}
