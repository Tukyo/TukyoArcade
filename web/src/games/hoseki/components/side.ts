import "../styles/side.css";

import { element } from "../../../shared/ui/element";
import { goal } from "./turns";

import type { Round, SidePanel } from "../types";

/** The side panel next to the board: a gold 宝石, Score, Level, Goal (progress / needed), Moves, and what the buttons do right now. Added to `parent`. */
export function createSide(parent: HTMLElement): SidePanel {
    const scoreValue = element("div", "hoseki-value");
    const levelValue = element("div", "hoseki-value");
    const goalValue = element("div", "hoseki-value");
    const movesValue = element("div", "hoseki-value");
    const hint = element("div", "hoseki-hint");

    const panel = element("div", "hoseki-side");
    panel.append(
        element("div", "hoseki-logo", "宝石"),
        stat("Score", scoreValue),
        stat("Level", levelValue),
        stat("Goal", goalValue),
        stat("Moves", movesValue),
        hint,
    );
    parent.append(panel);

    return {
        // Runs every frame: only touches the page when something actually changed.
        update(round: Round): void {
            show(scoreValue, String(round.score));
            show(levelValue, String(round.level));
            show(goalValue, `${Math.min(round.score - round.levelStart, goal(round))} / ${goal(round)}`);
            show(movesValue, String(round.moves));
            show(hint, round.over ? "" : round.selected ? "Arrow: swap · OK: put down" : "OK: pick up a gem");
        },
    };
}

/** One block of the panel: a small label ("Score") above its number. */
function stat(label: string, content: HTMLElement): HTMLElement {
    const block = element("div", "hoseki-stat");
    block.append(element("div", "hoseki-label", label), content);
    return block;
}

/** Sets `target`'s text, but only if it's different (setting the same text still makes the browser redo work). */
function show(target: HTMLElement, text: string): void {
    if (target.textContent !== text) target.textContent = text;
}
