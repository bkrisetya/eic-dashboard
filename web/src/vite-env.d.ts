/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "0" hides links to code documents; set by scripts/release.sh. */
  readonly VITE_SHOW_LINKS?: string;
  /** "0" hides everything at the level of individual bodies. */
  readonly VITE_SHOW_REGISTER?: string;
  /** "1" makes the two switches above final (URL parameters ignored). */
  readonly VITE_LOCK_SWITCHES?: string;
  /** "1" disables the sample-data fallback (release builds). */
  readonly VITE_NO_SAMPLE?: string;
  /** a|b|c|d: the one direction a release build publishes. */
  readonly VITE_RELEASE_ROUTE?: "a" | "b" | "c" | "d";
}
