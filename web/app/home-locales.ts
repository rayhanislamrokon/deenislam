import { HOME_LANGUAGES } from "./data/homeLanguages";

export type HomeLocale = string;
const localesBySegment = new Map(HOME_LANGUAGES.map(({ code }) => [code.toLowerCase(), code]));
export const homeLocalePaths = Object.fromEntries(HOME_LANGUAGES.map(({ code }) => [code, `/${code.toLowerCase()}`]));

export function homeLocaleFromPath(path: string): HomeLocale | undefined {
  const match = /^\/([^/]+)\/?$/.exec(path);
  return match ? localesBySegment.get(match[1].toLowerCase()) : undefined;
}
