import { useSearch } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";

import { configFromSearch, defaultConfig, type Config } from "@/config";

const subscribe = () => () => {};

/**
 * The review switches for the current URL. The pages are prebuilt without a query
 * string, so the defaults are used until the page has loaded in the browser.
 */
export function useConfig(): Config {
  const search = useSearch({ strict: false }) as Record<string, unknown>;
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const { showLinks, showRegister } = hydrated ? configFromSearch(search) : defaultConfig;
  return { showLinks, showRegister };
}
