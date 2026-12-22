import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/trivia-overrides")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { listPublicTriviaOverridesServer } = await import("@/lib/writes.server");
          const rows = await listPublicTriviaOverridesServer();
          return new Response(JSON.stringify(rows), {
            headers: { "content-type": "application/json", "cache-control": "no-store" },
          });
        } catch {
          return new Response("[]", {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }
      },
    },
  },
});
