/** A point in field units. */
export interface Point {
    x: number;
    y: number;
}

/** Anything that moves: where it is and its velocity (field units per second). Everything wraps around the field's edges. */
export interface Body extends Point {
    vx: number;
    vy: number;
}

/** The player's ship. */
export interface Ship extends Body {
    /** Where the nose points (radians; 0 = right, -π/2 = up). */
    angle: number;
    /** How fast it's turning right now (radians per second; it winds up while ← or → is held). */
    turn: number;
    /** True while ↑ is held (the engine fires). */
    thrusting: boolean;
    /** False between a crash and the next ship. */
    alive: boolean;
    /** Seconds of shield left (can't be hurt, blinks). */
    shield: number;
    /** Seconds until it can shoot again. */
    cooldown: number;
    /** Seconds until hyperspace works again. */
    hyperCooldown: number;
    /** After a crash: seconds until the next ship may come. */
    respawn: number;
}

/** A shot. */
export interface Bullet extends Body {
    /** Seconds until it fades. */
    life: number;
}

/** A crater on a rock: position and size as shares of the rock's radius (it turns with the rock). */
export interface Crater {
    x: number;
    y: number;
    radius: number;
}

/** A rock. */
export interface Asteroid extends Body {
    /** 0 = large, 1 = medium, 2 = small (an index into ASTEROIDS.sizes). */
    size: number;
    radius: number;
    /** How it's turned (radians) and how fast it tumbles. */
    angle: number;
    spin: number;
    /** Its outline: each corner's distance from the middle, as a share of the radius (the dents make it rocky). */
    shape: number[];
    craters: Crater[];
}

/** Debris: fire (ship explosions and exhaust), dust (rocks), spark (hyperspace). */
export type ParticleKind = "fire" | "dust" | "spark";

/** One bit of debris: it flies, fades, and is gone. */
export interface Particle extends Body {
    life: number;
    /** Its life when it started (for fading). */
    maxLife: number;
    kind: ParticleKind;
}

/** A background star. depth: 0.2 (far: dim, small, barely moves) to 1 (near). phase: where it is in its twinkle. */
export interface Star extends Point {
    depth: number;
    phase: number;
}

/** A message in the middle of the screen ("Wave 2", "Extra ship!") and how long it's been up (seconds). */
export interface Message {
    text: string;
    age: number;
}

/** What the player is doing this frame: turn (-1 left, 0, 1 right), thrust (↑ held), fire (OK held). */
export interface Controls {
    turn: number;
    thrust: boolean;
    fire: boolean;
}

/** One game, from the first wave to game over. OK after game over starts a new one. */
export interface Round {
    ship: Ship;
    bullets: Bullet[];
    asteroids: Asteroid[];
    particles: Particle[];
    stars: Star[];
    wave: number;
    /** After a cleared wave: seconds until the next one starts. */
    waveTimer: number | undefined;
    score: number;
    lives: number;
    /** The score that earns the next extra ship. */
    nextLife: number;
    message: Message | undefined;
    /** True once the last ship is lost. */
    over: boolean;
}

/** The HUD over the field (hud.ts): score, wave, ships left, and the controls at the very start. */
export interface Hud {
    update(round: Round): void;
}

/** The game-over layer (over.ts): hidden while playing, shown with a title and the final score. */
export interface GameOver {
    show(title: string, score: number): void;
    hide(): void;
}
