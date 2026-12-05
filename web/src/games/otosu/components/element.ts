/** A new `tag` element with `className` and, optionally, its text. */
export function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
    const created: HTMLElementTagNameMap[K] = document.createElement(tag);
    created.className = className;
    if (text !== undefined) created.textContent = text;
    return created;
}
