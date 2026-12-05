import type { Action } from "../../shared/input/types";

/** One note in a song's build/chart.json (written by `npm run ongaku`): its lane (0 ←, 1 ↓, 2 ↑, 3 →) and times in seconds. */
export interface ChartNote {
    lane: number;
    time: number;
    /** When a hold note ends; the same as `time` for a tap. */
    end: number;
}

/** A song's build/chart.json: the notes for each difficulty, by name ("Easy", "Medium", "Hard"). */
export interface ChartFile {
    difficulties: Record<string, ChartNote[]>;
}

/** A prepared song (library/<artist>/<title>/build/): who, what, and where its files are. */
export interface Song {
    /** "<artist>/<title>": the folders it's in (also the key its best scores are saved under). */
    id: string;
    title: string;
    artist: string;
    audioUrl: string;
    coverUrl: string | undefined;
}

/** How a press was judged. */
export type Judgment = "perfect" | "great" | "good" | "miss";

/** One note of a chart. Times are seconds into the song. */
export interface Note {
    /** 0 ←, 1 ↓, 2 ↑, 3 →. */
    lane: number;
    time: number;
    /** When a hold note ends (the same as `time` for a tap). */
    end: number;
    hold: boolean;
    /** How its press was judged, once it was. */
    judged: Judgment | undefined;
    /** True while a hold note is being held. */
    holding: boolean;
    /** For a hold note: true once held to the end, false if let go early. */
    held: boolean | undefined;
}

/** A song with its charts: notes per difficulty name (only difficulties that have notes). */
export interface SongEntry {
    song: Song;
    charts: Record<string, Note[]>;
}

/** A hit flash on a lane's arrow at the hit line. */
export interface Flash {
    lane: number;
    judgment: Judgment;
    age: number;
}

/** The judgment word shown after the latest press, and how long it's been up (seconds). */
export interface Shown {
    judgment: Judgment;
    age: number;
}

/** One play of a song on one difficulty. */
export interface Play {
    notes: Note[];
    /** The audio clock's time (seconds) when the song's time 0 plays. */
    startAt: number;
    /** Seconds the chart is shifted later: the song's offsetMs plus the calibration. */
    offset: number;
    /** The song time (seconds) when the results come up. */
    endTime: number;
    score: number;
    combo: number;
    maxCombo: number;
    counts: Record<Judgment, number>;
    /** Hold notes held to the end. */
    holds: number;
    flashes: Flash[];
    shown: Shown | undefined;
}

/** How a play went, for the results screen. */
export interface Result {
    title: string;
    artist: string;
    difficulty: string;
    score: number;
    /** 0–100. */
    accuracy: number;
    grade: string;
    counts: Record<Judgment, number>;
    maxCombo: number;
}

/** A best result kept on the device. */
export interface Best {
    score: number;
    grade: string;
}

/** What Ongaku keeps on the device: the calibration offset (ms) and the best result per song and difficulty. */
export interface Saves {
    offsetMs: number;
    best: Record<string, Best>;
}

/** One of Ongaku's screens (song select, play, results, calibration): gets the remote's actions while it's open. */
export interface Screen {
    action(action: Action): void;
    close(): void;
}

/** What the song select can lead to. */
export interface SelectHandlers {
    onPlay(entry: SongEntry, difficulty: string): void;
    onCalibrate(): void;
    onExit(): void;
}

/** How a play ends: finished (with its result), or quit with Back. */
export interface PlayHandlers {
    onEnd(result: Result): void;
    onQuit(): void;
}

/** What the results screen can lead to. */
export interface ResultsHandlers {
    onRetry(): void;
    onBack(): void;
}

/** Where calibration is: ready (waiting for OK to start), running (clicks playing), done (offset measured). */
export type CalibrationPhase = "ready" | "running" | "done";

/** How calibration ends: with a new offset (ms) to keep, or undefined if cancelled. */
export interface CalibrateHandlers {
    onDone(offsetMs: number | undefined): void;
}

/** A song playing (audio.ts): its source (to stop it) and the analyser draw.ts reads to make the visuals pulse with the music. */
export interface Playback {
    source: AudioBufferSourceNode;
    analyser: AnalyserNode;
}

/** The HUD during play (hud.ts): song, difficulty, score, accuracy, progress. */
export interface Hud {
    update(play: Play, time: number): void;
}
