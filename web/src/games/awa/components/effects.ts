import { BUBBLE, EFFECTS, FIELD, FIELD_WIDTH } from "../config";

import type { Mote, Round } from "../types";

/** EFFECTS.motes little background bubbles at random spots and sizes, each drifting up at its own pace. */
export function createMotes(): Mote[] {
    return Array.from({ length: EFFECTS.motes }, () => ({
        x: Math.random() * FIELD_WIDTH,
        y: Math.random() * FIELD.height,
        radius: 2 + Math.random() * 5,
        speed: EFFECTS.moteSpeed * (0.5 + Math.random() * 0.5),
        phase: Math.random() * Math.PI * 2,
    }));
}

/**
 * Moves the eye candy on by `seconds`: background bubbles drift up (back in at the bottom once they leave the top),
 * pop rings age out, falling bubbles fall faster and faster until they're off the field, and the message ages out.
 */
export function moveEffects(round: Round, seconds: number): void {
    for (const mote of round.motes) {
        mote.y -= mote.speed * seconds;
        if (mote.y < -mote.radius) {
            mote.y = FIELD.height + mote.radius;
            mote.x = Math.random() * FIELD_WIDTH;
        }
    }

    for (const burst of round.bursts) burst.age += seconds;
    round.bursts = round.bursts.filter((burst) => burst.age * 1000 < EFFECTS.popMs);

    for (const falling of round.falling) {
        falling.vy += EFFECTS.dropGravity * seconds;
        falling.x += falling.vx * seconds;
        falling.y += falling.vy * seconds;
    }
    round.falling = round.falling.filter((falling) => falling.y - BUBBLE.radius < FIELD.height);

    if (round.message) {
        round.message.age += seconds;
        if (round.message.age * 1000 >= EFFECTS.messageMs) round.message = undefined;
    }
}
