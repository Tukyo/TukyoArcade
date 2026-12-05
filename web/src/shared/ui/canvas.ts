/**
 * Gives `canvas` the shape of a `columns` × `rows` grid and a pixel size that matches how big it shows on screen, so
 * squares stay sharp on the TV. Its CSS sets the height; the width follows from the shape. Call it once the canvas is on the page.
 */
export function prepareCanvas(canvas: HTMLCanvasElement, columns: number, rows: number): void {
    canvas.style.aspectRatio = `${columns} / ${rows}`;
    canvas.width = canvas.clientWidth * devicePixelRatio;
    canvas.height = canvas.clientHeight * devicePixelRatio;
}
