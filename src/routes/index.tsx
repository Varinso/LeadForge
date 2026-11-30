import { createFileRoute } from "@tanstack/react-router";
import { DemoWorkspace } from "@/components/demo-workspace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LeadForge Demo Workspace" },
      {
        name: "description",
        content:
          "Explore LeadForge with sample prospect campaigns, editable outreach drafts, and browser-local planning tools.",
      },
      { property: "og:title", content: "LeadForge Demo Workspace" },
      {
        property: "og:description",
        content: "Explore a browser-local prospecting workspace using sample campaign data.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DemoWorkspace,
});