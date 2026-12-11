import { createFileRoute } from "@tanstack/react-router";
import handler from "@/lib/apiHandlers/manus-admin";

export const Route = createFileRoute("/api/dev-admin")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        url.searchParams.set("provider", "freestyle");
        // Passing the Request itself as init drops method/headers/body in
        // some runtimes, so rebuild it explicitly.
        return handler(new Request(url.toString(), {
          method: request.method,
          headers: request.headers,
          body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
          duplex: "half",
        } as RequestInit));
      },
      OPTIONS: async ({ request }) => handler(request),
    },
  },
});
