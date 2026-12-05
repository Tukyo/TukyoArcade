import type { Game } from "./types";

/** Every game: each src/games/<id>/index.ts, found at build time (a new folder = a new game, no list to edit). */
const found: Record<string, Game> = import.meta.glob<Game>("./*/index.ts", { eager: true, import: "default" });

/** Every game's banner: each src/games/<id>/assets/img/banner.png, found the same way (drop one in, no code to edit). */
const banners: Record<string, string> = import.meta.glob<string>("./*/assets/img/banner.png", { eager: true, import: "default" });

/** `game` with the banner from its folder (`path` is its index.ts), or as it is if the folder has none. */
function withBanner(path: string, game: Game): Game {
    const banner: string | undefined = banners[path.replace("index.ts", "assets/img/banner.png")];
    return banner ? { ...game, banner } : game;
}

/** All games, sorted by title, in the order the hub shows them. */
export const GAMES: Game[] = Object.entries(found)
    .map(([path, game]) => withBanner(path, game))
    .sort((a, b) => a.title.localeCompare(b.title));
