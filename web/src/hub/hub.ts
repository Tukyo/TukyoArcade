import "./hub.css";

import logo from "../../../android/app/src/main/res/drawable-xxxhdpi/banner.png";
import { HUB_COLUMNS } from "../config";

import { exit } from "../bridge/bridge";
import { GAMES } from "../games/games";
import { onAction } from "../shared/input/input";
import { element } from "../shared/ui/element";

import type { Game } from "../games/types";
import type { Action } from "../shared/input/types";

/**
 * The hub: the Tukyo Arcade title and a grid of game tiles. Arrows move, OK starts the focused game, Back closes the app
 * (back to TTOS; nothing happens in a PC browser). Safe to call again to re-render.
 */
export function renderHub(root: HTMLElement): void {
    const hub = element("div", "hub");
    const title = element("img", "hub-title");
    title.src = logo;
    title.alt = document.title;

    const grid = element("div", "hub-grid");
    grid.style.setProperty("--columns", String(HUB_COLUMNS));

    const tiles: HTMLButtonElement[] = GAMES.map(createTile);
    grid.append(...tiles);
    hub.append(title, grid);

    root.replaceChildren(hub);

    let focused = 0;
    tiles[focused]?.focus();

    const stop = onAction((action) => {
        if (action === "back") {
            exit();
            return;
        }
        const game: Game | undefined = GAMES[focused];
        if (action === "select" && game) {
            stop();
            play(root, game);
            return;
        }
        focused = move(focused, action, tiles.length);
        tiles[focused]?.focus();
    });
}

/** A game's tile: its banner (or, without one, the title's first letter on a gradient) with the title under it. */
function createTile(game: Game): HTMLButtonElement {
    const tile = element("button", "hub-tile");
    const art = element("div", "hub-tile-art");
    if (game.banner) {
        const banner = element("img", "hub-tile-banner");
        banner.src = game.banner;
        banner.alt = "";
        art.append(banner);
    } else {
        art.classList.add("hub-tile-blank");
        art.textContent = game.title.charAt(0);
    }
    tile.append(art, element("span", "hub-tile-title", game.title));
    return tile;
}

/**
 * Where focus goes from tile `from` on an arrow, in a grid of `count` tiles that's HUB_COLUMNS wide. Stays put at the
 * edges (no wrapping). Down into a shorter last row lands on its last tile, so down always reaches the last row.
 */
function move(from: number, action: Action, count: number): number {
    const column: number = from % HUB_COLUMNS;
    const row: number = Math.floor(from / HUB_COLUMNS);
    const lastRow: number = Math.floor((count - 1) / HUB_COLUMNS);

    if (action === "left" && column > 0) return from - 1;
    if (action === "right" && column < HUB_COLUMNS - 1 && from + 1 < count) return from + 1;
    if (action === "up" && row > 0) return from - HUB_COLUMNS;
    if (action === "down" && row < lastRow) return Math.min(from + HUB_COLUMNS, count - 1);
    return from;
}

/** Hands the screen to `game`. When the game exits, it cleans up and the hub comes back. */
function play(root: HTMLElement, game: Game): void {
    root.replaceChildren();
    const cleanup = game.mount(root, () => {
        cleanup();
        renderHub(root);
    });
}