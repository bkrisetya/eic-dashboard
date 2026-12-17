import type { ReactNode } from "react";

import { content } from "@/content";
import type { Register } from "@/data/types";
import { useRegister } from "@/data/useRegister";

/** Renders its children once the register has loaded in the browser. */
export function WithRegister({ children }: { children: (register: Register) => ReactNode }) {
  const { data, isError } = useRegister();
  if (isError) return <p role="alert">{content.site.loadError}</p>;
  if (!data) return <p role="status">{content.site.loading}</p>;
  return <>{children(data)}</>;
}
