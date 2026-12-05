import "../styles/play.css";

import { isHeld } from "../../../shared/input/input";
import { element } from "../../../shared/ui/element";
import { SCROLL } from "../config";
import { audio, loadBuffer, playBuffer } from "./audio";
import { freshNotes } from "./chart";
import { createStageCanvas, drawStage } from "./draw";
import { createHud } from "./hud";
import { accuracy, ageEffects, gradeOf, newPlay, press, sweep } from "./judge";
import { LANE_ACTIONS } from "./lanes";

import type { Play, PlayHandlers, Playback, Saves, Screen, SongEntry } from "../types";

/**
 * The play screen: loads the song's audio, starts it SCROLL.leadInMs later (so the first notes can fall in), and runs
 * the stage every frame, timed by the audio clock. Arrows hit their lanes (a held arrow doesn't re-hit: only a fresh
 * press counts). Back quits to the song list; when the song is over, the result goes to `handlers.onEnd`.
 */
export function openPlay(root: HTMLElement, entry: SongEntry, difficulty: string, saves: Saves, handlers: PlayHandlers): Screen {
    const layer = element("div", "ongaku-play");
    const loading = element("div", "ongaku-loading", "Loading…");
    layer.append(loading);
    root.append(layer);

    /** Lanes whose arrow is down right now (pressed, not yet let go). */
    const pressed = new Set<number>();
    let play: Play | undefined;
    let playback: Playback | undefined;
    let frame = 0;
    let closed = false;

    /** Where the song is now (seconds), by the audio clock, with the chart's offset applied. */
    const songTime = (current: Play): number => audio().currentTime - current.startAt - current.offset;

    loadBuffer(entry.song.audioUrl)
        .then((buffer) => {
            if (closed) return;
            loading.remove();
            const canvas: HTMLCanvasElement = createStageCanvas(layer);
            const hud = createHud(layer, entry.song, difficulty);
            const startAt: number = audio().currentTime + SCROLL.leadInMs / 1000;
            const current: Play = newPlay(freshNotes(entry.charts[difficulty] ?? []), startAt, saves.offsetMs / 1000, buffer.duration);
            playback = playBuffer(buffer, startAt);
            play = current;
            const analyser: AnalyserNode = playback.analyser;
            const spectrum = new Uint8Array(analyser.frequencyBinCount);
            let last: number = performance.now();

            const loop = (now: number): void => {
                const seconds: number = (now - last) / 1000;
                last = now;
                for (const lane of [...pressed]) {
                    const action = LANE_ACTIONS[lane];
                    if (!action || !isHeld(action)) pressed.delete(lane);
                }
                const time: number = songTime(current);
                sweep(current, time, (lane) => pressed.has(lane));
                ageEffects(current, seconds);
                analyser.getByteFrequencyData(spectrum);
                drawStage(canvas, current, time, spectrum, pressed, now);
                hud.update(current, time);
                if (time >= current.endTime) {
                    const percent: number = accuracy(current);
                    handlers.onEnd({
                        title: entry.song.title,
                        artist: entry.song.artist,
                        difficulty,
                        score: current.score,
                        accuracy: percent,
                        grade: gradeOf(percent),
                        counts: current.counts,
                        maxCombo: current.maxCombo,
                    });
                    return;
                }
                frame = requestAnimationFrame(loop);
            };
            frame = requestAnimationFrame(loop);
        })
        .catch((error: unknown) => {
            console.warn("Ongaku: couldn't load the song's audio", error);
            loading.textContent = "Couldn't load this song's audio. Back: songs";
        });

    return {
        action(action): void {
            if (action === "back") {
                handlers.onQuit();
                return;
            }
            const lane: number = LANE_ACTIONS.indexOf(action);
            if (!play || lane < 0 || pressed.has(lane)) return;
            pressed.add(lane);
            press(play, lane, songTime(play));
        },
        close(): void {
            closed = true;
            cancelAnimationFrame(frame);
            try {
                playback?.source.stop();
            } catch {
                // Already stopped: nothing to do.
            }
            layer.remove();
        },
    };
}
