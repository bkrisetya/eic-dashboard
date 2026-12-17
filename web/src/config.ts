// The two review switches. The team has not decided these yet, so both can be
// overridden from the URL: ?links=0|1 and ?register=0|1.

export interface Config {
  /** Link code names to the code documents. */
  showLinks: boolean;
  /** Show anything at the level of individual bodies. */
  showRegister: boolean;
}

// Release builds set the switches at build time (scripts/release.sh):
// VITE_SHOW_LINKS=0|1, VITE_SHOW_REGISTER=0|1, and VITE_LOCK_SWITCHES=1 so the
// URL parameters can no longer change them on the published site.
const envFlag = (v: unknown, fallback: boolean) => (v === "0" ? false : v === "1" ? true : fallback);

export const defaultConfig: Config = {
  showLinks: envFlag(import.meta.env.VITE_SHOW_LINKS, true),
  showRegister: envFlag(import.meta.env.VITE_SHOW_REGISTER, true),
};

/** True when the build fixed the switches; URL parameters are then ignored. */
export const switchesLocked = import.meta.env.VITE_LOCK_SWITCHES === "1";

/** URL parameter for each switch. */
export const SWITCH_PARAMS = { showLinks: "links", showRegister: "register" } as const;

/** "0" or "1" (as text or number) sets the switch; anything else keeps the default. */
export function readSwitch(value: unknown, fallback: boolean): boolean {
  if (value === 1 || value === "1" || value === true) return true;
  if (value === 0 || value === "0" || value === false) return false;
  return fallback;
}

/** From parsed search params, as the router provides them. */
export function configFromSearch(search: Record<string, unknown>, defaults: Config = defaultConfig): Config {
  if (switchesLocked) return { ...defaults };
  return {
    showLinks: readSwitch(search[SWITCH_PARAMS.showLinks], defaults.showLinks),
    showRegister: readSwitch(search[SWITCH_PARAMS.showRegister], defaults.showRegister),
  };
}

/** From a raw query string such as "?links=0&register=1". */
export function configFromQuery(query: string, defaults: Config = defaultConfig): Config {
  const params = new URLSearchParams(query);
  return configFromSearch(
    { [SWITCH_PARAMS.showLinks]: params.get(SWITCH_PARAMS.showLinks), [SWITCH_PARAMS.showRegister]: params.get(SWITCH_PARAMS.showRegister) },
    defaults,
  );
}
