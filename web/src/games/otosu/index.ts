import "./styles/root.css";

import { onAction } from "../../shared/input/input";
import { element } from "../../shared/ui/element";
import { clearLines, createBoard, dropped, fits, lock, spawn, turned } from "./components/board";
import { createBoardCanvas, drawBoard } from "./components/draw";
import { createOver } from "./components/over";
import { createDealer } from "./components/pieces";
import { createSide } from "./components/side";
import { FALL, HARD_DROP_POINTS, LINE_SCORES, LINES_PER_LEVEL, SOFT_DROP_POINTS } from "./config";

import type { Game } from "../types";
import type { GameOver, Piece, PieceKind, Round, SidePanel } from "./types";

/**
 * Otosu (落とす, "to drop"): the falling-blocks game.
 * Left/right move, up turns, down drops faster (soft drop), OK drops straight to the bottom (hard drop), Back returns to the hub.
 */
const otosu: Game = {
    title: "Otosu",
    mount(container, exit) {
        const root = element("div", "otosu");
        container.append(root);
        const boardCanvas: HTMLCanvasElement = createBoardCanvas(root);
        const side: SidePanel = createSide(root);
        const over: GameOver = createOver(root);

        const deal: () => PieceKind = createDealer();
        const newRound = (): Round => ({ board: createBoard(), piece: spawn(deal()), next: deal(), score: 0, lines: 0, over: false });
        let round: Round = newRound();
        let timer: number | undefined;

        /** The level: 1 at the start, one more every LINES_PER_LEVEL cleared lines. */
        const level = (): number => 1 + Math.floor(round.lines / LINES_PER_LEVEL);

        /** Redraws everything: the board with the ghost and the falling piece, the "Next" box and the numbers. */
        const render = (): void => {
            const piece: Piece | undefined = round.over ? undefined : round.piece;
            drawBoard(boardCanvas, round.board, piece, piece && dropped(round.board, piece));
            side.update(round, level());
        };

        /** (Re)starts gravity: one row down after the current level's wait. Moving down by hand restarts it, so the piece never drops twice in a row. */
        const fall = (): void => {
            clearTimeout(timer);
            if (round.over) return;
            const waitMs: number = Math.max(FALL.minMs, FALL.startMs * FALL.speedUp ** (level() - 1));
            timer = window.setTimeout(() => down(0), waitMs);
        };

        /** The piece locks where it is: full lines clear and score, the next piece comes in; if it doesn't fit, the game is over. */
        const land = (): void => {
            lock(round.board, round.piece);
            const cleared: number = clearLines(round.board);
            round.score += (LINE_SCORES[cleared] ?? 0) * level();
            round.lines += cleared;
            round.piece = spawn(round.next);
            round.next = deal();
            if (!fits(round.board, round.piece)) {
                round.over = true;
                over.show(round.score);
            }
        };

        /** One row down, worth `points` (0 for gravity); if the piece can't go further, it lands. */
        const down = (points: number): void => {
            const below: Piece = { ...round.piece, row: round.piece.row + 1 };
            if (fits(round.board, below)) {
                round.piece = below;
                round.score += points;
            } else {
                land();
            }
            fall();
            render();
        };

        /** Straight to the bottom (where the ghost is), HARD_DROP_POINTS per row, and lands right away. */
        const hardDrop = (): void => {
            const landed: Piece = dropped(round.board, round.piece);
            round.score += (landed.row - round.piece.row) * HARD_DROP_POINTS;
            round.piece = landed;
            land();
            fall();
            render();
        };

        /** One square left (-1) or right (1), if there's room. */
        const shift = (by: number): void => {
            const moved: Piece = { ...round.piece, col: round.piece.col + by };
            if (fits(round.board, moved)) round.piece = moved;
            render();
        };

        /** A quarter turn clockwise, nudged off walls if needed; stays as it is if it can't turn here. */
        const turn = (): void => {
            round.piece = turned(round.board, round.piece) ?? round.piece;
            render();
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
                    fall();
                    render();
                }
                return;
            }
            switch (action) {
                case "left":
                    shift(-1);
                    break;
                case "right":
                    shift(1);
                    break;
                case "up":
                    turn();
                    break;
                case "down":
                    down(SOFT_DROP_POINTS);
                    break;
                case "select":
                    hardDrop();
                    break;
            }
        });

        fall();
        render();

        return () => {
            stop();
            clearTimeout(timer);
        };
    },
};

export default otosu;
