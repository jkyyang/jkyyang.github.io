/**
 * The visitor asked for less movement. Windows says so for everyone who turned "Animation effects" off, often only for speed. So this stops
 * only what moves the whole screen (turning a page, the opening of About, the spring of the sky's edge, opening the game, "Tada!") and what
 * decorates the game. The résumé's trains, planes and cards keep moving, and so do the vehicles on the game's map.
 */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The screen can't show movement at all, like electronic paper. Nothing moves. The design lint uses it to measure a page at rest.
 * Safari 16 doesn't know this query and answers no to all of it, so it asks for the slow screens, not the fast ones.
 */
export const still = () => matchMedia("(update: slow), (update: none)").matches;
