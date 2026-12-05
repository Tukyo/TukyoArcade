import "../styles/calibrate.css";

import { element } from "../../../shared/ui/element";
import { CALIBRATION } from "../config";
import { audio, click } from "./audio";

import type { CalibrateHandlers, CalibrationPhase, Saves, Screen } from "../types";

/**
 * Timing calibration. The TV, the soundbar and the remote each add a little delay, so you hear a note later than the
 * game plays it. This plays a click track (CALIBRATION.beats beats at CALIBRATION.bpm) and you press OK on every click
 * you hear; how late the presses land on average (the median, so one stray press doesn't count) is the offset, and
 * every chart is shifted by it. The first CALIBRATION.skip beats are for finding the beat and don't count. Nothing is
 * shown in time with the clicks on purpose: you match what you hear.
 * OK starts, OK on each click, then OK keeps the new offset; Back cancels at any point.
 */
export function openCalibrate(root: HTMLElement, saves: Saves, handlers: CalibrateHandlers): Screen {
    const layer = element("div", "ongaku-calibrate");
    const status = element("div", "ongaku-calibrate-status");
    const dots = element("div", "ongaku-dots");
    const beatDots: HTMLElement[] = Array.from({ length: CALIBRATION.beats }, () => element("div", "ongaku-dot"));
    dots.append(...beatDots);
    const hint = element("div", "ongaku-calibrate-hint");
    layer.append(
        element("div", "ongaku-calibrate-title", "Calibrate timing"),
        element("div", "ongaku-calibrate-text", "Press OK on every click you hear. The first few clicks are for finding the beat."),
        dots,
        status,
        hint,
    );
    root.append(layer);

    let phase: CalibrationPhase = "ready";
    let clicks: number[] = [];
    let presses: number[] = [];
    let measured: number | undefined;
    let timer: number | undefined;

    /** Shows what OK and Back do right now, and the current or measured offset. */
    const show = (text: string, keys: string): void => {
        status.textContent = text;
        hint.textContent = keys;
    };
    show(`Current offset: ${saves.offsetMs} ms`, "OK: start · Back: cancel");

    /** Schedules the click track on the audio clock (starting a second from now) and waits for it to finish. */
    const start = (): void => {
        const beat: number = 60 / CALIBRATION.bpm;
        const first: number = audio().currentTime + 1;
        clicks = Array.from({ length: CALIBRATION.beats }, (_, index) => first + index * beat);
        clicks.forEach((at) => click(at));
        presses = [];
        beatDots.forEach((dot) => dot.classList.remove("is-pressed"));
        phase = "running";
        show("Listen…", "OK on every click · Back: cancel");
        timer = window.setTimeout(finish, ((clicks.at(-1) ?? first) - audio().currentTime + beat) * 1000);
    };

    /** Matches each press to its nearest counted click and takes the median lateness as the offset. */
    const finish = (): void => {
        const beat: number = 60 / CALIBRATION.bpm;
        const counted: number[] = clicks.slice(CALIBRATION.skip);
        const errors: number[] = presses
            .map((at) => at - counted.reduce((nearest, clickAt) => (Math.abs(at - clickAt) < Math.abs(at - nearest) ? clickAt : nearest), Infinity))
            .filter((error) => Math.abs(error) < beat / 2)
            .sort((a, b) => a - b);
        if (errors.length < 4) {
            phase = "ready";
            show("Not enough presses on the beat to measure.", "OK: try again · Back: cancel");
            return;
        }
        measured = Math.round((errors[Math.floor(errors.length / 2)] ?? 0) * 1000);
        phase = "done";
        show(`Your offset: ${measured} ms`, "OK: keep it · Back: cancel");
    };

    return {
        action(action): void {
            if (action === "back") {
                handlers.onDone(undefined);
                return;
            }
            if (action !== "select") return;
            if (phase === "ready") {
                start();
            } else if (phase === "running") {
                presses.push(audio().currentTime);
                beatDots[presses.length - 1]?.classList.add("is-pressed");
            } else {
                handlers.onDone(measured);
            }
        },
        close(): void {
            window.clearTimeout(timer);
            layer.remove();
        },
    };
}
