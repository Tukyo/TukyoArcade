/** Where a note sits in the beat: on it (quarter), halfway (eighth), on a quarter of it (sixteenth), on a third of it (triplet), or anywhere else. */
export type Grid = "quarter" | "eighth" | "sixteenth" | "triplet" | "other";

/** The parts of a @tonejs/midi track the script reads: its notes (ticks = position, midi = pitch, velocity 0–1, time and duration in seconds). */
export interface MidiTrack {
    notes: {
        ticks: number;
        durationTicks: number;
        time: number;
        duration: number;
        midi: number;
        velocity: number;
    }[];
}

/** One MIDI note from any track: when (beats and seconds), how long, which pitch, how hard, and which file + track it came from. */
export interface RawNote {
    beat: number;
    beats: number;
    time: number;
    duration: number;
    pitch: number;
    velocity: number;
    source: string;
}

/**
 * One moment of the song: every note that starts together (across all tracks) merged into one. Its pitch is the
 * highest (usually the melody), its velocity the loudest, its length the longest; `sources` counts how many tracks hit
 * here (several at once = an accent).
 */
export interface Moment {
    beat: number;
    beats: number;
    time: number;
    duration: number;
    pitch: number;
    velocity: number;
    sources: Set<string>;
    grid: Grid;
}

/**
 * One difficulty's rules (charting.levels in ongaku.config.json): which grids it keeps, which of those only when
 * accented, the closest two notes may be (beats), and how long (beats) a note must be to become a hold.
 */
export interface Level {
    name: string;
    grids: Grid[];
    accentOnly: Grid[];
    minGapBeats: number;
    holdBeats: number;
}

/** What one song's prep found and made, for the summary. */
export interface Prepared {
    name: string;
    notes: Record<string, number>;
    audio: string;
}
