import { BALL, BRICK_POINTS, BRICKS, EFFECTS, FIELD, LASER, LIVES, PADDLE, POWERUPS } from "../config";
import { aim, keepSteep, restingBall, serveDegrees, setSpeed } from "./ball";
import { clamp, overlaps } from "./math";
import { carryBalls, movePaddle, paddleRect, paddleWidth } from "./paddle";
import { maybeDrop, moveCapsules, noEffects, tickEffects } from "./powerups";

import type { Axis, Ball, Brick, Rect, Round, Shot } from "../types";

/** A new game: level 1, every life, a fresh wall, and one ball resting on the paddle. */
export function newRound(): Round {
    const round: Round = {
        bricks: buildWall(),
        paddleX: FIELD.width / 2,
        paddleVelocity: 0,
        balls: [restingBall(0)],
        speed: levelSpeed(1),
        capsules: [],
        shots: [],
        particles: [],
        effects: noEffects(),
        laserCooldown: 0,
        lives: LIVES,
        level: 1,
        score: 0,
        over: false,
    };
    carryBalls(round);
    return round;
}

/**
 * OK: serves every ball resting on the paddle. Where it sits decides the direction, like a bounce (off-center leans
 * that way); a ball in the middle leaves at a random slant, so no two serves are the same.
 */
export function release(round: Round): void {
    for (const ball of round.balls) {
        if (!ball.stuck) continue;
        ball.stuck = false;
        const share: number = ball.offset / (paddleWidth(round) / 2);
        aim(ball, round.speed, Math.abs(share) > 0.1 ? share * BALL.maxBounceDegrees : serveDegrees());
    }
}

/**
 * Moves everything on by `seconds`: the paddle (`move`: -1 left, 0 none, 1 right), the power-up timers, the balls (in
 * small steps, never more than their radius at a time, so a fast ball can't skip through a brick), laser shots (fired
 * while `firing` and Laser is on), capsules and particles. Losing the last ball costs a life; breaking the last brick
 * starts the next level.
 */
export function advance(round: Round, seconds: number, move: number, firing: boolean): void {
    movePaddle(round, seconds, move);
    tickEffects(round, seconds);
    carryBalls(round);

    const ballSeconds: number = seconds * (round.effects.slow > 0 ? POWERUPS.slowFactor : 1);
    for (const ball of [...round.balls]) {
        if (!ball.stuck) {
            const steps: number = Math.max(1, Math.ceil((Math.hypot(ball.vx, ball.vy) * ballSeconds) / BALL.radius));
            for (let step = 0; step < steps && !ball.stuck && round.balls.includes(ball); step++) {
                moveBall(round, ball, ballSeconds / steps);
            }
        }
        ball.trail = ball.stuck ? [] : [...ball.trail, { x: ball.x, y: ball.y }].slice(-EFFECTS.trail);
    }

    round.laserCooldown = Math.max(0, round.laserCooldown - seconds);
    if (firing && round.effects.laser > 0 && round.laserCooldown === 0) fire(round);
    moveShots(round, seconds);
    moveCapsules(round, seconds);
    moveParticles(round, seconds);

    if (round.balls.length === 0) {
        loseLife(round);
    } else if (round.bricks.length === 0) {
        nextLevel(round);
    }
}

/** A laser shot as a rectangle (x is its middle, y its bottom end). */
export function shotRect(shot: Shot): Rect {
    return { x: shot.x - LASER.width / 2, y: shot.y - LASER.height, width: LASER.width, height: LASER.height };
}

/**
 * One small step of one ball. It bounces off the walls; off the paddle (where it hits, plus the paddle's own movement,
 * decides the angle; with Catch it sticks instead); off the brick it hit first (which breaks; with Fire it smashes
 * straight through instead); or falls past the paddle and is gone.
 */
function moveBall(round: Round, ball: Ball, seconds: number): void {
    const fromX: number = ball.x;
    const fromY: number = ball.y;
    ball.x += ball.vx * seconds;
    ball.y += ball.vy * seconds;

    if (ball.x < BALL.radius) {
        ball.x = BALL.radius;
        ball.vx = Math.abs(ball.vx);
    }
    if (ball.x > FIELD.width - BALL.radius) {
        ball.x = FIELD.width - BALL.radius;
        ball.vx = -Math.abs(ball.vx);
    }
    if (ball.y < BALL.radius) {
        ball.y = BALL.radius;
        ball.vy = Math.abs(ball.vy);
    }

    // The paddle only catches a falling ball that was still above it (one that slipped past its end stays lost).
    const paddle: Rect = paddleRect(round);
    if (ball.vy > 0 && fromY <= paddle.y && touches(ball, paddle)) {
        ball.y = paddle.y - BALL.radius;
        if (round.effects.catch > 0) {
            ball.stuck = true;
            ball.offset = ball.x - round.paddleX;
            ball.vx = 0;
            ball.vy = 0;
            return;
        }
        // Middle = straight up, edges = up to maxBounceDegrees sideways; a moving paddle bends it further its way (spin).
        const offset: number = clamp((ball.x - round.paddleX) / (paddle.width / 2), -1, 1);
        const spin: number = (round.paddleVelocity / PADDLE.speed) * PADDLE.spinDegrees;
        aim(ball, round.speed, clamp(offset * BALL.maxBounceDegrees + spin, -BALL.maxBounceDegrees, BALL.maxBounceDegrees));
        return;
    }

    const brick: Brick | undefined = nearestTouched(round.bricks, ball, fromX, fromY);
    if (brick) {
        if (round.effects.fire === 0) {
            if (entryAxis(brick, fromX, fromY, ball.vx, ball.vy) === "x") {
                ball.vx = -ball.vx;
            } else {
                ball.vy = -ball.vy;
            }
            // Back to where it was this step, so it never ends up inside a brick.
            ball.x = fromX;
            ball.y = fromY;
        }
        breakBrick(round, brick);
        round.speed = Math.min(BALL.maxSpeed, round.speed * BALL.speedUp);
        setSpeed(ball, round.speed);
        keepSteep(ball);
        return;
    }

    if (ball.y - BALL.radius > FIELD.height) round.balls.splice(round.balls.indexOf(ball), 1);
}

/** Of the bricks the ball touches, the one nearest to where it came from: the one it really hit first. */
function nearestTouched(bricks: Brick[], ball: Ball, fromX: number, fromY: number): Brick | undefined {
    let nearest: Brick | undefined;
    let nearestDistance = Infinity;
    for (const brick of bricks) {
        if (!touches(ball, brick)) continue;
        const distance: number = (brick.x + brick.width / 2 - fromX) ** 2 + (brick.y + brick.height / 2 - fromY) ** 2;
        if (distance < nearestDistance) {
            nearest = brick;
            nearestDistance = distance;
        }
    }
    return nearest;
}

/**
 * Which side of `brick` the ball came in through. Grow the brick by the ball's radius and ask when the ball's center
 * (moving from fromX, fromY) crossed into it on each axis: the axis it crossed last is the one it hit. Crossing the
 * left/right edges last means it hit a side (flip sideways), the top/bottom edges last means a top or bottom (flip up/down).
 */
function entryAxis(brick: Rect, fromX: number, fromY: number, vx: number, vy: number): Axis {
    const radius: number = BALL.radius;
    const entryX: number =
        vx > 0 ? (brick.x - radius - fromX) / vx : vx < 0 ? (brick.x + brick.width + radius - fromX) / vx : -Infinity;
    const entryY: number =
        vy > 0 ? (brick.y - radius - fromY) / vy : vy < 0 ? (brick.y + brick.height + radius - fromY) / vy : -Infinity;
    return entryX > entryY ? "x" : "y";
}

/** A brick breaks: it's gone, scores (times the level), bursts into particles and maybe drops a power-up. */
function breakBrick(round: Round, brick: Brick): void {
    round.bricks.splice(round.bricks.indexOf(brick), 1);
    round.score += BRICK_POINTS * round.level;
    for (let index = 0; index < EFFECTS.particles; index++) {
        const angle: number = Math.random() * Math.PI * 2;
        const speed: number = EFFECTS.particleSpeed * (0.4 + Math.random() * 0.6);
        round.particles.push({
            x: brick.x + Math.random() * brick.width,
            y: brick.y + Math.random() * brick.height,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: EFFECTS.particleLifeMs / 1000,
            row: brick.row,
        });
    }
    maybeDrop(round, brick);
}

/** Laser: two shots at once, one from each end of the paddle. */
function fire(round: Round): void {
    const paddle: Rect = paddleRect(round);
    round.shots.push({ x: paddle.x + paddle.height, y: paddle.y }, { x: paddle.x + paddle.width - paddle.height, y: paddle.y });
    round.laserCooldown = LASER.cooldownMs / 1000;
}

/** Laser shots fly up; a shot that touches a brick breaks it and is used up. */
function moveShots(round: Round, seconds: number): void {
    for (const shot of [...round.shots]) {
        shot.y -= LASER.speed * seconds;
        const rect: Rect = shotRect(shot);
        const brick: Brick | undefined = round.bricks.find((candidate) => overlaps(rect, candidate));
        if (brick) breakBrick(round, brick);
        if (brick || rect.y + rect.height < 0) round.shots.splice(round.shots.indexOf(shot), 1);
    }
}

/** Particles fly, fall and fade; faded ones are gone. */
function moveParticles(round: Round, seconds: number): void {
    for (const particle of round.particles) {
        particle.x += particle.vx * seconds;
        particle.y += particle.vy * seconds;
        particle.vy += EFFECTS.particleGravity * seconds;
        particle.life -= seconds;
    }
    round.particles = round.particles.filter((particle) => particle.life > 0);
}

/** The last ball is gone: one life less, power-ups end. With lives left, a new ball waits on the paddle; else game over. */
function loseLife(round: Round): void {
    round.lives -= 1;
    round.capsules = [];
    round.shots = [];
    round.effects = noEffects();
    if (round.lives === 0) {
        round.over = true;
        return;
    }
    round.speed = levelSpeed(round.level);
    round.balls = [restingBall(0)];
    carryBalls(round);
}

/** Wall cleared: one level up, a fresh wall, a slightly faster start speed, power-ups end, one ball back on the paddle. */
function nextLevel(round: Round): void {
    round.level += 1;
    round.bricks = buildWall();
    round.capsules = [];
    round.shots = [];
    round.effects = noEffects();
    round.speed = levelSpeed(round.level);
    round.balls = [restingBall(0)];
    carryBalls(round);
}

/** A full wall: BRICKS.rows × BRICKS.columns bricks, spread evenly between the side margins. */
function buildWall(): Brick[] {
    const width: number = (FIELD.width - 2 * BRICKS.side - (BRICKS.columns - 1) * BRICKS.gap) / BRICKS.columns;
    const bricks: Brick[] = [];
    for (let row = 0; row < BRICKS.rows; row++) {
        for (let col = 0; col < BRICKS.columns; col++) {
            bricks.push({
                x: BRICKS.side + col * (width + BRICKS.gap),
                y: BRICKS.top + row * (BRICKS.height + BRICKS.gap),
                width,
                height: BRICKS.height,
                row,
            });
        }
    }
    return bricks;
}

/** The balls' start speed on `level`: startSpeed, levelSpeedUp faster per level after the first, never above maxSpeed. */
function levelSpeed(level: number): number {
    return Math.min(BALL.maxSpeed, BALL.startSpeed * BALL.levelSpeedUp ** (level - 1));
}

/** Whether the ball (a circle) overlaps `rect`: the rectangle's point nearest the ball's center is within its radius. */
function touches(ball: Ball, rect: Rect): boolean {
    const nearestX: number = clamp(ball.x, rect.x, rect.x + rect.width);
    const nearestY: number = clamp(ball.y, rect.y, rect.y + rect.height);
    return (ball.x - nearestX) ** 2 + (ball.y - nearestY) ** 2 < BALL.radius ** 2;
}
