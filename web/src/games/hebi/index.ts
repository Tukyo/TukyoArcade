import "./styles/root.css";

import { onAction } from "../../shared/input/input";
import { element } from "../../shared/ui/element";
import { createBoardCanvas, drawBoard } from "./components/draw";
import { createOver } from "./components/over";
import { createSide } from "./components/side";
import { newRound, queueTurn, step } from "./components/snake";
import { START_LENGTH, STEP } from "./config";

import type { Game } from "../types";
import type { GameOver, Round, SidePanel, StepResult } from "./types";

/**
 * Hebi (蛇, "snake"): steer the snake to the food; every bite makes it longer and faster. Hitting a wall or itself ends
 * the game. The arrows steer, Back returns to the hub, OK after game over starts again.
 */
const hebi: Game = {
    title: "Hebi",
    mount(container, exit) {
        const root = element("div", "hebi");
        container.append(root);
        const boardCanvas: HTMLCanvasElement = createBoardCanvas(root);
        const side: SidePanel = createSide(root);
        const over: GameOver = createOver(root);

        let round: Round = newRound();
        let timer: number | undefined;
        let frame = 0;
        /** When the current step started, and how long it lasts: draw.ts glides the snake across it. */
        let stepStarted: number = performance.now();
        let stepMs: number = STEP.startMs;

        /** Every frame: draws the board with the snake glided as far into the current step as time says. */
        const loop = (now: number): void => {
            const progress: number = round.over ? 1 : Math.min(1, (now - stepStarted) / stepMs);
            drawBoard(boardCanvas, round, progress, now);
            frame = requestAnimationFrame(loop);
        };

        /** Waits one step's time (shorter the more food the snake has eaten), then takes the step. Stops once the game is over. */
        const schedule = (): void => {
            clearTimeout(timer);
            if (round.over) return;
            const eaten: number = round.snake.length - START_LENGTH;
            stepMs = Math.max(STEP.minMs, STEP.startMs * STEP.speedUp ** eaten);
            stepStarted = performance.now();
            timer = window.setTimeout(tick, stepMs);
        };

        /** One step; a crash or a full board ends the game. */
        const tick = (): void => {
            const result: StepResult = step(round);
            if (result === "crashed" || result === "full") {
                round.over = true;
                over.show(result === "full" ? "You filled the board!" : "Game over", round.score);
            }
            side.update(round);
            schedule();
        };

        const stop = onAction((action) => {
            if (action === "back") {
                exit();
                return;
            }
            if (round.over) {
                if (action === "select") {
                    round = newRound();
                    over.hide();
                    side.update(round);
                    schedule();
                }
                return;
            }
            if (action !== "select") queueTurn(round, action);
        });

        side.update(round);
        schedule();
        frame = requestAnimationFrame(loop);

        return () => {
            stop();
            clearTimeout(timer);
            cancelAnimationFrame(frame);
        };
    },
};

export default hebi;
