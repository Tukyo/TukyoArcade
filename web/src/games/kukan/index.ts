import "./styles/root.css";

import { isHeld, onAction } from "../../shared/input/input";
import { element } from "../../shared/ui/element";
import { createFieldCanvas, drawField } from "./components/draw";
import { createHud } from "./components/hud";
import { createOver } from "./components/over";
import { advance, hyperspace, newRound } from "./components/world";
import { MAX_STEP_MS } from "./config";

import type { Game } from "../types";
import type { Controls, GameOver, Hud, Round } from "./types";

/**
 * Kūkan (空間, "space"): fly a ship through an endless field of rocks (every edge wraps to the opposite one). Hold ← →
 * to turn, ↑ to thrust (the ship keeps its momentum), OK to fire; ↓ jumps through hyperspace. Big rocks split into
 * smaller ones; clear a wave for the next. Lose every ship and it's game over (OK plays again). Back returns to the hub.
 */
const kukan: Game = {
    title: "Kūkan",
    mount(container, exit) {
        const root = element("div", "kukan");
        container.append(root);
        const canvas: HTMLCanvasElement = createFieldCanvas(root);
        const hud: Hud = createHud(root);
        const over: GameOver = createOver(root);

        let round: Round = newRound();
        let ended = false;
        let last: number = performance.now();
        let frame = 0;

        /** One frame: everything moves on by the time since the last frame (capped at MAX_STEP_MS), then it's drawn. */
        const loop = (now: number): void => {
            const seconds: number = Math.min(now - last, MAX_STEP_MS) / 1000;
            last = now;
            const controls: Controls = {
                turn: (isHeld("right") ? 1 : 0) - (isHeld("left") ? 1 : 0),
                thrust: isHeld("up"),
                fire: isHeld("select"),
            };
            advance(round, controls, seconds);
            if (round.over && !ended) {
                ended = true;
                over.show("Game over", round.score);
            }
            drawField(canvas, round, now);
            hud.update(round);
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
            if (action === "down") hyperspace(round);
        });

        frame = requestAnimationFrame(loop);

        return () => {
            stop();
            cancelAnimationFrame(frame);
        };
    },
};

export default kukan;
