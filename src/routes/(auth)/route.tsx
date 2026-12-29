import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { getSession } from "@/lib/actions";

export const Route = createFileRoute("/(auth)")({
  beforeLoad: async () => {
    if (await getSession()) throw redirect({ to: "/watch-list", search: { tab: "up-next" } });
  },
  component: AuthLayout,
});

function AuthLayout() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_color-mix(in_oklab,var(--color-accent)_14%,transparent)_0%,transparent_38%),linear-gradient(180deg,color-mix(in_oklab,var(--color-accent)_5%,var(--color-background))_0%,var(--color-background)_58%)]">
      <Outlet />
    </div>
  );
}
