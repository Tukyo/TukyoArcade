import { COLUMNS, EFFECTS, GEM_POINTS, HINT_MS, LEVEL, MOTION, ROWS } from "../config";
import { applyClear, collapse, createGrid, findMove, hasMatch, inside, planClear, reshuffle, swapCells } from "./board";
import { moveVisuals, placeVisual, settled } from "./motion";

import type { Cell, Direction, Phase, Removed, Round } from "../types";

/** How one arrow press moves the cursor: [rows, cols]. */
const STEPS: Record<Direction, Cell> = {
    up: [-1, 0],
    down: [1, 0],
    left: [0, -1],
    right: [0, 1],
};

/** A new game: level 1, a fresh board dropping in from above, the cursor in the middle. */
export function newRound(): Round {
    const round: Round = {
        grid: createGrid(),
        visuals: new Map(),
        fading: [],
        sparks: [],
        popups: [],
        cursor: [Math.floor(ROWS / 2), Math.floor(COLUMNS / 2)],
        selected: false,
        phase: "falling",
        phaseTime: 0,
        swap: undefined,
        chain: 0,
        score: 0,
        level: 1,
        levelStart: 0,
        moves: LEVEL.moves,
        idleTime: 0,
        hint: undefined,
        over: false,
    };
    round.grid.forEach((line, row) => line.forEach((gem, col) => {
        if (gem) placeVisual(round, gem, row - ROWS, col);
    }));
    return round;
}

/** Points this level needs: LEVEL.goal, goalGrowth more per level, rounded to tens. */
export function goal(round: Round): number {
    return Math.round((LEVEL.goal * LEVEL.goalGrowth ** (round.level - 1)) / 10) * 10;
}

/** An arrow: with a gem picked up (and the board still), it swaps that gem that way; the cursor moves along either way. */
export function arrow(round: Round, direction: Direction): void {
    if (round.over) return;
    const [rowStep, colStep] = STEPS[direction];
    const target: Cell = [round.cursor[0] + rowStep, round.cursor[1] + colStep];
    if (!inside(target)) return;
    if (round.selected && round.phase === "idle") {
        swapCells(round.grid, round.cursor, target);
        round.swap = [round.cursor, target];
        round.selected = false;
        startPhase(round, "swapping");
    }
    round.cursor = target;
    wake(round);
}

/** OK: picks up the gem under the cursor, or puts it back down. Only while the board is still. */
export function select(round: Round): void {
    if (round.over || round.phase !== "idle") return;
    round.selected = !round.selected;
    wake(round);
}

/** Back: puts a picked-up gem down. Returns false if nothing was picked up (then Back means "leave the game"). */
export function back(round: Round): boolean {
    if (!round.selected) return false;
    round.selected = false;
    wake(round);
    return true;
}

/**
 * Moves the game on by `seconds`. The animations run, then the phase decides what's next: a finished swap clears its
 * match (one move used) or slides back; a finished burst lets the gems fall; finished falling either clears the next
 * chain or ends the turn. While idle, a possible swap is pointed out after HINT_MS.
 */
export function advance(round: Round, seconds: number): void {
    moveVisuals(round, seconds);
    if (round.over) return;
    round.phaseTime += seconds;

    switch (round.phase) {
        case "idle":
            round.idleTime += seconds;
            if (!round.hint && round.idleTime * 1000 >= HINT_MS) round.hint = findMove(round.grid);
            break;
        case "swapping":
            if (!settled(round) || !round.swap) break;
            if (hasMatch(round.grid)) {
                round.moves -= 1;
                round.chain = 0;
                startClear(round, round.swap);
            } else {
                swapCells(round.grid, round.swap[0], round.swap[1]);
                startPhase(round, "returning");
            }
            break;
        case "returning":
            if (settled(round)) startPhase(round, "idle");
            break;
        case "clearing":
            if (round.phaseTime * 1000 < MOTION.clearMs) break;
            for (const arrival of collapse(round.grid)) placeVisual(round, arrival.gem, arrival.startRow, arrival.cell[1]);
            startPhase(round, "falling");
            break;
        case "falling":
            if (!settled(round)) break;
            if (hasMatch(round.grid)) {
                startClear(round, []);
            } else {
                finishTurn(round);
            }
            break;
    }
}

/**
 * Clears the board's matches: gems burst (with sparkles), new specials appear (growing in), and the points go up:
 * GEM_POINTS per gem, times the chain. A chain of 2+ says so in big letters.
 */
function startClear(round: Round, focus: Cell[]): void {
    round.chain += 1;
    const removed: Removed[] = applyClear(round.grid, planClear(round.grid, focus));

    for (const { gem, cell } of removed) {
        const x: number = round.visuals.get(gem.id)?.x ?? cell[1];
        const y: number = round.visuals.get(gem.id)?.y ?? cell[0];
        round.fading.push({ gem, x, y, age: 0 });
        for (let index = 0; index < EFFECTS.sparks; index++) {
            const angle: number = Math.random() * Math.PI * 2;
            const speed: number = EFFECTS.sparkSpeed * (0.5 + Math.random() * 0.5);
            round.sparks.push({ x: x + 0.5, y: y + 0.5, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, kind: gem.kind });
        }
    }
    // New special gems (put in by applyClear) start tiny and grow.
    round.grid.forEach((line, row) => line.forEach((gem, col) => {
        if (gem && !round.visuals.has(gem.id)) placeVisual(round, gem, row, col, 0);
    }));

    const points: number = removed.length * GEM_POINTS * round.chain;
    round.score += points;
    if (removed.length > 0) {
        const x: number = removed.reduce((sum, { cell }) => sum + cell[1] + 0.5, 0) / removed.length;
        const y: number = removed.reduce((sum, { cell }) => sum + cell[0] + 0.5, 0) / removed.length;
        round.popups.push({ text: `+${points}`, x, y, age: 0, big: false });
    }
    if (round.chain >= 2) round.popups.push({ text: `Chain ×${round.chain}`, x: COLUMNS / 2, y: ROWS / 2, age: 0, big: true });
    startPhase(round, "clearing");
}

/**
 * The board has settled after a move. Reaching the goal starts the next level (fresh moves; extra points count toward
 * it). Out of moves short of the goal is game over. A board without any possible swap gets reshuffled.
 */
function finishTurn(round: Round): void {
    round.chain = 0;
    if (round.score - round.levelStart >= goal(round)) {
        round.levelStart += goal(round);
        round.level += 1;
        round.moves = LEVEL.moves;
        round.popups.push({ text: `Level ${round.level}!`, x: COLUMNS / 2, y: ROWS / 2, age: 0, big: true });
    } else if (round.moves <= 0) {
        round.over = true;
        return;
    }
    if (!findMove(round.grid)) {
        reshuffle(round.grid);
        round.popups.push({ text: "Shuffle!", x: COLUMNS / 2, y: ROWS / 2, age: 0, big: true });
        startPhase(round, "falling");
        return;
    }
    startPhase(round, "idle");
}

/** Switches to `phase`, counting its time from 0. Going idle also restarts the hint countdown. */
function startPhase(round: Round, phase: Phase): void {
    round.phase = phase;
    round.phaseTime = 0;
    if (phase === "idle") wake(round);
}

/** The player did something: the hint countdown starts over and any shown hint goes away. */
function wake(round: Round): void {
    round.idleTime = 0;
    round.hint = undefined;
}
