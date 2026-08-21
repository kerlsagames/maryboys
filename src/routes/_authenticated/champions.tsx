import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/AppShell";
import { HonourRoll } from "@/components/HonourRoll";

export const Route = createFileRoute("/_authenticated/champions")({
  head: () => ({
    meta: [
      { title: "Champions — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "The Maryboys honour roll: every season's winning team, hall of shame, biggest win, best individual, penalties and shirt trophy since 2013/14.",
      },
      { property: "og:title", content: "Champions — Maryboys Punters Club" },
      { property: "og:description", content: "Every winning team and every trophy since 2013/14." },
    ],
  }),
  component: Champions,
});

function Champions() {
  return (
    <AppShell title="Champions · honour roll">
      <HonourRoll />
    </AppShell>
  );
}
