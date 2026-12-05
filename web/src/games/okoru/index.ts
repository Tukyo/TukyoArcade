import "./styles/root.css";

import { isHeld, onAction } from "../../shared/input/input";
import { element } from "../../shared/ui/element";
import { createFieldCanvas, drawField } from "./components/draw";
import { createOver } from "./components/over";
import { advance, newRound, release } from "./components/physics";
import { createSide } from "./components/side";
import { MAX_STEP_MS } from "./config";

import type { Game } from "../types";
import type { GameOver, Round, SidePanel } from "./types";

/**
 * Okoru: the brick breaker. Hold left/right to slide the paddle (a moving paddle puts spin on the ball), OK serves the
 * ball, break every brick for the next level. Broken bricks sometimes drop power-ups; with Laser, hold OK to shoot.
 * Lose every ball and it's game over (OK plays again). Back returns to the hub.
 * Unlike Otosu and Hebi (which move in steps on a timer), it runs a frame loop: everything moves smoothly every frame.
 */
const okoru: Game = {
    title: "Okoru",
    mount(container, exit) {
        const root = element("div", "okoru");
        container.append(root);
        const canvas: HTMLCanvasElement = createFieldCanvas(root);
        const side: SidePanel = createSide(root);
        const over: GameOver = createOver(root);

        let round: Round = newRound();
        let last: number = performance.now();
        let frame = 0;

        /** One frame: move everything by the time since the last frame (capped at MAX_STEP_MS), then draw. */
        const loop = (now: number): void => {
            const seconds: number = Math.min(now - last, MAX_STEP_MS) / 1000;
            last = now;
            if (!round.over) {
                const move: number = (isHeld("right") ? 1 : 0) - (isHeld("left") ? 1 : 0);
                advance(round, seconds, move, isHeld("select"));
                if (round.over) over.show("Game over", round.score);
            }
            drawField(canvas, round);
            side.update(round);
            frame = requestAnimationFrame(loop);
        };

        const stop = onAction((action) => {
            if (action === "back") {
                exit();
                return;
            }
            if (action !== "select") return;
            if (round.over) {
                round = newRound();
                over.hide();
            } else {
                release(round);
            }
        });

        frame = requestAnimationFrame(loop);

        return () => {
            stop();
            cancelAnimationFrame(frame);
        };
    },
};

export default okoru;
