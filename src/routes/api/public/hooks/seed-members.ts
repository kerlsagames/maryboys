import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/hooks/seed-members")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["LOVABLE_CRON_SECRET"];
        if (!secret || request.headers.get("x-club-secret") !== secret) {
          return new Response("Unauthorized", { status: 401 });
        }
        const { seedClubMembers } = await import("@/lib/seed-members.server");
        try {
          const result = await seedClubMembers();
          return Response.json(result);
        } catch (error) {
          return new Response(error instanceof Error ? error.message : "Seed failed", { status: 500 });
        }
      },
    },
  },
});
