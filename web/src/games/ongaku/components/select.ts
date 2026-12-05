import "../styles/select.css";

import { element } from "../../../shared/ui/element";
import { DIFFICULTIES } from "../config";
import { bestKey } from "./saves";

import type { Saves, Screen, SelectHandlers, SongEntry } from "../types";

/**
 * The song select: a list of song cards (cover, title, artist, difficulties, best result), then a card for timing
 * calibration. ↑↓ choose a card, ←→ choose the difficulty (only the ones the song's MIDI has), OK plays (or opens
 * calibration), Back leaves to the hub. With no songs yet, it says how to add one.
 */
export function openSelect(root: HTMLElement, entries: SongEntry[], saves: Saves, handlers: SelectHandlers): Screen {
    const layer = element("div", "ongaku-select");
    const header = element("div", "ongaku-select-header");
    header.append(element("div", "ongaku-logo", "音楽"), element("div", "ongaku-select-title", "Ongaku"));
    const list = element("div", "ongaku-songs");
    layer.append(header, list, element("div", "ongaku-select-hint", "↑↓ song · ←→ difficulty · OK play · Back: hub"));
    root.append(layer);

    /** The difficulty names each song has (in DIFFICULTIES order), and which one is chosen. */
    // Starts on the middle difficulty when there is one ("Medium").
    const available: string[][] = entries.map((entry) => DIFFICULTIES.filter((name) => entry.charts[name]));
    const chosen: number[] = available.map((names) => Math.floor((names.length - 1) / 2));

    const cards: HTMLElement[] = entries.map((entry, index) => {
        const card = element("div", "ongaku-card");
        const cover = entry.song.coverUrl ? element("img", "ongaku-cover") : element("div", "ongaku-cover ongaku-cover-empty", "♪");
        if (cover instanceof HTMLImageElement && entry.song.coverUrl) cover.src = entry.song.coverUrl;
        const info = element("div", "ongaku-card-info");
        const chips = element("div", "ongaku-chips");
        for (const difficulty of DIFFICULTIES) {
            const chip = element("div", "ongaku-chip", difficulty);
            chip.dataset["difficulty"] = difficulty;
            if (!entry.charts[difficulty]) chip.classList.add("is-missing");
            chips.append(chip);
        }
        info.append(
            element("div", "ongaku-card-title", entry.song.title),
            element("div", "ongaku-card-artist", entry.song.artist),
            chips,
            element("div", "ongaku-card-best"),
        );
        if ((available[index] ?? []).length === 0) info.append(element("div", "ongaku-card-warning", "No notes in its chart: check raw/midi and run npm run ongaku"));
        card.append(cover, info);
        return card;
    });

    const calibrate = element("div", "ongaku-card ongaku-card-calibrate");
    const calibrateInfo = element("div", "ongaku-card-info");
    calibrateInfo.append(element("div", "ongaku-card-title", "Calibrate timing"), element("div", "ongaku-card-artist", `Offset ${saves.offsetMs} ms`));
    calibrate.append(element("div", "ongaku-cover ongaku-cover-empty", "◎"), calibrateInfo);

    if (entries.length === 0) {
        const empty = element("div", "ongaku-empty");
        empty.append(
            element("div", "ongaku-empty-title", "No songs yet"),
            element("div", "ongaku-empty-text", "Put a song's exports in library/<artist>/<title>/raw/ (midi/ and audio/), then run npm run ongaku."),
        );
        list.append(empty);
    }
    list.append(...cards, calibrate);
    const all: HTMLElement[] = [...cards, calibrate];
    let focused = 0;

    /** Shows the focused card, each song's chosen difficulty, and its best result on that difficulty. */
    const render = (): void => {
        all.forEach((card, index) => card.classList.toggle("is-focused", index === focused));
        cards.forEach((card, index) => {
            const name: string | undefined = available[index]?.[chosen[index] ?? 0];
            for (const chip of card.querySelectorAll<HTMLElement>(".ongaku-chip")) chip.classList.toggle("is-chosen", chip.dataset["difficulty"] === name);
            const entry: SongEntry | undefined = entries[index];
            const best = entry && name ? saves.best[bestKey(entry.song.id, name)] : undefined;
            const line: HTMLElement | null = card.querySelector(".ongaku-card-best");
            if (line) line.textContent = best ? `Best ${best.score.toLocaleString()} · ${best.grade}` : "Not played yet";
        });
        all[focused]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    render();

    return {
        action(action): void {
            if (action === "back") {
                handlers.onExit();
                return;
            }
            if (action === "up" || action === "down") {
                focused = Math.max(0, Math.min(all.length - 1, focused + (action === "up" ? -1 : 1)));
            } else if (action === "left" || action === "right") {
                const names: string[] = available[focused] ?? [];
                const current: number = chosen[focused] ?? 0;
                if (names.length > 0) chosen[focused] = Math.max(0, Math.min(names.length - 1, current + (action === "left" ? -1 : 1)));
            } else if (action === "select") {
                if (focused === cards.length) {
                    handlers.onCalibrate();
                    return;
                }
                const entry: SongEntry | undefined = entries[focused];
                const name: string | undefined = available[focused]?.[chosen[focused] ?? 0];
                if (entry && name) handlers.onPlay(entry, name);
                return;
            }
            render();
        },
        close(): void {
            layer.remove();
        },
    };
}
