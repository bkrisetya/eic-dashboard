// The data contract. The real register.json must match this shape exactly.

/** Does the code cover the seven Nolan principles? */
export type Nolan = "all" | "some" | "none" | "unmarked";

/** shared code, own code, no code found, not yet checked */
export type Status = "shared" | "own" | "none" | "unchecked";

export interface Code {
  id: string;
  name: string;
  short: string;
  kind: "shared" | "own";
  url: string | null;
  nolan: Nolan;
  sector: string;
  bodies: number;
}

export interface Body {
  id: string;
  name: string;
  category: string;
  status: Status;
  codeId: string | null;
}

export interface Register {
  meta: { asOf: string; total: number; sample: boolean; note: string };
  codes: Code[];
  bodies: Body[];
}

export const STATUSES: readonly Status[] = ["shared", "own", "none", "unchecked"];
export const NOLANS: readonly Nolan[] = ["all", "some", "none", "unmarked"];
