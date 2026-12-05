import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, searchForWorkspaceRoot } from "vite";

const configPath = resolve(import.meta.dirname, "../arcade.config.json");
const config = JSON.parse(readFileSync(configPath, "utf-8"));
/** The Android app's banner, also the hub's title image (one file for both). Outside web/, so the dev server must allow it. */
const bannerPath = resolve(import.meta.dirname, "../android/app/src/main/res/drawable-xxxhdpi/banner.png");

export default defineConfig({
    base: "./",
    server: {
        host: true,
        port: config.dev.server.port,
        strictPort: true,
        fs: {
            allow: [searchForWorkspaceRoot(import.meta.dirname), configPath, bannerPath],
        },
    },
});