import { useQuery } from "@tanstack/react-query";

import { loadRegister } from "./load";

// Loaded in the browser only: the pages are prebuilt static HTML, and the data file
// may be swapped after the build, so it must not be baked into the page.
export function useRegister() {
  return useQuery({ queryKey: ["register"], queryFn: loadRegister, staleTime: Infinity });
}
