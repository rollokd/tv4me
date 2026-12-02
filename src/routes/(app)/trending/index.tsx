import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/trending/")({
  component: Trending,
});

function Trending() {
  return <div>Trending</div>;
}
