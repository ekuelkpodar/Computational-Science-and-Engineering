/**
 * Base path for static hosting under a sub-path (e.g. GitHub Pages project sites).
 * next/link and the router add it automatically; use withBase() for raw fetch() and <a> URLs.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** True for the static-export build, which has no server and therefore no /api routes. */
export const STATIC_SITE = process.env.NEXT_PUBLIC_STATIC_SITE === "1";
export const withBase = (p: string) => `${BASE_PATH}${p}`;
