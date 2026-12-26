import { forgetServedPages } from "./server.ts";

/** Runs once, before any test file starts a server: the files run in parallel and share one build. */
export default forgetServedPages;
