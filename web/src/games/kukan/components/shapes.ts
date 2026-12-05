import { SHIP } from "../config";

import type { Asteroid, Point, Ship } from "../types";

/**
 * The exact outlines of the ship and the rocks. draw.ts draws these and world.ts collides with these, so what you see
 * is exactly what hits: no invisible edges, no gaps.
 */

/** The ship's hull around (0, 0), pointing right: nose, right wing tip, tail notch, left wing tip (field units). */
export function hullCorners(): Point[] {
    const radius: number = SHIP.radius;
    return [
        { x: radius * SHIP.nose, y: 0 },
        { x: -radius, y: radius * SHIP.wing },
        { x: -radius * SHIP.notch, y: 0 },
        { x: -radius, y: -radius * SHIP.wing },
    ];
}

/** The ship's hull where it flies: turned to its angle, around x, y. */
export function hullAt(ship: Ship, x: number, y: number): Point[] {
    const cos: number = Math.cos(ship.angle);
    const sin: number = Math.sin(ship.angle);
    return hullCorners().map((corner) => ({ x: x + corner.x * cos - corner.y * sin, y: y + corner.x * sin + corner.y * cos }));
}

/** A rock's dented outline around x, y, turned by its tumble. */
export function outlineAt(asteroid: Asteroid, x: number, y: number): Point[] {
    return asteroid.shape.map((reach, corner) => {
        const angle: number = asteroid.angle + (corner * Math.PI * 2) / asteroid.shape.length;
        return { x: x + Math.cos(angle) * asteroid.radius * reach, y: y + Math.sin(angle) * asteroid.radius * reach };
    });
}

/** Whether two outlines overlap: an edge of one crosses an edge of the other, or one lies wholly inside the other. */
export function overlap(a: Point[], b: Point[]): boolean {
    for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < b.length; j++) {
            if (crosses(corner(a, i), corner(a, i + 1), corner(b, j), corner(b, j + 1))) return true;
        }
    }
    return contains(a, corner(b, 0)) || contains(b, corner(a, 0));
}

/** Whether a line from `from` to `to` (a shot's path this frame) touches the outline: it ends inside, or crosses an edge. */
export function pathHits(outline: Point[], from: Point, to: Point): boolean {
    if (contains(outline, to)) return true;
    for (let i = 0; i < outline.length; i++) {
        if (crosses(from, to, corner(outline, i), corner(outline, i + 1))) return true;
    }
    return false;
}

/** Whether `point` is inside the outline. Counts edge crossings of a line going right from it (odd = inside), so dents work too. */
function contains(outline: Point[], point: Point): boolean {
    let inside = false;
    for (let i = 0; i < outline.length; i++) {
        const a: Point = corner(outline, i);
        const b: Point = corner(outline, i + 1);
        if (a.y > point.y !== b.y > point.y && point.x < a.x + ((point.y - a.y) * (b.x - a.x)) / (b.y - a.y)) inside = !inside;
    }
    return inside;
}

/** Whether the lines p1–p2 and p3–p4 cross: each line's ends lie on opposite sides of the other line. */
function crosses(p1: Point, p2: Point, p3: Point, p4: Point): boolean {
    const side = (a: Point, b: Point, c: Point): number => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    return side(p1, p2, p3) * side(p1, p2, p4) < 0 && side(p3, p4, p1) * side(p3, p4, p2) < 0;
}

/** The outline's corner `index`, wrapping round (the corner after the last is the first). */
function corner(outline: Point[], index: number): Point {
    return outline[index % outline.length] ?? { x: 0, y: 0 };
}
