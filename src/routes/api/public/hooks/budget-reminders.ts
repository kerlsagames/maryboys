import { createFileRoute } from "@tanstack/react-router";

async function handle(request: Request) {
  const key = request.headers.get("apikey") ?? request.headers.get("x-api-key");
  if (!key || key !== process.env["SUPABASE_PUBLISHABLE_KEY"]) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { runBudgetReminders } = await import("@/lib/settlement.server");
  try {
    const summary = await runBudgetReminders();
    return new Response(JSON.stringify({ ok: true, ...summary }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("budget reminders failed", error);
    return new Response(JSON.stringify({ ok: false, error: "Reminder run failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

export const Route = createFileRoute("/api/public/hooks/budget-reminders")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      GET: ({ request }) => handle(request),
    },
  },
});
