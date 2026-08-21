import { createFileRoute } from "@tanstack/react-router";

function unauthorized() {
  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
}

async function handle(request: Request) {
  const key = request.headers.get("apikey") ?? request.headers.get("x-api-key");
  if (!key || key !== process.env["SUPABASE_PUBLISHABLE_KEY"]) return unauthorized();

  const { runAutoSettlement } = await import("@/lib/settlement.server");
  try {
    const summary = await runAutoSettlement();
    return new Response(JSON.stringify({ ok: true, ...summary }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("auto settlement failed", error);
    return new Response(JSON.stringify({ ok: false, error: "Settlement run failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

export const Route = createFileRoute("/api/public/hooks/settle-bets")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      GET: ({ request }) => handle(request),
    },
  },
});
