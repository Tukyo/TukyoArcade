declare global {
    interface Window {
        /** Present only inside the Android app's WebView on the TV (AndroidBridge.kt). */
        Android?: AndroidBridge;
        /** Called by the Android app when Back is pressed (MainActivity.onBack); set by shared/input/input.ts. */
        arcadeBack?: () => void;
    }
}

/** What the Kotlin side injects as `window.Android`. Android's JS bridge can only pass strings, numbers and booleans. */
export interface AndroidBridge {
    /** The value saved under `key` on the TV, or null if nothing is. Survives restarts and updates. */
    load(key: string): string | null;
    /** Saves `value` under `key` on the TV. */
    save(key: string, value: string): void;
    /** Closes the app, which brings back TTOS. */
    exit(): void;
}
