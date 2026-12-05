import { ACCURACY, EFFECTS, ENDING_MS, GRADES, SCORE, TIMING } from "../config";

import type { Judgment, Note, Play } from "../types";

/** A new play of `notes`, its song time 0 at audio-clock time `startAt`, shifted later by `offset` seconds; the audio lasts `duration` seconds. */
export function newPlay(notes: Note[], startAt: number, offset: number, duration: number): Play {
    const lastNote: number = notes.reduce((latest, note) => Math.max(latest, note.end), 0);
    return {
        notes,
        startAt,
        offset,
        endTime: Math.max(lastNote, duration) + ENDING_MS / 1000,
        score: 0,
        combo: 0,
        maxCombo: 0,
        counts: { perfect: 0, great: 0, good: 0, miss: 0 },
        holds: 0,
        flashes: [],
        shown: undefined,
    };
}

/**
 * A press on `lane` at song time `time`: the nearest not-yet-judged note in that lane within the Good window gets
 * judged by how close it was (Perfect, Great or Good). A hold note starts holding. A press with no note near does nothing.
 */
export function press(play: Play, lane: number, time: number): void {
    let nearest: Note | undefined;
    let nearestError = Infinity;
    for (const note of play.notes) {
        if (note.time - time > TIMING.goodMs / 1000) break;
        if (note.lane !== lane || note.judged) continue;
        const error: number = Math.abs(time - note.time);
        if (error * 1000 <= TIMING.goodMs && error < nearestError) {
            nearest = note;
            nearestError = error;
        }
    }
    if (!nearest) return;
    const errorMs: number = nearestError * 1000;
    record(play, nearest, errorMs <= TIMING.perfectMs ? "perfect" : errorMs <= TIMING.greatMs ? "great" : "good");
    if (nearest.hold) nearest.holding = true;
}

/**
 * Keeps judging as time passes (song time `time`): a note that slid past the Good window unpressed is a Miss. A hold
 * note being held finishes (bonus points) once its end is reached, or breaks (combo lost) if its lane is let go
 * (`held(lane)` false) before the last TIMING.holdGraceMs.
 */
export function sweep(play: Play, time: number, held: (lane: number) => boolean): void {
    for (const note of play.notes) {
        if (note.time > time) break;
        if (!note.judged && (time - note.time) * 1000 > TIMING.goodMs) {
            record(play, note, "miss");
            if (note.hold) note.held = false;
        }
        if (!note.holding) continue;
        if (time >= note.end) {
            note.holding = false;
            note.held = true;
            play.holds += 1;
            play.score += SCORE.hold;
        } else if (!held(note.lane)) {
            note.holding = false;
            note.held = (note.end - time) * 1000 <= TIMING.holdGraceMs;
            if (note.held) {
                play.holds += 1;
                play.score += SCORE.hold;
            } else {
                play.combo = 0;
            }
        }
    }
}

/** Ages the hit flashes and the judgment word by `seconds`; finished ones go. */
export function ageEffects(play: Play, seconds: number): void {
    for (const flash of play.flashes) flash.age += seconds;
    play.flashes = play.flashes.filter((flash) => flash.age * 1000 < EFFECTS.flashMs);
    if (play.shown) {
        play.shown.age += seconds;
        if (play.shown.age * 1000 >= EFFECTS.judgmentMs) play.shown = undefined;
    }
}

/** Accuracy so far, 0–100: each judged note counts its ACCURACY weight (a Miss 0), out of the notes judged. 100 before any. */
export function accuracy(play: Play): number {
    const judged: number = play.counts.perfect + play.counts.great + play.counts.good + play.counts.miss;
    if (judged === 0) return 100;
    const earned: number = play.counts.perfect * ACCURACY.perfect + play.counts.great * ACCURACY.great + play.counts.good * ACCURACY.good;
    return (earned / judged) * 100;
}

/** The grade for an accuracy (0–100): the first in GRADES whose minimum it reaches. */
export function gradeOf(percent: number): string {
    return GRADES.find((grade) => percent >= grade.min)?.grade ?? "D";
}

/** Judges `note`: counts it, scores it, keeps the combo going (or breaks it on a Miss), and shows the flash and the word. */
function record(play: Play, note: Note, judgment: Judgment): void {
    note.judged = judgment;
    play.counts[judgment] += 1;
    if (judgment === "miss") {
        play.combo = 0;
    } else {
        play.score += SCORE[judgment];
        play.combo += 1;
        play.maxCombo = Math.max(play.maxCombo, play.combo);
        play.flashes.push({ lane: note.lane, judgment, age: 0 });
    }
    play.shown = { judgment, age: 0 };
}
