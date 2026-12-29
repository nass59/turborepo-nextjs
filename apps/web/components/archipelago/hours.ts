// The map's time of day is a number, with sunset at 2. It lives here so the page can use it without three.js.
export const MORNING = 0;
export const DAY = 1;
export const NIGHT = 3;
export const HOUR_NAMES = ["Morning", "Day", "Sunset", "Night"] as const;

/** Later than this, the whole site is dark. */
const DARK_FROM = 2.45;

export const isDark = (hour: number) => hour > DARK_FROM;

/**
 * The hour the map shows. The visitor's own choice holds while it agrees with the site's look: the cabin window in the
 * header can change that look at any time, and then it wins.
 */
export function shownHour(picked: number | null, isNight: boolean) {
	if (picked !== null && isDark(picked) === isNight) {
		return picked;
	}

	return isNight ? NIGHT : DAY;
}
