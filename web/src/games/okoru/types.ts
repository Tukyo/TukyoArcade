/** A point in field units. */
export interface Point {
    x: number;
    y: number;
}

/** A rectangle in field units: its top-left corner and size. */
export interface Rect extends Point {
    width: number;
    height: number;
}

/** One brick: where it is, and which row it's in (which decides its color). */
export interface Brick extends Rect {
    row: number;
}

/** A ball: its center and velocity (vy below 0 = going up). */
export interface Ball extends Point {
    vx: number;
    vy: number;
    /** True while it rests on the paddle (before a serve, or caught by Catch); OK releases it. */
    stuck: boolean;
    /** While stuck: how far right (or left, below 0) of the paddle's middle it sits. */
    offset: number;
    /** Its last few positions, oldest first, for the motion trail. */
    trail: Point[];
}

/** The power-ups. Wide: bigger paddle. Multi: two extra balls. Slow: slower balls. Laser: hold OK to shoot. Catch: the ball sticks to the paddle. Fire: the ball smashes through bricks. Life: one more ball. */
export type PowerKind = "expand" | "multi" | "slow" | "laser" | "catch" | "fire" | "life";

/** The power-ups that last a while (Multi and Life act once). */
export type TimedPower = "expand" | "slow" | "laser" | "catch" | "fire";

/** How a power-up shows: its name (side panel) and the letter on its capsule. */
export interface PowerInfo {
    name: string;
    letter: string;
}

/** A falling power-up capsule, centered on its x, y. */
export interface Capsule extends Point {
    kind: PowerKind;
}

/** A laser shot: x is its middle, y its bottom end (it flies up). */
export type Shot = Point;

/** A bit flying off a broken brick: it flies, falls and fades out. */
export interface Particle extends Point {
    vx: number;
    vy: number;
    /** Seconds until it's gone. */
    life: number;
    /** The row of the brick it came from (its color). */
    row: number;
}

/** Which way a bounce flips the ball: "x" = sideways (it hit a side), "y" = up/down (it hit a top or bottom). */
export type Axis = "x" | "y";

/** One game, from the first serve to game over. OK after game over starts a new one. */
export interface Round {
    bricks: Brick[];
    /** The paddle's center (it only moves sideways) and its current sideways speed (it has weight). */
    paddleX: number;
    paddleVelocity: number;
    /** Every ball in play (Multi adds more); losing the last one costs a life. */
    balls: Ball[];
    /** The balls' speed; it goes up with every brick hit. */
    speed: number;
    capsules: Capsule[];
    shots: Shot[];
    particles: Particle[];
    /** Seconds left on each timed power-up (0 = off). */
    effects: Record<TimedPower, number>;
    /** Seconds until the laser can fire again. */
    laserCooldown: number;
    lives: number;
    level: number;
    score: number;
    /** True once the last ball is lost. */
    over: boolean;
}

/** The side panel (side.ts): score, level, lives, running power-ups, and a hint for OK. */
export interface SidePanel {
    update(round: Round): void;
}

/** The game-over layer (over.ts): hidden while playing, shown with a title and the final score. */
export interface GameOver {
    show(title: string, score: number): void;
    hide(): void;
}
