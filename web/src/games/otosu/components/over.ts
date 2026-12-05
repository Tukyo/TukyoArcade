import "../styles/over.css";

import { element } from "../../../shared/ui/element";

import type { GameOver } from "../types";

/** The game-over layer over the whole game: "Game over", the score, and what OK / Back do. Added to `parent`, hidden until show(). */
export function createOver(parent: HTMLElement): GameOver {
    const scoreLine = element("div", "otosu-over-hint");
    const layer = element("div", "otosu-over");
    layer.append(element("div", "otosu-over-title", "Game over"), scoreLine, element("div", "otosu-over-hint", "OK: play again · Back: hub"));
    layer.hidden = true;
    parent.append(layer);

    return {
        show(score: number): void {
            scoreLine.textContent = `Score ${score}`;
            layer.hidden = false;
        },
        hide(): void {
            layer.hidden = true;
        },
    };
}
