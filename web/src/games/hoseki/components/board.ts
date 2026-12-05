import { COLUMNS, ROWS } from "../config";

import type { Arrival, Cell, ClearPlan, Gem, GemKind, GemPower, Grid, NewSpecial, Pair, Removed } from "../types";

/** The six gem kinds. Colors are --hoseki-<kind> in styles/root.css; shapes are in draw.ts. */
export const KINDS: GemKind[] = ["ruby", "sapphire", "emerald", "topaz", "amethyst", "citrine"];

let lastId = 0;

/** A new gem with its own id. */
export function newGem(kind: GemKind, power: GemPower = "none"): Gem {
    lastId += 1;
    return { id: lastId, kind, power };
}

/** A fresh board with no matches on it and at least one possible swap. */
export function createGrid(): Grid {
    for (;;) {
        const grid: Grid = fill();
        if (findMove(grid)) return grid;
    }
}

/** The gem at `cell`, or null (empty, or off the board). */
export function gemAt(grid: Grid, [row, col]: Cell): Gem | null {
    return grid[row]?.[col] ?? null;
}

/** Whether `cell` is on the board. */
export function inside([row, col]: Cell): boolean {
    return row >= 0 && row < ROWS && col >= 0 && col < COLUMNS;
}

/** Swaps the gems at two cells. */
export function swapCells(grid: Grid, a: Cell, b: Cell): void {
    const first: Gem | null = gemAt(grid, a);
    setGem(grid, a, gemAt(grid, b));
    setGem(grid, b, first);
}

/** Whether the board has any 3+ in a row or column. */
export function hasMatch(grid: Grid): boolean {
    return runs(grid).length > 0;
}

/**
 * What clearing the board's matches does. Every run of 3+ empties. A run of 4 makes a Blast gem and 5+ a Prism, placed
 * on the cell the player swapped (`focus`) if it's in the run, else in the run's middle; a cell in two runs at once
 * (an L or T shape) makes a Blast. Special gems caught in the clear go off: Blast empties the 3×3 around it, Prism every
 * gem of its color, and those can set off more.
 */
export function planClear(grid: Grid, focus: Cell[]): ClearPlan {
    const found: Cell[][] = runs(grid);
    const cleared = new Map<string, Cell>();
    const runsPerCell = new Map<string, number>();
    for (const run of found) {
        for (const cell of run) {
            cleared.set(key(cell), cell);
            runsPerCell.set(key(cell), (runsPerCell.get(key(cell)) ?? 0) + 1);
        }
    }

    const specials: NewSpecial[] = [];
    const taken = new Set<string>();
    const addSpecial = (cell: Cell, power: GemPower): void => {
        const gem: Gem | null = gemAt(grid, cell);
        if (!gem || taken.has(key(cell))) return;
        taken.add(key(cell));
        specials.push({ cell, kind: gem.kind, power });
    };
    for (const run of found) {
        if (run.length < 4) continue;
        const spot: Cell | undefined = run.find((cell) => focus.some((other) => same(other, cell))) ?? run[Math.floor(run.length / 2)];
        if (spot) addSpecial(spot, run.length >= 5 ? "prism" : "blast");
    }
    for (const [cellKey, count] of runsPerCell) {
        const cell: Cell | undefined = cleared.get(cellKey);
        if (count >= 2 && cell) addSpecial(cell, "blast");
    }

    const queue: Cell[] = [...cleared.values()];
    while (queue.length > 0) {
        const cell: Cell | undefined = queue.pop();
        const gem: Gem | null = cell ? gemAt(grid, cell) : null;
        if (!cell || !gem) continue;
        const extra: Cell[] = gem.power === "blast" ? around(cell) : gem.power === "prism" ? cellsOf(grid, gem.kind) : [];
        for (const next of extra) {
            if (cleared.has(key(next)) || !gemAt(grid, next)) continue;
            cleared.set(key(next), next);
            queue.push(next);
        }
    }

    return { cells: [...cleared.values()], specials };
}

/** Empties the plan's cells (returning what was there, for the burst) and puts the new special gems in. */
export function applyClear(grid: Grid, plan: ClearPlan): Removed[] {
    const removed: Removed[] = [];
    for (const cell of plan.cells) {
        const gem: Gem | null = gemAt(grid, cell);
        if (!gem) continue;
        removed.push({ gem, cell });
        setGem(grid, cell, null);
    }
    for (const special of plan.specials) setGem(grid, special.cell, newGem(special.kind, special.power));
    return removed;
}

/**
 * Gems fall into the gaps below them, and new random gems fill each column from the top. Returns the new gems with the
 * row above the board each starts from, so a column's new gems drop in together, stacked like they'd been waiting above.
 */
export function collapse(grid: Grid): Arrival[] {
    const arrivals: Arrival[] = [];
    for (let col = 0; col < COLUMNS; col++) {
        const stack: Gem[] = [];
        for (let row = ROWS - 1; row >= 0; row--) {
            const gem: Gem | null = gemAt(grid, [row, col]);
            if (gem) stack.push(gem);
        }
        const missing: number = ROWS - stack.length;
        for (let row = ROWS - 1; row >= 0; row--) {
            const gem: Gem | undefined = stack[ROWS - 1 - row];
            if (gem) {
                setGem(grid, [row, col], gem);
                continue;
            }
            const fresh: Gem = newGem(randomKind());
            setGem(grid, [row, col], fresh);
            arrivals.push({ gem: fresh, cell: [row, col], startRow: row - missing });
        }
    }
    return arrivals;
}

/** A swap that would make a match, or undefined if there's none (then the board needs a reshuffle). */
export function findMove(grid: Grid): Pair | undefined {
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLUMNS; col++) {
            for (const other of [[row, col + 1], [row + 1, col]] as Cell[]) {
                const here: Cell = [row, col];
                if (!inside(other)) continue;
                swapCells(grid, here, other);
                const works: boolean = hasMatch(grid);
                swapCells(grid, here, other);
                if (works) return [here, other];
            }
        }
    }
    return undefined;
}

/** Mixes the gems' places until the board has no matches and at least one possible swap. */
export function reshuffle(grid: Grid): void {
    const gems: Gem[] = grid.flat().filter((gem): gem is Gem => gem !== null);
    do {
        const left: Gem[] = [...gems];
        for (let row = 0; row < ROWS; row++) {
            for (let col = 0; col < COLUMNS; col++) {
                setGem(grid, [row, col], left.splice(Math.floor(Math.random() * left.length), 1)[0] ?? null);
            }
        }
    } while (hasMatch(grid) || !findMove(grid));
}

/** A board filled with random gems, none making a match: each gem avoids the color that would make 3 with the two left of it or above it. */
function fill(): Grid {
    const grid: Grid = [];
    for (let row = 0; row < ROWS; row++) {
        const line: (Gem | null)[] = [];
        grid.push(line);
        for (let col = 0; col < COLUMNS; col++) {
            const banned = new Set<GemKind>();
            const left: Gem | null | undefined = line[col - 1];
            const farLeft: Gem | null | undefined = line[col - 2];
            if (left && farLeft && left.kind === farLeft.kind) banned.add(left.kind);
            const up: Gem | null = gemAt(grid, [row - 1, col]);
            const farUp: Gem | null = gemAt(grid, [row - 2, col]);
            if (up && farUp && up.kind === farUp.kind) banned.add(up.kind);
            line.push(newGem(randomKind(banned)));
        }
    }
    return grid;
}

/** Every run of 3+ same-color gems, across and down, as its cells. */
function runs(grid: Grid): Cell[][] {
    const found: Cell[][] = [];
    /** Walks `count` lines of `length` cells each; `cellAt(line, index)` says which cell that is. */
    const scan = (count: number, length: number, cellAt: (line: number, index: number) => Cell): void => {
        for (let line = 0; line < count; line++) {
            let start = 0;
            for (let index = 1; index <= length; index++) {
                const first: Gem | null = gemAt(grid, cellAt(line, start));
                const next: Gem | null = index < length ? gemAt(grid, cellAt(line, index)) : null;
                if (first && next && first.kind === next.kind) continue;
                if (first && index - start >= 3) {
                    found.push(Array.from({ length: index - start }, (_, offset): Cell => cellAt(line, start + offset)));
                }
                start = index;
            }
        }
    };
    scan(ROWS, COLUMNS, (row, col) => [row, col]);
    scan(COLUMNS, ROWS, (col, row) => [row, col]);
    return found;
}

/** A random gem kind, avoiding `banned`. */
function randomKind(banned: Set<GemKind> = new Set()): GemKind {
    const allowed: GemKind[] = KINDS.filter((kind) => !banned.has(kind));
    return allowed[Math.floor(Math.random() * allowed.length)] ?? "ruby";
}

/** The board cells in the 3×3 around `cell` (fewer at the edges). */
function around([row, col]: Cell): Cell[] {
    const cells: Cell[] = [];
    for (let rowStep = -1; rowStep <= 1; rowStep++) {
        for (let colStep = -1; colStep <= 1; colStep++) {
            const cell: Cell = [row + rowStep, col + colStep];
            if (inside(cell)) cells.push(cell);
        }
    }
    return cells;
}

/** Every cell holding a gem of `kind`. */
function cellsOf(grid: Grid, kind: GemKind): Cell[] {
    const cells: Cell[] = [];
    grid.forEach((line, row) => line.forEach((gem, col) => {
        if (gem?.kind === kind) cells.push([row, col]);
    }));
    return cells;
}

/** Puts `gem` (or nothing) at `cell`. */
function setGem(grid: Grid, [row, col]: Cell, gem: Gem | null): void {
    const line: (Gem | null)[] | undefined = grid[row];
    if (line) line[col] = gem;
}

/** Whether two cells are the same cell. */
function same(a: Cell, b: Cell): boolean {
    return a[0] === b[0] && a[1] === b[1];
}

/** A cell as text, for Sets and Maps ("3,5"). */
function key([row, col]: Cell): string {
    return `${row},${col}`;
}
