import { BUBBLE, COLORS, GRID, ROW_HEIGHT } from "../config";

import type { BubbleColor, Cell, Grid, Point } from "../types";

/** Every bubble color, in the order levels add them. Colors are --awa-<color> in styles/root.css. */
export const PALETTE: BubbleColor[] = ["red", "blue", "yellow", "green", "purple", "orange"];

/** How many bubbles fit in `row`: full rows hold GRID.columns, the shifted (odd) rows one less. */
export function rowLength(row: number): number {
    return row % 2 === 0 ? GRID.columns : GRID.columns - 1;
}

/** Whether `cell` is a real spot in the grid. */
export function inGrid([row, col]: Cell): boolean {
    return row >= 0 && row < GRID.rows && col >= 0 && col < rowLength(row);
}

/** The color at `cell`, or null (empty, or not in the grid). */
export function colorAt(grid: Grid, [row, col]: Cell): BubbleColor | null {
    return grid[row]?.[col] ?? null;
}

/** Puts a bubble of `color` (or nothing) at `cell`. */
export function setColor(grid: Grid, [row, col]: Cell, color: BubbleColor | null): void {
    const line: (BubbleColor | null)[] | undefined = grid[row];
    if (line) line[col] = color;
}

/** Where `cell`'s bubble sits, hanging from the ceiling at `ceiling` (odd rows shifted half a bubble right). */
export function center([row, col]: Cell, ceiling: number): Point {
    return {
        x: BUBBLE.radius * (1 + col * 2 + (row % 2)),
        y: ceiling + BUBBLE.radius + row * ROW_HEIGHT,
    };
}

/** The (up to) six spots touching `cell` in the honeycomb. */
export function neighbors([row, col]: Cell): Cell[] {
    const shift: number = row % 2 === 0 ? -1 : 0;
    const around: Cell[] = [
        [row - 1, col + shift],
        [row - 1, col + shift + 1],
        [row, col - 1],
        [row, col + 1],
        [row + 1, col + shift],
        [row + 1, col + shift + 1],
    ];
    return around.filter(inGrid);
}

/** The colors `level` uses: COLORS.start, one more every COLORS.levelsPerColor levels, at most COLORS.max. */
export function levelColors(level: number): BubbleColor[] {
    const count: number = Math.min(COLORS.max, PALETTE.length, COLORS.start + Math.floor((level - 1) / COLORS.levelsPerColor));
    return PALETTE.slice(0, count);
}

/**
 * A fresh grid for `level`: its starting rows filled with its colors. Bubbles often copy a neighbor's color (above or to
 * the left), so the board has small clusters to aim for instead of pure noise.
 */
export function createGrid(level: number): Grid {
    const colors: BubbleColor[] = levelColors(level);
    const filled: number = Math.min(GRID.maxStartRows, GRID.startRows + (level - 1) * GRID.rowsPerLevel);
    const grid: Grid = Array.from({ length: GRID.rows }, (_, row) => Array<BubbleColor | null>(rowLength(row)).fill(null));
    for (let row = 0; row < filled; row++) {
        for (let col = 0; col < rowLength(row); col++) {
            const nearby: BubbleColor[] = neighbors([row, col])
                .filter(([otherRow, otherCol]) => otherRow < row || (otherRow === row && otherCol < col))
                .map((cell) => colorAt(grid, cell))
                .filter((color): color is BubbleColor => color !== null);
            const pool: BubbleColor[] = nearby.length > 0 && Math.random() < 0.45 ? nearby : colors;
            setColor(grid, [row, col], pool[Math.floor(Math.random() * pool.length)] ?? "red");
        }
    }
    return grid;
}

/** Every spot holding a bubble. */
export function occupied(grid: Grid): Cell[] {
    const cells: Cell[] = [];
    grid.forEach((line, row) => line.forEach((color, col) => {
        if (color) cells.push([row, col]);
    }));
    return cells;
}

/** The colors still on the board (the launcher only loads these). */
export function colorsOnBoard(grid: Grid): BubbleColor[] {
    return [...new Set(occupied(grid).map((cell) => colorAt(grid, cell)).filter((color): color is BubbleColor => color !== null))];
}

/** All same-colored bubbles connected to `start` (including it). 3 or more pop. */
export function group(grid: Grid, start: Cell): Cell[] {
    const color: BubbleColor | null = colorAt(grid, start);
    if (!color) return [];
    return connected([start], (cell) => colorAt(grid, cell) === color);
}

/** Bubbles no longer connected to the ceiling through other bubbles: they fall. */
export function floating(grid: Grid): Cell[] {
    const anchored: Cell[] = occupied(grid).filter(([row]) => row === 0);
    const held = new Set(connected(anchored, (cell) => colorAt(grid, cell) !== null).map(key));
    return occupied(grid).filter((cell) => !held.has(key(cell)));
}

/**
 * Where a bubble that stopped at `point` settles: the nearest empty spot it can hang from (in the top row, or touching
 * another bubble). Undefined if there's nowhere (a completely full grid).
 */
export function freeSpot(grid: Grid, point: Point, ceiling: number): Cell | undefined {
    let best: Cell | undefined;
    let bestDistance = Infinity;
    for (let row = 0; row < GRID.rows; row++) {
        for (let col = 0; col < rowLength(row); col++) {
            const cell: Cell = [row, col];
            if (colorAt(grid, cell)) continue;
            const hangs: boolean = row === 0 || neighbors(cell).some((other) => colorAt(grid, other) !== null);
            if (!hangs) continue;
            const spot: Point = center(cell, ceiling);
            const distance: number = Math.hypot(spot.x - point.x, spot.y - point.y);
            if (distance < bestDistance) {
                best = cell;
                bestDistance = distance;
            }
        }
    }
    return best;
}

/** How low the lowest bubble reaches (its bottom edge), or -Infinity with an empty board. */
export function lowestEdge(grid: Grid, ceiling: number): number {
    return Math.max(-Infinity, ...occupied(grid).map((cell) => center(cell, ceiling).y + BUBBLE.radius));
}

/** Every cell reachable from `starts` by stepping to neighbors that pass `allowed` (starts included). */
function connected(starts: Cell[], allowed: (cell: Cell) => boolean): Cell[] {
    const seen = new Map<string, Cell>(starts.map((cell) => [key(cell), cell]));
    const queue: Cell[] = [...starts];
    while (queue.length > 0) {
        const cell: Cell | undefined = queue.pop();
        if (!cell) break;
        for (const next of neighbors(cell)) {
            if (seen.has(key(next)) || !allowed(next)) continue;
            seen.set(key(next), next);
            queue.push(next);
        }
    }
    return [...seen.values()];
}

/** A cell as text, for Sets and Maps ("3,5"). */
function key([row, col]: Cell): string {
    return `${row},${col}`;
}
