import { COLUMNS, FOOD_POINTS, ROWS, START_LENGTH, TURN_QUEUE } from "../config";

import type { Direction, Round, Square, StepResult } from "../types";

/** How one step in each direction moves a square: [rows, cols]. draw.ts uses it to point the snake's eyes. */
export const MOVES: Record<Direction, Square> = {
    up: [-1, 0],
    down: [1, 0],
    left: [0, -1],
    right: [0, 1],
};

/** The opposite of each direction: the snake can't turn straight back into itself. */
const OPPOSITE: Record<Direction, Direction> = {
    up: "down",
    down: "up",
    left: "right",
    right: "left",
};

/** A new round: a START_LENGTH snake in the middle of the board, heading right, and the first food. */
export function newRound(): Round {
    const row: number = Math.floor(ROWS / 2);
    const headCol: number = Math.floor(COLUMNS / 2);
    const snake: Square[] = Array.from({ length: START_LENGTH }, (_, index): Square => [row, headCol - index]);
    return { snake, previous: snake, heading: "right", turns: [], food: placeFood(snake), score: 0, over: false };
}

/**
 * Queues a turn for the coming steps. Ignored if it changes nothing (the way it's already going), would turn straight back
 * into the snake, or TURN_QUEUE turns are already waiting. Compared with the last queued turn, so "up, left" works between steps.
 */
export function queueTurn(round: Round, direction: Direction): void {
    const last: Direction = round.turns.at(-1) ?? round.heading;
    if (direction === last || direction === OPPOSITE[last] || round.turns.length >= TURN_QUEUE) return;
    round.turns.push(direction);
}

/**
 * Moves the snake one square: it takes the next queued turn, then the head moves on. Eating the food makes it one
 * square longer (the tail stays) and puts new food somewhere free. Hitting a wall or itself is a crash (the snake doesn't move).
 */
export function step(round: Round): StepResult {
    round.previous = round.snake;
    round.heading = round.turns.shift() ?? round.heading;
    const head: Square | undefined = round.snake[0];
    if (!head) return "crashed";

    const [rowStep, colStep] = MOVES[round.heading];
    const next: Square = [head[0] + rowStep, head[1] + colStep];
    const eats: boolean = round.food !== undefined && same(next, round.food);

    // Unless it eats, the tail moves away this step, so the head may move into the square the tail is leaving.
    const body: Square[] = eats ? round.snake : round.snake.slice(0, -1);
    if (!inside(next) || body.some((square) => same(square, next))) return "crashed";

    round.snake = [next, ...body];
    if (!eats) return "moved";

    round.score += FOOD_POINTS;
    round.food = placeFood(round.snake);
    return round.food ? "ate" : "full";
}

/** A random free square for the food (not under the snake); undefined if the snake fills the whole board. */
function placeFood(snake: Square[]): Square | undefined {
    const free: Square[] = [];
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLUMNS; col++) {
            const square: Square = [row, col];
            if (!snake.some((part) => same(part, square))) free.push(square);
        }
    }
    return free[Math.floor(Math.random() * free.length)];
}

/** Whether two squares are the same square. */
function same(a: Square, b: Square): boolean {
    return a[0] === b[0] && a[1] === b[1];
}

/** Whether a square is on the board (not past a wall). */
function inside([row, col]: Square): boolean {
    return row >= 0 && row < ROWS && col >= 0 && col < COLUMNS;
}
