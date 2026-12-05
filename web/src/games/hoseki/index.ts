import "./styles/root.css";

import { onAction } from "../../shared/input/input";
import { element } from "../../shared/ui/element";
import { createBoardCanvas, drawBoard } from "./components/draw";
import { createOver } from "./components/over";
import { createSide } from "./components/side";
import { advance, arrow, back, newRound, select } from "./components/turns";
import { MAX_STEP_MS } from "./config";

import type { Game } from "../types";
import type { GameOver, Round, SidePanel } from "./types";

/**
 * Hōseki (宝石, "gem"): match 3 or more gems in a row. Arrows move the cursor; OK picks up a gem, then an arrow swaps it
 * with its neighbor (a swap that makes no match slides back). 4 in a row makes a Blast gem, 5 a Prism. Each level gives
 * a set number of moves to reach its goal; running out first is game over. Back puts a picked-up gem down, else returns
 * to the hub. It runs a frame loop for the animations; the game itself waits for the player.
 */
const hoseki: Game = {
    title: "Hōseki",
    mount(container, exit) {
        const root = element("div", "hoseki");
        container.append(root);
        const canvas: HTMLCanvasElement = createBoardCanvas(root);
        const side: SidePanel = createSide(root);
        const over: GameOver = createOver(root);

        let round: Round = newRound();
        let ended = false;
        let last: number = performance.now();
        let frame = 0;

        /** One frame: animations and game steps move on by the time since the last frame (capped), then everything is drawn. */
        const loop = (now: number): void => {
            const seconds: number = Math.min(now - last, MAX_STEP_MS) / 1000;
            last = now;
            advance(round, seconds);
            if (round.over && !ended) {
                ended = true;
                over.show("Out of moves", round.score);
            }
            drawBoard(canvas, round, now);
            side.update(round);
            frame = requestAnimationFrame(loop);
        };

        const stop = onAction((action) => {
            if (action === "back") {
                if (round.over || !back(round)) exit();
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
            if (action === "select") {
                select(round);
            } else {
                arrow(round, action);
            }
        });

        frame = requestAnimationFrame(loop);

        return () => {
            stop();
            cancelAnimationFrame(frame);
        };
    },
};

export default hoseki;
