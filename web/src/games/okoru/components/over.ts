import "../styles/over.css";

import { element } from "../../../shared/ui/element";

import type { GameOver } from "../types";

/** The game-over layer over the whole game: a title, the score, and what OK / Back do. Added to `parent`, hidden until show(). */
export function createOver(parent: HTMLElement): GameOver {
    const titleLine = element("div", "okoru-over-title");
    const scoreLine = element("div", "okoru-over-hint");
    const layer = element("div", "okoru-over");
    layer.append(titleLine, scoreLine, element("div", "okoru-over-hint", "OK: play again · Back: hub"));
    layer.hidden = true;
    parent.append(layer);

    return {
        show(title: string, score: number): void {
            titleLine.textContent = title;
            scoreLine.textContent = `Score ${score}`;
            layer.hidden = false;
        },
        hide(): void {
            layer.hidden = true;
        },
    };
}
