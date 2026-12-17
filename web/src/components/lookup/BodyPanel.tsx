import type { ReactNode } from "react";

import { content } from "@/content";
import type { Body, Code } from "@/data/types";
import { useConfig } from "@/lib/use-config";

const text = content.lookup.panel;

function codeStatement(body: Body, code: Code | undefined) {
  switch (body.status) {
    case "shared":
      return code ? text.sharedCode(code.name) : text.sharedCodeUnknown;
    case "own":
      // The panel already sits under the body's name, so the code name is the secondary text.
      return code ? (
        <>
          {text.ownCodeNamed}
          <span className="block text-sm text-muted-foreground">{code.name}</span>
        </>
      ) : (
        text.ownCodeUnknown
      );
    case "none":
      return text.noCode;
    default:
      return text.unchecked;
  }
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-1 sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
      <dt className="font-bold">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

/** Plain facts about one body: category, applicable code, Nolan coverage, link. */
export function BodyPanel({ id, body, code }: { id: string; body: Body; code: Code | undefined }) {
  const { showLinks } = useConfig();
  return (
    <div id={id} className="mb-3 border-l-4 border-foreground py-2 pl-4">
      <dl>
        <Row label={text.category}>{body.category}</Row>
        <Row label={text.code}>{codeStatement(body, code)}</Row>
        {code ? (
          <>
            <Row label={text.nolan}>{content.nolanWords[code.nolan] ?? content.nolanWords.unmarked}</Row>
            {showLinks ? (
              <Row label={text.link}>
                {code.url ? (
                  <a href={code.url} rel="noopener noreferrer">
                    {text.readCode}
                  </a>
                ) : (
                  text.noLink
                )}
              </Row>
            ) : null}
          </>
        ) : null}
      </dl>
    </div>
  );
}
