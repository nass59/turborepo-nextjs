/** Where the browser remembers, for one visit, that the title of the map has opened. */
const KEY = "title-seen";

/** Ends the opening for good: archipelago.module.css has no opening under this attribute, even after a phone turns. */
export function rememberTitle() {
	document.documentElement.dataset.titleSeen = "";

	try {
		sessionStorage.setItem(KEY, "yes");
	} catch {
		// The browser refuses to keep anything for this site: the title opens again after a reload.
	}
}

const SCRIPT = `try { if (sessionStorage.getItem("${KEY}")) document.documentElement.dataset.titleSeen = ""; } catch {}`;

/** Runs before the page is painted: after a reload, the title is in its place at once, even before React starts. */
export function TitleSeen() {
	return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
