import "../styles/hud.css";

import { element } from "../../../shared/ui/element";

import type { Hud, Round } from "../types";

/**
 * The HUD laid over the field: top left 空間 and the score, top right the wave and the ships left (one ▲ each), and the
 * controls along the bottom until the first rock breaks. Added to `parent`.
 */
export function createHud(parent: HTMLElement): Hud {
    const scoreValue = element("div", "kukan-value");
    const waveValue = element("div", "kukan-value");
    const shipsValue = element("div", "kukan-ships");
    const controls = element("div", "kukan-controls", "← → turn  ·  ↑ thrust  ·  OK fire  ·  ↓ hyperspace");

    const left = element("div", "kukan-hud-left");
    left.append(element("div", "kukan-logo", "空間"), stat("Score", scoreValue));
    const right = element("div", "kukan-hud-right");
    right.append(stat("Wave", waveValue), stat("Ships", shipsValue));

    const hud = element("div", "kukan-hud");
    hud.append(left, right, controls);
    parent.append(hud);

    return {
        // Runs every frame: only touches the page when something actually changed.
        update(round: Round): void {
            show(scoreValue, String(round.score));
            show(waveValue, String(round.wave));
            show(shipsValue, "▲".repeat(Math.max(0, round.lives)));
            const learning: boolean = round.wave === 1 && round.score === 0 && !round.over;
            if (controls.hidden === learning) controls.hidden = !learning;
        },
    };
}

/** A small label ("Score") above its value. */
function stat(label: string, content: HTMLElement): HTMLElement {
    const block = element("div", "kukan-stat");
    block.append(element("div", "kukan-label", label), content);
    return block;
}

/** Sets `target`'s text, but only if it's different (setting the same text still makes the browser redo work). */
function show(target: HTMLElement, text: string): void {
    if (target.textContent !== text) target.textContent = text;
}
