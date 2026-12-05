/** What every game's index.ts exports as default: the hub shows its title and banner on a tile and starts it with mount(). */
export interface Game {
    /** Shown under the game's hub tile. */
    title: string;

    /**
     * The hub tile's art: a 16:9 image (640×360, an Android TV banner at 2×). Filled in by games.ts from the game's
     * assets/img/banner.png; games don't set it. Without one, the tile shows the title's first letter instead.
     */
    banner?: string;

    /**
     * Starts the game inside `container` (the whole screen). The game calls `exit` to return to the hub (e.g. on Back).
     * Returns a function that stops the game and cleans up (timers, key listeners).
     */
    mount(container: HTMLElement, exit: () => void): () => void;
}