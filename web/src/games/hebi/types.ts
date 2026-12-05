/** Which way the snake is heading. */
export type Direction = "up" | "down" | "left" | "right";

/** A square on the board as [row, col]. Row 0 is the top. */
export type Square = [row: number, col: number];

/** What one step did: moved, ate the food, crashed (wall or itself), or filled the whole board (nowhere left for food). */
export type StepResult = "moved" | "ate" | "crashed" | "full";

/** One game, from the first step to game over. OK after game over starts a new one. */
export interface Round {
    /** The snake's squares, head first. */
    snake: Square[];
    /** Where each part was before the last step, so draw.ts can glide it smoothly from there to `snake`. */
    previous: Square[];
    /** The way it moved on its last step. */
    heading: Direction;
    /** Turns pressed since then, used one per step (oldest first). */
    turns: Direction[];
    /** Where the food is; undefined once the board is full. */
    food: Square | undefined;
    score: number;
    /** True once the snake crashed or filled the board. */
    over: boolean;
}

/** The side panel (side.ts): shows the round's score and the snake's length. */
export interface SidePanel {
    update(round: Round): void;
}

/** The game-over layer (over.ts): hidden while playing, shown with a title and the final score. */
export interface GameOver {
    show(title: string, score: number): void;
    hide(): void;
}
