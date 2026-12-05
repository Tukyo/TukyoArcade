import "../styles/side.css";

import { element } from "../../../shared/ui/element";
import { POWERS, TIMED } from "./powerups";

import type { Round, SidePanel } from "../types";

/**
 * The side panel next to the field: a neon 起こる, Score, Level, Lives, the running power-ups with their seconds left,
 * and a hint for OK ("OK: launch" while a ball rests on the paddle, "Hold OK: laser" while Laser is on). Added to `parent`.
 */
export function createSide(parent: HTMLElement): SidePanel {
    const scoreValue = element("div", "okoru-value");
    const levelValue = element("div", "okoru-value");
    const livesValue = element("div", "okoru-value");
    const powersValue = element("div", "okoru-powers");
    const powersBlock: HTMLElement = stat("Power", powersValue);
    const hint = element("div", "okoru-hint");

    const panel = element("div", "okoru-side");
    panel.append(
        element("div", "okoru-logo", "起こる"),
        stat("Score", scoreValue),
        stat("Level", levelValue),
        stat("Lives", livesValue),
        powersBlock,
        hint,
    );
    parent.append(panel);

    return {
        // Runs every frame: only touches the page when something actually changed.
        update(round: Round): void {
            show(scoreValue, String(round.score));
            show(levelValue, String(round.level));
            show(livesValue, String(round.lives));

            const running: string = TIMED.filter((kind) => round.effects[kind] > 0)
                .map((kind) => `${POWERS[kind].name} ${Math.ceil(round.effects[kind])}`)
                .join("  ·  ");
            show(powersValue, running);
            if (powersBlock.hidden !== (running === "")) powersBlock.hidden = running === "";

            const resting: boolean = !round.over && round.balls.some((ball) => ball.stuck);
            const lasering: boolean = !round.over && round.effects.laser > 0;
            const text: string = resting ? "OK: launch" : lasering ? "Hold OK: laser" : "";
            show(hint, text);
            if (hint.hidden !== (text === "")) hint.hidden = text === "";
        },
    };
}

/** One block of the panel: a small label ("Score") above its content. */
function stat(label: string, content: HTMLElement): HTMLElement {
    const block = element("div", "okoru-stat");
    block.append(element("div", "okoru-label", label), content);
    return block;
}

/** Sets `target`'s text, but only if it's different (setting the same text still makes the browser redo work). */
function show(target: HTMLElement, text: string): void {
    if (target.textContent !== text) target.textContent = text;
}
