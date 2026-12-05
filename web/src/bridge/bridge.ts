/** Closes the app and goes back to TTOS. Only does something on the TV; in a PC browser there's nothing to close. */
export function exit(): void {
    window.Android?.exit();
}
