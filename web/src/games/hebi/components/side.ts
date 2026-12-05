import "../styles/side.css";

import { element } from "../../../shared/ui/element";

import type { Round, SidePanel } from "../types";

/** The side panel next to the board: a big 蛇, then Score and Length. Added to `parent`. */
export function createSide(parent: HTMLElement): SidePanel {
    const scoreValue = element("div", "hebi-value");
    const lengthValue = element("div", "hebi-value");

    const panel = element("div", "hebi-side");
    panel.append(element("div", "hebi-logo", "蛇"), stat("Score", scoreValue), stat("Length", lengthValue));
    parent.append(panel);

    return {
        update(round: Round): void {
            scoreValue.textContent = String(round.score);
            lengthValue.textContent = String(round.snake.length);
        },
    };
}

/** One block of the panel: a small label ("Score") above its number. */
function stat(label: string, content: HTMLElement): HTMLElement {
    const block = element("div", "hebi-stat");
    block.append(element("div", "hebi-label", label), content);
    return block;
}
