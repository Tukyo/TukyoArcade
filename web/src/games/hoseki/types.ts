/** The six gems. Each has its own color and shape (draw.ts), so they're easy to tell apart from the couch. */
export type GemKind = "ruby" | "sapphire" | "emerald" | "topaz" | "amethyst" | "citrine";

/** A gem's special power. Blast (made by 4 in a row, or an L/T shape): clears the 3×3 around it. Prism (5 in a row): clears every gem of its color. */
export type GemPower = "none" | "blast" | "prism";

/** One gem. Its id lets draw.ts follow it as it slides and falls. */
export interface Gem {
    id: number;
    kind: GemKind;
    power: GemPower;
}

/** A board square as [row, col]. Row 0 is the top. */
export type Cell = [row: number, col: number];

/** The board: rows of gems; null = an empty square (only for a moment, while gems fall). */
export type Grid = (Gem | null)[][];

/** Which way an arrow points. */
export type Direction = "up" | "down" | "left" | "right";

/** Two neighboring cells: a swap, or a hint. */
export type Pair = [Cell, Cell];

/** A special gem a clear creates: where, which color, which power. */
export interface NewSpecial {
    cell: Cell;
    kind: GemKind;
    power: GemPower;
}

/** What one clear does: the cells that empty (including what specials set off), and the special gems it creates. */
export interface ClearPlan {
    cells: Cell[];
    specials: NewSpecial[];
}

/** A gem a clear took off the board, and where it was. */
export interface Removed {
    gem: Gem;
    cell: Cell;
}

/** A new gem dropping in: where it ends up, and the row (above the board) it starts falling from. */
export interface Arrival {
    gem: Gem;
    cell: Cell;
    startRow: number;
}

/** Where a gem is drawn (in cells, its top-left corner): it eases to its board cell. vy: falling speed. scale: 0–1 (new specials grow). */
export interface Visual {
    x: number;
    y: number;
    vy: number;
    scale: number;
}

/** A cleared gem bursting where it was (age in seconds). */
export interface Fading {
    gem: Gem;
    x: number;
    y: number;
    age: number;
}

/** A sparkle flying off a cleared gem (center position and speed in cells; age in seconds). */
export interface Spark {
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    kind: GemKind;
}

/** Floating text: a score ("+60"), or a big message ("Chain ×2", "Level 3!", "Shuffle!"). Centered on x, y (cells). */
export interface Popup {
    text: string;
    x: number;
    y: number;
    age: number;
    big: boolean;
}

/**
 * What the game is doing. idle: waiting for the player. swapping: two gems slide past each other. returning: a swap
 * without a match slides back. clearing: matched gems burst. falling: gems fall into the gaps (then it checks for chains).
 */
export type Phase = "idle" | "swapping" | "returning" | "clearing" | "falling";

/** One game, from the first board to game over. OK after game over starts a new one. */
export interface Round {
    grid: Grid;
    /** Where each gem is drawn, by gem id. */
    visuals: Map<number, Visual>;
    fading: Fading[];
    sparks: Spark[];
    popups: Popup[];
    cursor: Cell;
    /** True while the gem under the cursor is picked up (the next arrow swaps it). */
    selected: boolean;
    phase: Phase;
    /** Seconds since the phase started. */
    phaseTime: number;
    /** The last swap (to slide it back without a match, and to put a special gem where the player swapped). */
    swap: Pair | undefined;
    /** How many clears this move has made so far (chains multiply the points). */
    chain: number;
    score: number;
    level: number;
    /** The score this level's goal counts from. */
    levelStart: number;
    /** Swaps left on this level. */
    moves: number;
    /** Seconds without input while idle; after HINT_MS a possible swap is shown (`hint`). */
    idleTime: number;
    hint: Pair | undefined;
    /** True once the moves ran out before the goal. */
    over: boolean;
}

/** The side panel (side.ts): score, level, goal progress, moves left, and what OK / arrows do right now. */
export interface SidePanel {
    update(round: Round): void;
}

/** The game-over layer (over.ts): hidden while playing, shown with a title and the final score. */
export interface GameOver {
    show(title: string, score: number): void;
    hide(): void;
}
