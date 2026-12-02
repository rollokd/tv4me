import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import NavBar from "@/components/app/navbar";
import { getSession } from "@/lib/actions";

export const Route = createFileRoute("/(app)")({
  beforeLoad: async () => {
    const session = await getSession();
    if (!session) throw redirect({ to: "/login" });
    return { session };
  },
  component: AppLayout,
});

function AppLayout() {
  const { session } = Route.useRouteContext();
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <NavBar userId={session.user.id} />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <Outlet />
      </div>
    </div>
  );
}
