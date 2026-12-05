import "../styles/results.css";

import { element } from "../../../shared/ui/element";

import type { Judgment, Result, ResultsHandlers, Screen } from "../types";

/** How each judgment is labeled in the results, in order. */
const ROWS: [Judgment, string][] = [
    ["perfect", "Perfect"],
    ["great", "Great"],
    ["good", "Good"],
    ["miss", "Miss"],
];

/** The results: the grade (big), accuracy, score, max combo, each judgment's count, and "New best!" if it was. OK plays again, Back goes to the songs. */
export function openResults(root: HTMLElement, result: Result, newBest: boolean, handlers: ResultsHandlers): Screen {
    const layer = element("div", "ongaku-results");
    const grade = element("div", "ongaku-grade", result.grade);
    grade.dataset["grade"] = result.grade;

    const numbers = element("div", "ongaku-result-numbers");
    numbers.append(
        figure("Accuracy", `${result.accuracy.toFixed(1)}%`),
        figure("Score", result.score.toLocaleString()),
        figure("Max combo", String(result.maxCombo)),
    );

    const counts = element("div", "ongaku-result-counts");
    for (const [judgment, label] of ROWS) {
        const row = element("div", `ongaku-count ongaku-count-${judgment}`);
        row.append(element("span", "ongaku-count-label", label), element("span", "ongaku-count-value", String(result.counts[judgment])));
        counts.append(row);
    }

    layer.append(
        element("div", "ongaku-result-title", result.title),
        element("div", "ongaku-result-sub", `${result.artist} · ${result.difficulty}`),
        grade,
        numbers,
        counts,
    );
    if (newBest) layer.append(element("div", "ongaku-new-best", "New best!"));
    layer.append(element("div", "ongaku-result-hint", "OK: play again · Back: songs"));
    root.append(layer);

    return {
        action(action): void {
            if (action === "select") handlers.onRetry();
            if (action === "back") handlers.onBack();
        },
        close(): void {
            layer.remove();
        },
    };
}

/** A big number with a small label under it. */
function figure(label: string, value: string): HTMLElement {
    const block = element("div", "ongaku-figure");
    block.append(element("div", "ongaku-figure-value", value), element("div", "ongaku-figure-label", label));
    return block;
}
