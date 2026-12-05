/**
 * `npm run ongaku`: prepares every Ongaku song for the game.
 *
 * Songs live in the library, web/src/games/ongaku/library/<artist>/<title>/ (the folder names are what the game shows):
 *   raw/midi/    one .mid per Ableton track, any number (a file starting with "_" is left out, e.g. _pads.mid)
 *   raw/audio/   the mixdown (.wav, .mp3, .flac, …)
 *   raw/cover.*  optional cover art (.png, .jpg, .jpeg or .webp, any size or shape)
 * For each song this writes build/, the only thing the game reads (raw/ stays out of git):
 *   build/song.webm   the audio as Opus (small; only re-encoded when the raw audio is newer)
 *   build/chart.json  Easy / Medium / Hard, charted from all the MIDI together
 *   build/cover.webp  the cover, cropped to a centered square and shrunk (prep.coverSize, prep.coverQuality)
 *
 * Charting, Guitar Hero style (rules in charting of ongaku.config.json):
 * - Every track's notes are merged into one stream; notes that start together become one moment (its pitch is the
 *   highest, usually the melody; several tracks at once make it an accent).
 * - Each moment is placed on the beat grid (quarter, eighth, sixteenth, triplet, other). Each difficulty keeps only
 *   its grids (Easy: quarters plus accented eighths; Medium: up to sixteenths; Hard: everything) and keeps notes a
 *   playable distance apart. One arrow at a time: a TV remote's D-pad can't press two directions at once.
 * - Lanes follow the melody: up in pitch moves right, down moves left, a big jump moves two lanes; at an edge it
 *   bounces back.
 * - Long notes become holds, cut short to end before the next note (the D-pad can't hold one arrow and press another).
 *
 * Runs with Node's built-in TypeScript support (Node 22.18 or newer). Needs ffmpeg for the audio (winget install ffmpeg).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { extname, join, resolve } from "node:path";

import type { ChartFile, ChartNote } from "../src/games/ongaku/types.ts";
import type { Grid, Level, MidiTrack, Moment, Prepared, RawNote } from "./types.ts";

// @tonejs/midi is an old-style (CommonJS) package: loaded with require.
const require = createRequire(import.meta.url);
const { Midi } = require("@tonejs/midi");

const web: string = resolve(import.meta.dirname, "..");
const ongaku: string = join(web, "src", "games", "ongaku");
const library: string = join(ongaku, "library");
const config = JSON.parse(readFileSync(join(ongaku, "ongaku.config.json"), "utf-8"));
const charting = config.charting;
const prep = config.prep;
const lanes: number = config.lanes.count;

main();

/** Prepares every song folder in the library (library/<artist>/<title>/raw) and prints a summary. */
function main(): void {
    if (!existsSync(library)) {
        console.log(`No library folder yet. Make ${library}\\<artist>\\<title>\\raw\\ (with midi\\ and audio\\) and run this again.`);
        return;
    }
    const ffmpeg: boolean = spawnSync("ffmpeg", ["-version"]).status === 0;
    if (!ffmpeg) console.log("⚠ ffmpeg not found: audio can't be converted. Install it with: winget install ffmpeg\n");

    const done: Prepared[] = [];
    for (const artist of folders(library)) {
        for (const title of folders(join(library, artist))) {
            const result: Prepared | undefined = prepare(artist, title, ffmpeg);
            if (result) done.push(result);
        }
    }

    console.log("");
    for (const song of done) {
        const counts: string = Object.entries(song.notes).map(([name, count]) => `${name} ${count}`).join(" · ");
        console.log(`✓ ${song.name}: ${counts} (${song.audio})`);
    }
    console.log(done.length === 0 ? "No songs prepared." : `\n${done.length} song${done.length === 1 ? "" : "s"} ready.`);
}

/** Prepares one song: audio, cover and chart into build/. Says what's missing (and skips the song) if raw/ is incomplete. */
function prepare(artist: string, title: string, ffmpeg: boolean): Prepared | undefined {
    const name = `${artist} – ${title}`;
    const folder: string = join(library, artist, title);
    const raw: string = join(folder, "raw");
    const build: string = join(folder, "build");
    if (!existsSync(raw)) return undefined;

    const midis: string[] = files(join(raw, "midi"), prep.midiTypes).filter((file) => !file.split(/[\\/]/).pop()?.startsWith("_"));
    const audio: string | undefined = files(join(raw, "audio"), prep.audioTypes)[0];
    if (midis.length === 0) {
        console.log(`⚠ ${name}: no MIDI in raw/midi, skipped.`);
        return undefined;
    }
    if (!audio) {
        console.log(`⚠ ${name}: no audio in raw/audio, skipped.`);
        return undefined;
    }
    mkdirSync(build, { recursive: true });

    // Audio: re-encode only when there's no build yet or the raw audio is newer.
    const target: string = join(build, "song.webm");
    let audioNote = "audio up to date";
    if (!existsSync(target) || statSync(target).mtimeMs < statSync(audio).mtimeMs) {
        if (ffmpeg) {
            console.log(`… ${name}: converting audio`);
            execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", audio, "-vn", "-c:a", "libopus", "-b:a", prep.bitrate, target]);
            audioNote = "audio converted";
        } else {
            audioNote = "audio NOT converted (no ffmpeg)";
        }
    }

    // Cover: cropped to a centered square and shrunk to prep.coverSize as WebP (any image straight from anywhere works,
    // and a huge one doesn't bloat the app). Only redone when the raw cover is newer. Without ffmpeg it's copied as-is.
    // Old covers of other types in build/ are removed, so exactly one is left.
    const cover: string | undefined = files(raw, prep.coverTypes).find((file) => /[\\/]cover\.[^\\/]+$/i.test(file));
    const coverTarget: string | undefined = cover ? join(build, ffmpeg ? "cover.webp" : `cover${extname(cover).toLowerCase()}`) : undefined;
    for (const type of prep.coverTypes) {
        const old: string = join(build, `cover${type}`);
        if (existsSync(old) && old !== coverTarget) rmSync(old);
    }
    if (cover && coverTarget && (!existsSync(coverTarget) || statSync(coverTarget).mtimeMs < statSync(cover).mtimeMs)) {
        if (ffmpeg) {
            const square = "crop='min(iw,ih)':'min(iw,ih)'";
            const size = `scale=${prep.coverSize}:${prep.coverSize}`;
            execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", cover, "-vf", `${square},${size}`, "-c:v", "libwebp", "-quality", String(prep.coverQuality), coverTarget]);
        } else {
            copyFileSync(cover, coverTarget);
        }
    }

    // Chart: always rebuilt (it's quick), from all the MIDI together.
    const moments: Moment[] = readMoments(midis);
    const chart: ChartFile = { difficulties: {} };
    const counts: Record<string, number> = {};
    for (const level of charting.levels as Level[]) {
        const notes: ChartNote[] = chartFor(moments, level);
        chart.difficulties[level.name] = notes;
        counts[level.name] = notes.length;
    }
    writeFileSync(join(build, "chart.json"), JSON.stringify(chart));

    return { name, notes: counts, audio: audioNote };
}

/** Every note of every track of every MIDI file, merged into moments (notes starting together), in time order. */
function readMoments(midiFiles: string[]): Moment[] {
    const notes: RawNote[] = [];
    for (const file of midiFiles) {
        const midi = new Midi(readFileSync(file));
        const ppq: number = midi.header.ppq;
        midi.tracks.forEach((track: MidiTrack, index: number) => {
            for (const note of track.notes) {
                notes.push({
                    beat: note.ticks / ppq,
                    beats: note.durationTicks / ppq,
                    time: note.time,
                    duration: note.duration,
                    pitch: note.midi,
                    velocity: note.velocity,
                    source: `${file}#${index}`,
                });
            }
        });
    }
    notes.sort((a, b) => a.beat - b.beat);

    const moments: Moment[] = [];
    for (const note of notes) {
        const last: Moment | undefined = moments.at(-1);
        if (last && note.beat - last.beat <= charting.togetherBeats) {
            last.pitch = Math.max(last.pitch, note.pitch);
            last.velocity = Math.max(last.velocity, note.velocity);
            last.beats = Math.max(last.beats, note.beats);
            last.duration = Math.max(last.duration, note.duration);
            last.sources.add(note.source);
            continue;
        }
        moments.push({ ...note, sources: new Set([note.source]), grid: gridOf(note.beat) });
    }
    return moments;
}

/** Where `beat` sits within its beat, within charting.snapBeats (so slightly loose playing still counts as on the grid). */
function gridOf(beat: number): Grid {
    const within: number = beat - Math.floor(beat);
    const near = (spot: number): boolean => Math.abs(within - spot) <= charting.snapBeats;
    if (near(0) || near(1)) return "quarter";
    if (near(0.5)) return "eighth";
    if (near(0.25) || near(0.75)) return "sixteenth";
    if ([1 / 3, 2 / 3, 1 / 6, 5 / 6].some(near)) return "triplet";
    return "other";
}

/**
 * One difficulty's chart: the moments its rules keep (its grids; accent-only grids only when several tracks hit
 * together or it's loud; never closer than its minGapBeats or charting.minGapMs), each given a lane by following the
 * melody, and a hold when it's at least holdBeats long (ending before the next note).
 */
function chartFor(moments: Moment[], level: Level): ChartNote[] {
    const kept: Moment[] = [];
    for (const moment of moments) {
        if (!level.grids.includes(moment.grid)) continue;
        const accented: boolean = moment.sources.size >= charting.accent.tracks || moment.velocity >= charting.accent.velocity;
        if (level.accentOnly.includes(moment.grid) && !accented) continue;
        const previous: Moment | undefined = kept.at(-1);
        if (previous && (moment.beat - previous.beat < level.minGapBeats || (moment.time - previous.time) * 1000 < charting.minGapMs)) continue;
        kept.push(moment);
    }

    let lane: number = Math.floor((lanes - 1) / 2);
    return kept.map((moment, index) => {
        const previous: Moment | undefined = kept[index - 1];
        if (previous && moment.pitch !== previous.pitch) {
            const rise: number = moment.pitch - previous.pitch;
            const step: number = Math.sign(rise) * (Math.abs(rise) >= charting.bigJump ? 2 : 1);
            const next: number = lane + step;
            lane = Math.max(0, Math.min(lanes - 1, next < 0 || next > lanes - 1 ? lane - step : next));
        }

        let end: number = moment.time;
        if (moment.beats >= level.holdBeats) {
            const nextStart: number = kept[index + 1]?.time ?? Infinity;
            end = Math.min(moment.time + moment.duration, nextStart - charting.holdGapMs / 1000);
            if ((end - moment.time) * 1000 < charting.holdMinMs) end = moment.time;
        }
        return { lane, time: round(moment.time), end: round(end) };
    });
}

/** The folders inside `path` (none if it doesn't exist). */
function folders(path: string): string[] {
    if (!existsSync(path)) return [];
    return readdirSync(path, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name);
}

/** The files in `path` with one of `types` (extensions, any case), sorted by name; none if the folder doesn't exist. */
function files(path: string, types: string[]): string[] {
    if (!existsSync(path)) return [];
    return readdirSync(path, { withFileTypes: true })
        .filter((entry) => entry.isFile() && types.includes(extname(entry.name).toLowerCase()))
        .map((entry) => join(path, entry.name))
        .sort();
}

/** Seconds rounded to the millisecond (keeps chart.json small). */
function round(seconds: number): number {
    return Math.round(seconds * 1000) / 1000;
}
