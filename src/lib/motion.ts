/**
 * The visitor asked for less movement. Windows says so for everyone who turned "Animation effects" off, often only for speed. So this stops
 * only what moves the whole screen: turning a page, opening the game, "Tada!". Trains, planes and cards keep moving.
 */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The screen can't show movement at all, like electronic paper. Nothing moves. The design lint uses it to measure a page at rest. */
export const still = () => !matchMedia("(update: fast)").matches;
