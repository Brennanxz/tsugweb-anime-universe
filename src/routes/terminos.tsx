import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/tsug/AppShell";
import { TermsText } from "@/components/tsug/Legal";

export const Route = createFileRoute("/terminos")({
  head: () => ({
    meta: [
      { title: "Términos y Condiciones — TsuGWeb" },
      { name: "description", content: "Términos y Condiciones de TsuGWeb, la red social otaku." },
      { property: "og:title", content: "Términos y Condiciones — TsuGWeb" },
      { property: "og:description", content: "Términos y Condiciones de TsuGWeb." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <AppShell>
      <div className="p-5">
        <h1 className="font-display text-2xl font-bold">Términos y Condiciones</h1>
        <TermsText />
      </div>
    </AppShell>
  ),
});
