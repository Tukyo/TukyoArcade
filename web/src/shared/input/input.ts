import { KEY_ACTIONS } from "../../config";

import type { Action } from "./types";

/** Everyone listening right now (onAction): the hub while it's on screen, or the running game. */
const handlers = new Set<(action: Action) => void>();

/**
 * Calls `handler` for every action until the returned function is called. The hub listens while it's on screen and
 * stops when a game starts; the game listens until it ends. Held arrows repeat (the TV and the PC both auto-repeat a
 * held key), so a game gets "left, left, left" while left is held. Held OK and Back don't repeat, so one press is one
 * select (no double start of a game) and one back.
 */
export function onAction(handler: (action: Action) => void): () => void {
    handlers.add(handler);
    return () => handlers.delete(handler);
}

/**
 * Hands `action` to everyone listening. Goes over a copy: a handler that starts a game adds the game's handler, which
 * must not get the same press (OK that started the game would also drop a piece).
 */
function dispatch(action: Action): void {
    for (const handler of [...handlers]) handler(action);
}

window.addEventListener("keydown", (event: KeyboardEvent) => {
    const action: Action | undefined = KEY_ACTIONS[event.key];
    if (!action) return;
    event.preventDefault();
    if (event.repeat && (action === "select" || action === "back")) return;
    dispatch(action);
});

// On the TV, Back never reaches the page as a key: the Android app calls this hook instead (MainActivity.onBack).
window.arcadeBack = (): void => dispatch("back");

/** Actions whose key is down right now (kept up to date from the moment this file loads). */
const held = new Set<Action>();

window.addEventListener("keydown", (event: KeyboardEvent) => {
    const action: Action | undefined = KEY_ACTIONS[event.key];
    if (action) held.add(action);
});
window.addEventListener("keyup", (event: KeyboardEvent) => {
    const action: Action | undefined = KEY_ACTIONS[event.key];
    if (action) held.delete(action);
});
// Keys let go while the page isn't focused never send keyup; forget them so nothing stays "held" forever.
window.addEventListener("blur", () => held.clear());

/**
 * Whether the key for `action` is held down right now. For smooth movement (a paddle slides while left is held), which
 * the repeating presses from onAction can't give: a held key repeats only after a pause, then in bursts.
 */
export function isHeld(action: Action): boolean {
    return held.has(action);
}
