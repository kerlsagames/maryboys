import { createFileRoute } from "@tanstack/react-router";

async function handle(request: Request) {
  const key = request.headers.get("apikey");
  if (!key || key !== process.env["SUPABASE_PUBLISHABLE_KEY"]) {
    return new Response("Unauthorized", { status: 401 });
  }
  const legId = new URL(request.url).searchParams.get("leg") ?? "";
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: leg } = await supabaseAdmin.from("bet_legs").select("*").eq("id", legId).maybeSingle();
  if (!leg) return new Response("no leg", { status: 404 });
  const { resolveBetWithAI } = await import("@/lib/results.ai.server");
  const out = await resolveBetWithAI(process.env["LOVABLE_API_KEY"]!, {
    sport: leg.sport,
    competition: leg.competition,
    event_name: leg.event_name,
    home_team: leg.home_team,
    away_team: leg.away_team,
    selection: leg.selection,
    market_type: leg.market_type,
    bet_type: "single",
    line: leg.line === null ? null : Number(leg.line),
    event_start: leg.event_start,
    placed_at: null,
  } as never);
  return new Response(JSON.stringify({ leg: leg.selection, out }, null, 2), {
    headers: { "Content-Type": "application/json" },
  });
}

export const Route = createFileRoute("/api/public/hooks/debug-leg")({
  server: { handlers: { GET: ({ request }) => handle(request) } },
});
