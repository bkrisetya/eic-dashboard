import { codeLabel } from "@/data/derive";
import type { Code, Register } from "@/data/types";
import { useConfig } from "@/lib/use-config";

interface CodeNameProps {
  register: Register;
  code: Code;
  /** Use the short name. */
  short?: boolean;
  /** Link the name to the code document, when links are switched on and one is recorded. */
  link?: boolean;
}

/** A code's name. An own code is shown as its body, with the code name beneath. */
export function CodeName({ register, code, short, link }: CodeNameProps) {
  const { showLinks } = useConfig();
  const label = codeLabel(register, code);
  const name = short ? label.short : label.primary;
  return (
    <>
      {link && showLinks && code.url ? (
        <a href={code.url} rel="noopener noreferrer">
          {name}
        </a>
      ) : (
        name
      )}
      {label.secondary ? <span className="block text-sm text-muted-foreground">{label.secondary}</span> : null}
    </>
  );
}
