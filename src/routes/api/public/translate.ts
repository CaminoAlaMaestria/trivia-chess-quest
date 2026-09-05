import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/translate")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: { texts?: unknown; lang?: unknown };
        try {
          body = (await request.json()) as { texts?: unknown; lang?: unknown };
        } catch {
          return new Response("Bad request", { status: 400 });
        }
        try {
          const { translateTextsServer } = await import("@/lib/translate.server");
          const out = await translateTextsServer(body.texts, body.lang);
          return new Response(JSON.stringify(out), {
            headers: { "content-type": "application/json" },
          });
        } catch {
          return new Response(JSON.stringify({ items: {} }), {
            headers: { "content-type": "application/json" },
          });
        }
      },
    },
  },
});
