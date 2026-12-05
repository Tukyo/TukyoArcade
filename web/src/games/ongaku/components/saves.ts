import { SAVES_KEY } from "../config";

import type { Saves } from "../types";

/** What Ongaku has saved on this device, or a fresh start (no offset, no bests) if nothing is saved or it can't be read. */
export function loadSaves(): Saves {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(SAVES_KEY) ?? "null");
        if (saved && typeof saved === "object" && "offsetMs" in saved && "best" in saved) return saved as Saves;
    } catch {
        // A broken save just means starting fresh.
    }
    return { offsetMs: 0, best: {} };
}

/**
 * Keeps `saves` on the device (localStorage: it survives closing the app). If storage isn't available (an Android
 * WebView without DOM storage turned on), the game still works; it just forgets bests and calibration when closed.
 */
export function storeSaves(saves: Saves): void {
    try {
        localStorage.setItem(SAVES_KEY, JSON.stringify(saves));
    } catch (error) {
        console.warn("Ongaku: couldn't save (is DOM storage enabled in the WebView?)", error);
    }
}

/** The key a song's best result on a difficulty is saved under ("Tukyo/Midnight Drive:Medium"). */
export function bestKey(songId: string, difficulty: string): string {
    return `${songId}:${difficulty}`;
}
