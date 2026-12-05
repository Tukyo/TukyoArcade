import "./styles/root.css";

import { isHeld, onAction } from "../../shared/input/input";
import { element } from "../../shared/ui/element";
import { createFieldCanvas, drawField } from "./components/draw";
import { createOver } from "./components/over";
import { advance, newRound, shoot, swap } from "./components/play";
import { createSide } from "./components/side";
import { MAX_STEP_MS } from "./config";

import type { Game } from "../types";
import type { GameOver, Round, SidePanel } from "./types";

/**
 * Awa (泡, "bubble"): the bubble shooter. Hold ← → to aim (a dotted guide shows the path), OK shoots, ↓ swaps the
 * loaded bubble with the next. 3+ of a color touching pop, and whatever loses its hold falls. Every few shots the
 * ceiling presses down; bubbles reaching the danger line end the game. Clear the board for the next level. Back
 * returns to the hub.
 */
const awa: Game = {
    title: "Awa",
    mount(container, exit) {
        const root = element("div", "awa");
        container.append(root);
        const canvas: HTMLCanvasElement = createFieldCanvas(root);
        const side: SidePanel = createSide(root);
        const over: GameOver = createOver(root);

        let round: Round = newRound();
        let ended = false;
        let last: number = performance.now();
        let frame = 0;

        /** One frame: everything moves on by the time since the last frame (capped at MAX_STEP_MS), then it's drawn. */
        const loop = (now: number): void => {
            const seconds: number = Math.min(now - last, MAX_STEP_MS) / 1000;
            last = now;
            advance(round, (isHeld("right") ? 1 : 0) - (isHeld("left") ? 1 : 0), seconds);
            if (round.over && !ended) {
                ended = true;
                over.show("Game over", round.score);
            }
            drawField(canvas, round, now);
            side.update(round);
            frame = requestAnimationFrame(loop);
        };

        const stop = onAction((action) => {
            if (action === "back") {
                exit();
                return;
            }
            if (round.over) {
                if (action === "select") {
                    round = newRound();
                    ended = false;
                    over.hide();
                }
                return;
            }
            if (action === "select") shoot(round);
            if (action === "down") swap(round);
        });

        frame = requestAnimationFrame(loop);

        return () => {
            stop();
            cancelAnimationFrame(frame);
        };
    },
};

export default awa;
