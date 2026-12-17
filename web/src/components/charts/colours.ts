import type { Nolan, Status } from "@/data/types";

// Chart colours, as classes on the tokens in src/styles.css.

export const STATUS_FILL: Record<Status, string> = {
  shared: "fill-series-shared",
  own: "fill-series-own",
  none: "fill-series-none",
  unchecked: "fill-series-unchecked",
};
export const STATUS_BG: Record<Status, string> = {
  shared: "bg-series-shared",
  own: "bg-series-own",
  none: "bg-series-none",
  unchecked: "bg-series-unchecked",
};

export const NOLAN_FILL: Record<Nolan, string> = {
  all: "fill-nolan-all",
  some: "fill-nolan-some",
  none: "fill-nolan-none",
  unmarked: "fill-nolan-unmarked",
};
export const NOLAN_BG: Record<Nolan, string> = {
  all: "bg-nolan-all",
  some: "bg-nolan-some",
  none: "bg-nolan-none",
  unmarked: "bg-nolan-unmarked",
};

/** Blue shades for shared codes in the treemap, with a label colour that passes AA on each. */
export const SHARED_SHADES = [
  { fill: "fill-shade-1", text: "fill-white" },
  { fill: "fill-shade-2", text: "fill-white" },
  { fill: "fill-shade-3", text: "fill-foreground" },
  { fill: "fill-shade-4", text: "fill-foreground" },
  { fill: "fill-shade-5", text: "fill-foreground" },
] as const;
export const OWN_SHADE = { fill: "fill-series-own", text: "fill-white" } as const;
