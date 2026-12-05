import "../styles/over.css";

import { element } from "../../../shared/ui/element";

import type { GameOver } from "../types";

/** The game-over layer over the whole game: a title, the score, and what OK / Back do. Added to `parent`, hidden until show(). */
export function createOver(parent: HTMLElement): GameOver {
    const titleLine = element("div", "hoseki-over-title");
    const scoreLine = element("div", "hoseki-over-hint");
    const layer = element("div", "hoseki-over");
    layer.append(titleLine, scoreLine, element("div", "hoseki-over-hint", "OK: play again · Back: hub"));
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
