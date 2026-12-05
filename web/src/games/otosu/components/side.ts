import "../styles/side.css";

import { prepareCanvas } from "../../../shared/ui/canvas";
import { element } from "../../../shared/ui/element";
import { drawNext } from "./draw";
import { LARGEST } from "./pieces";

import type { Round, SidePanel } from "../types";

/** The side panel next to the board: the "Next" box, Score, Level and Lines. Added to `parent`, which must be on the page. */
export function createSide(parent: HTMLElement): SidePanel {
    const nextCanvas = element("canvas", "otosu-next");
    const scoreValue = element("div", "otosu-value");
    const levelValue = element("div", "otosu-value");
    const linesValue = element("div", "otosu-value");

    const panel = element("div", "otosu-side");
    panel.append(stat("Next", nextCanvas), stat("Score", scoreValue), stat("Level", levelValue), stat("Lines", linesValue));
    parent.append(panel);
    prepareCanvas(nextCanvas, LARGEST, LARGEST);

    return {
        update(round: Round, level: number): void {
            drawNext(nextCanvas, round.next);
            scoreValue.textContent = String(round.score);
            levelValue.textContent = String(level);
            linesValue.textContent = String(round.lines);
        },
    };
}

/** One block of the panel: a small label ("Score") above its content (a number or the "Next" box). */
function stat(label: string, content: HTMLElement): HTMLElement {
    const block = element("div", "otosu-stat");
    block.append(element("div", "otosu-label", label), content);
    return block;
}
