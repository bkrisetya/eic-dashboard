import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  retainSearchParams,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { SiteLayout } from "../components/SiteLayout";
import { content } from "../content";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { switchSearchSchema } from "../lib/search-params";

function NotFoundComponent() {
  return (
    <div>
      <h1 className="text-3xl">{content.site.notFoundTitle}</h1>
      <p className="mt-3">{content.site.notFoundBody}</p>
      <p className="mt-3">
        <Link to="/">{content.site.goHome}</Link>
      </p>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="mx-auto max-w-[960px] px-4 py-8">
      <h1 className="text-3xl">{content.site.errorTitle}</h1>
      <p className="mt-3">{content.site.errorBody}</p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button
          type="button"
          className="btn"
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          {content.site.tryAgain}
        </button>
        <a href={import.meta.env.BASE_URL}>{content.site.goHome}</a>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // The review switches stay in the URL on every link, so a reviewer keeps their settings.
  validateSearch: switchSearchSchema,
  search: { middlewares: [retainSearchParams(["links", "register"])] },
  head: () => ({
    // Each content route sets its own head(). Never add og:image or twitter:image here.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: content.site.title },
      { name: "description", content: content.site.description },
      { property: "og:title", content: content.site.title },
      { property: "og:description", content: content.site.description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: `${import.meta.env.BASE_URL}favicon.ico`, type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <SiteLayout>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
      </SiteLayout>
    </QueryClientProvider>
  );
}
