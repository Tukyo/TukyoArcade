import "../styles/hud.css";

import { element } from "../../../shared/ui/element";
import { accuracy } from "./judge";

import type { Hud, Play, Song } from "../types";

/** The HUD over the stage: a progress bar along the top, the song and difficulty top left, score and accuracy top right. Added to `parent`. */
export function createHud(parent: HTMLElement, song: Song, difficulty: string): Hud {
    const progress = element("div", "ongaku-progress");
    const scoreValue = element("div", "ongaku-hud-score");
    const accuracyValue = element("div", "ongaku-hud-accuracy");

    const left = element("div", "ongaku-hud-left");
    left.append(element("div", "ongaku-hud-title", song.title), element("div", "ongaku-hud-sub", `${song.artist} · ${difficulty}`));
    const right = element("div", "ongaku-hud-right");
    right.append(scoreValue, accuracyValue);

    const hud = element("div", "ongaku-hud");
    hud.append(progress, left, right);
    parent.append(hud);

    return {
        // Runs every frame: only touches the page when something actually changed.
        update(play: Play, time: number): void {
            show(scoreValue, play.score.toLocaleString());
            show(accuracyValue, `${accuracy(play).toFixed(1)}%`);
            progress.style.transform = `scaleX(${Math.max(0, Math.min(1, time / play.endTime))})`;
        },
    };
}

/** Sets `target`'s text, but only if it's different (setting the same text still makes the browser redo work). */
function show(target: HTMLElement, text: string): void {
    if (target.textContent !== text) target.textContent = text;
}
