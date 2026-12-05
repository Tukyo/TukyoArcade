import { CALIBRATION } from "../config";

import type { Playback } from "../types";

/**
 * Sound, through the Web Audio API. One shared AudioContext: its clock (currentTime, seconds) is THE clock of the game.
 * Notes, presses and calibration are all timed against it, never against frames, so the music and the chart can't drift.
 */
let shared: AudioContext | undefined;

/** The shared audio context (made on first use; browsers only let it play after a key press, which is how songs start). */
export function audio(): AudioContext {
    shared ??= new AudioContext();
    if (shared.state === "suspended") void shared.resume();
    return shared;
}

/** Downloads and decodes a song's audio file (any format the browser plays: WebM/Opus, Ogg, MP3, FLAC). */
export async function loadBuffer(url: string): Promise<AudioBuffer> {
    const response: Response = await fetch(url);
    return audio().decodeAudioData(await response.arrayBuffer());
}

/**
 * Plays `buffer` starting exactly at audio-clock time `at`. Goes through an analyser, which draw.ts reads every frame
 * so the visuals pulse with the music. Returns the playing source (to stop it) and the analyser.
 */
export function playBuffer(buffer: AudioBuffer, at: number): Playback {
    const context: AudioContext = audio();
    const source: AudioBufferSourceNode = context.createBufferSource();
    const analyser: AnalyserNode = context.createAnalyser();
    analyser.fftSize = 256;
    source.buffer = buffer;
    source.connect(analyser);
    analyser.connect(context.destination);
    source.start(at);
    return { source, analyser };
}

/** A short click at audio-clock time `at` (the calibration's metronome): a quick beep that fades out fast. */
export function click(at: number): void {
    const context: AudioContext = audio();
    const tone: OscillatorNode = context.createOscillator();
    const volume: GainNode = context.createGain();
    const length: number = CALIBRATION.clickMs / 1000;
    tone.frequency.value = CALIBRATION.clickHz;
    volume.gain.setValueAtTime(0.6, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + length);
    tone.connect(volume);
    volume.connect(context.destination);
    tone.start(at);
    tone.stop(at + length);
}
