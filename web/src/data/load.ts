import type { Register } from "./types";

// The only way the app reads data. Tries the real file first, then the generated sample.

function isRegister(value: unknown): value is Register {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Partial<Register>;
  return (
    typeof v.meta === "object" &&
    v.meta !== null &&
    typeof v.meta.sample === "boolean" &&
    Array.isArray(v.codes) &&
    Array.isArray(v.bodies)
  );
}

export const REGISTER_URL = `${import.meta.env.BASE_URL}data/register.json`;

export async function loadRegister(): Promise<Register> {
  try {
    const response = await fetch(REGISTER_URL);
    if (!response.ok) throw new Error(`register.json returned ${response.status}`);
    const json: unknown = await response.json();
    if (!isRegister(json)) throw new Error("register.json does not match the data contract");
    return json;
  } catch (error) {
    // Release builds (VITE_NO_SAMPLE=1) must never show made-up data on the live site.
    if (import.meta.env.VITE_NO_SAMPLE === "1") throw error;
    console.warn("Using generated sample data:", error instanceof Error ? error.message : error);
    const { buildSample } = await import("./sample");
    return buildSample();
  }
}
