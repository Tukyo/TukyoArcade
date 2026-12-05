import "../styles/side.css";

import { element } from "../../../shared/ui/element";

import type { Round, SidePanel } from "../types";

/** The side panel next to the field: an aqua 泡, Score, Level, shots until the ceiling drops, and the controls. Added to `parent`. */
export function createSide(parent: HTMLElement): SidePanel {
    const scoreValue = element("div", "awa-value");
    const levelValue = element("div", "awa-value");
    const dropValue = element("div", "awa-value");

    const panel = element("div", "awa-side");
    panel.append(
        element("div", "awa-logo", "泡"),
        stat("Score", scoreValue),
        stat("Level", levelValue),
        stat("Ceiling drops in", dropValue),
        element("div", "awa-hint", "← → aim · OK shoot · ↓ swap"),
    );
    parent.append(panel);

    return {
        // Runs every frame: only touches the page when something actually changed.
        update(round: Round): void {
            show(scoreValue, String(round.score));
            show(levelValue, String(round.level));
            show(dropValue, round.shotsUntilDrop === 1 ? "1 shot" : `${round.shotsUntilDrop} shots`);
        },
    };
}

/** One block of the panel: a small label ("Score") above its value. */
function stat(label: string, content: HTMLElement): HTMLElement {
    const block = element("div", "awa-stat");
    block.append(element("div", "awa-label", label), content);
    return block;
}

/** Sets `target`'s text, but only if it's different (setting the same text still makes the browser redo work). */
function show(target: HTMLElement, text: string): void {
    if (target.textContent !== text) target.textContent = text;
}
