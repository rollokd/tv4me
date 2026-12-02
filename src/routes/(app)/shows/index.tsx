import { createFileRoute } from "@tanstack/react-router";
import ShowsEmptyPane from "@/components/app/shows/shows-empty-pane";

export const Route = createFileRoute("/(app)/shows/")({
  component: ShowsEmptyPane,
});
