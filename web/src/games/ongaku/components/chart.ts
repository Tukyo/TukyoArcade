import type { ChartNote, Note } from "../types";

/**
 * A difficulty's notes from build/chart.json, ready to play: a note whose end is later than its start is a hold note
 * (keep the arrow down to its end), the rest are taps. The charts themselves are made by `npm run ongaku`.
 */
export function toNotes(chart: ChartNote[]): Note[] {
    return chart
        .map((note) => ({ lane: note.lane, time: note.time, end: note.end, hold: note.end > note.time, judged: undefined, holding: false, held: undefined }))
        .sort((a, b) => a.time - b.time);
}

/** A fresh copy of a chart for one play (plays mark notes as judged; the song list's copy stays untouched). */
export function freshNotes(notes: Note[]): Note[] {
    return notes.map((note) => ({ ...note, judged: undefined, holding: false, held: undefined }));
}
