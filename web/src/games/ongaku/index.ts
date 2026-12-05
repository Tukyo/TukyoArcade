import "./styles/root.css";

import { onAction } from "../../shared/input/input";
import { element } from "../../shared/ui/element";
import { openCalibrate } from "./components/calibrate";
import { openPlay } from "./components/play";
import { openResults } from "./components/results";
import { bestKey, loadSaves, storeSaves } from "./components/saves";
import { openSelect } from "./components/select";
import { loadSongs } from "./components/songs";

import type { Game } from "../types";
import type { Best, Result, Saves, Screen, SongEntry } from "./types";

/**
 * Ongaku (音楽, "music"): a rhythm game on Tukyo's own songs. Notes fall down four lanes; press ← ↓ ↑ → as they reach
 * the line. Every library/<artist>/<title>/ prepared by `npm run ongaku` is a song (its MIDI becomes the chart, its audio
 * is what you hear; the game only reads the prepared build/ folder). Screens: song select →
 * play → results, and timing calibration from the song select. Back steps back a screen, and from the song select
 * to the hub.
 */
const ongaku: Game = {
    title: "Ongaku",
    mount(container, exit) {
        const root = element("div", "ongaku");
        container.append(root);

        const saves: Saves = loadSaves();
        const entries: SongEntry[] = loadSongs();
        let screen: Screen | undefined;

        /** Closes the current screen and opens `next`. */
        const open = (next: Screen): void => {
            screen?.close();
            screen = next;
        };

        const toSelect = (): void => open(openSelect(root, entries, saves, { onPlay: toPlay, onCalibrate: toCalibrate, onExit: exit }));

        const toPlay = (entry: SongEntry, difficulty: string): void =>
            open(openPlay(root, entry, difficulty, saves, { onEnd: (result) => toResults(entry, difficulty, result), onQuit: toSelect }));

        /** Shows the results, keeping the score as the song's best on this difficulty if it beats the old one. */
        const toResults = (entry: SongEntry, difficulty: string, result: Result): void => {
            const key: string = bestKey(entry.song.id, difficulty);
            const old: Best | undefined = saves.best[key];
            const newBest: boolean = !old || result.score > old.score;
            if (newBest) {
                saves.best[key] = { score: result.score, grade: result.grade };
                storeSaves(saves);
            }
            open(openResults(root, result, newBest, { onRetry: () => toPlay(entry, difficulty), onBack: toSelect }));
        };

        const toCalibrate = (): void =>
            open(openCalibrate(root, saves, {
                onDone: (offsetMs) => {
                    if (offsetMs !== undefined) {
                        saves.offsetMs = offsetMs;
                        storeSaves(saves);
                    }
                    toSelect();
                },
            }));

        toSelect();

        const stop = onAction((action) => screen?.action(action));

        return () => {
            stop();
            screen?.close();
        };
    },
};

export default ongaku;
