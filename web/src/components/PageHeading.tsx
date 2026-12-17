import type { ReactNode } from "react";

export function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      {children ? <p className="mt-3 max-w-[40rem] text-lg">{children}</p> : null}
    </div>
  );
}
