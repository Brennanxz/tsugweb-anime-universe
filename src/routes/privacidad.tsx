import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/tsug/AppShell";
import { PrivacyText } from "@/components/tsug/Legal";

export const Route = createFileRoute("/privacidad")({
  head: () => ({
    meta: [
      { title: "Política de Privacidad — TsuGWeb" },
      { name: "description", content: "Política de Privacidad de TsuGWeb, la red social otaku." },
      { property: "og:title", content: "Política de Privacidad — TsuGWeb" },
      { property: "og:description", content: "Política de Privacidad de TsuGWeb." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <AppShell>
      <div className="p-5">
        <h1 className="font-display text-2xl font-bold">Política de Privacidad</h1>
        <PrivacyText />
      </div>
    </AppShell>
  ),
});
