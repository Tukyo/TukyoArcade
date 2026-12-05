import { toNotes } from "./chart";

import type { ChartFile, Note, SongEntry } from "../types";

/*
 * Songs live in library/<artist>/<title>/. Its raw/ folder (Ableton's MIDI and audio exports) is only read by
 * `npm run ongaku`, which prepares build/: song.webm (the audio), chart.json (every difficulty) and maybe a cover.
 * The game only ever reads build/, found here at build time (a new prepared folder = a new song). The folder names
 * are what the game shows: the artist folder is the artist, the song folder is the title (see displayName).
 * `?url` makes Vite bundle the audio and cover and give their addresses, so they're only loaded when needed.
 */
const charts: Record<string, ChartFile> = import.meta.glob<ChartFile>("../library/*/*/build/chart.json", { eager: true, import: "default" });
const audios: Record<string, string> = import.meta.glob<string>("../library/*/*/build/song.webm", { eager: true, query: "?url", import: "default" });
const covers: Record<string, string> = import.meta.glob<string>("../library/*/*/build/cover.{png,jpg,jpeg,webp}", { eager: true, query: "?url", import: "default" });

/** Every prepared song (a build/ with chart.json and song.webm), with its charts, sorted by artist, then title. */
export function loadSongs(): SongEntry[] {
    const entries: SongEntry[] = [];
    for (const [path, chart] of Object.entries(charts)) {
        const id: string = songOf(path);
        const audioUrl: string | undefined = fileIn(audios, id);
        if (!audioUrl) {
            console.warn(`Ongaku: library/${id}/build has a chart but no song.webm; run npm run ongaku.`);
            continue;
        }
        const [artistFolder = id, titleFolder = id] = id.split("/");
        const artist: string = displayName(artistFolder);
        const title: string = displayName(titleFolder);
        const notes: Record<string, Note[]> = {};
        for (const [difficulty, chartNotes] of Object.entries(chart.difficulties)) {
            if (chartNotes.length > 0) notes[difficulty] = toNotes(chartNotes);
        }
        entries.push({ song: { id, title, artist, audioUrl, coverUrl: fileIn(covers, id) }, charts: notes });
    }
    return entries.sort((a, b) => a.song.artist.localeCompare(b.song.artist) || a.song.title.localeCompare(b.song.title));
}

/**
 * A folder name as the game shows it: underscores become spaces and every word starts with a capital, so folders can be
 * named "midnight_drive" and show as "Midnight Drive". The rest of each word is kept as written ("DJ_set" → "DJ Set").
 */
function displayName(folder: string): string {
    return folder
        .replace(/_+/g, " ")
        .trim()
        .replace(/(^|\s)(\S)/g, (_, space: string, letter: string) => space + letter.toUpperCase());
}

/** The "<artist>/<title>" a glob path belongs to ("../library/Tukyo/Midnight Drive/build/chart.json" → "Tukyo/Midnight Drive"). */
function songOf(path: string): string {
    return path.split("/").slice(2, 4).join("/");
}

/** The address of song `id`'s file among `files`, if there is one. */
function fileIn(files: Record<string, string>, id: string): string | undefined {
    return Object.entries(files).find(([path]) => songOf(path) === id)?.[1];
}
