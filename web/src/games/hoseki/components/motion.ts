import { EFFECTS, MOTION } from "../config";

import type { Gem, Round, Visual } from "../types";

/** Draws `gem` at `row`, `col` (cells; may be above the board) and `scale` from now on; it eases to its board cell from there. */
export function placeVisual(round: Round, gem: Gem, row: number, col: number, scale = 1): void {
    round.visuals.set(gem.id, { x: col, y: row, vy: 0, scale });
}

/**
 * Moves every gem's drawing toward its board cell: sideways and up at MOTION.swapSpeed, down with gravity (so drops
 * speed up like real falls). New special gems grow to full size. Bursts, sparkles and pop-ups age and go when done.
 */
export function moveVisuals(round: Round, seconds: number): void {
    const onBoard = new Set<number>();
    const slide: number = MOTION.swapSpeed * seconds;
    round.grid.forEach((line, row) => line.forEach((gem, col) => {
        if (!gem) return;
        onBoard.add(gem.id);
        let visual: Visual | undefined = round.visuals.get(gem.id);
        if (!visual) {
            visual = { x: col, y: row, vy: 0, scale: 1 };
            round.visuals.set(gem.id, visual);
        }
        visual.x = toward(visual.x, col, slide);
        if (visual.y < row) {
            visual.vy = Math.max(visual.vy + MOTION.gravity * seconds, MOTION.swapSpeed);
            visual.y = Math.min(row, visual.y + visual.vy * seconds);
            if (visual.y === row) visual.vy = 0;
        } else {
            visual.y = toward(visual.y, row, slide);
            visual.vy = 0;
        }
        visual.scale = toward(visual.scale, 1, MOTION.growSpeed * seconds);
    }));
    for (const id of round.visuals.keys()) {
        if (!onBoard.has(id)) round.visuals.delete(id);
    }

    for (const fading of round.fading) fading.age += seconds;
    round.fading = round.fading.filter((fading) => fading.age * 1000 < MOTION.clearMs);

    for (const spark of round.sparks) {
        spark.x += spark.vx * seconds;
        spark.y += spark.vy * seconds;
        spark.age += seconds;
    }
    round.sparks = round.sparks.filter((spark) => spark.age * 1000 < EFFECTS.sparkLifeMs);

    for (const popup of round.popups) {
        popup.y -= EFFECTS.popupRise * seconds;
        popup.age += seconds;
    }
    round.popups = round.popups.filter((popup) => popup.age * 1000 < EFFECTS.popupMs);
}

/** Whether every gem is drawn exactly on its cell at full size: the board has stopped moving. */
export function settled(round: Round): boolean {
    for (let row = 0; row < round.grid.length; row++) {
        const line = round.grid[row] ?? [];
        for (let col = 0; col < line.length; col++) {
            const gem: Gem | null | undefined = line[col];
            if (!gem) continue;
            const visual: Visual | undefined = round.visuals.get(gem.id);
            if (!visual || visual.x !== col || visual.y !== row || visual.scale !== 1) return false;
        }
    }
    return true;
}

/** `value` moved `step` toward `target`, landing exactly on it instead of overshooting. */
function toward(value: number, target: number, step: number): number {
    if (Math.abs(target - value) <= step) return target;
    return value + Math.sign(target - value) * step;
}
