/** The bubble colors. Each also has its own faint symbol (draw.ts), so they're easy to tell apart. */
export type BubbleColor = "red" | "orange" | "yellow" | "green" | "blue" | "purple";

/** A grid spot as [row, col]. Row 0 hangs from the ceiling. */
export type Cell = [row: number, col: number];

/** The bubble grid: rows of colors; null = empty. Odd rows are shifted half a bubble right and hold one bubble less. */
export type Grid = (BubbleColor | null)[][];

/** A point in field units. */
export interface Point {
    x: number;
    y: number;
}

/** Something moving: where it is and its velocity (field units per second). */
export interface Body extends Point {
    vx: number;
    vy: number;
}

/** The bubble in flight. */
export interface Shot extends Body {
    color: BubbleColor;
}

/** A popping bubble: a ring that grows and fades where it was (age in seconds). */
export interface Burst extends Point {
    color: BubbleColor;
    age: number;
}

/** A bubble that lost its hold and falls away. */
export interface Falling extends Body {
    color: BubbleColor;
}

/** A little background bubble drifting up through the water. phase: where it is in its sideways wobble. */
export interface Mote extends Point {
    radius: number;
    speed: number;
    phase: number;
}

/** A message in the middle of the field ("Level 2", "+640") and how long it's been up (seconds). */
export interface Message {
    text: string;
    age: number;
}

/** One game, from level 1 to game over. OK after game over starts a new one. */
export interface Round {
    grid: Grid;
    /** How far the ceiling has pressed down (field units). The grid hangs from it. */
    ceiling: number;
    /** Shots left before the ceiling presses down another row. */
    shotsUntilDrop: number;
    level: number;
    /** Where the launcher points: radians from straight up (below 0 = left). */
    aim: number;
    /** How fast it's turning right now (it winds up while ← or → is held). */
    turn: number;
    /** The bubble in the launcher, and the one after it (↓ swaps them). */
    loaded: BubbleColor;
    next: BubbleColor;
    /** The bubble in flight, if any (only one at a time). */
    shot: Shot | undefined;
    bursts: Burst[];
    falling: Falling[];
    motes: Mote[];
    message: Message | undefined;
    score: number;
    /** True once bubbles reach the danger line. */
    over: boolean;
}

/** The side panel (side.ts): score, level, shots until the ceiling drops, and the controls. */
export interface SidePanel {
    update(round: Round): void;
}

/** The game-over layer (over.ts): hidden while playing, shown with a title and the final score. */
export interface GameOver {
    show(title: string, score: number): void;
    hide(): void;
}
