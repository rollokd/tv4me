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
    // The document scrolls (not an inner box), so iOS Safari can collapse its
    // toolbars and the router can reset scroll on navigation.
    <div className="flex min-h-dvh flex-col bg-background">
      <NavBar userId={session.user.id} />
      {/* Bottom padding clears the mobile tab bar. */}
      <div className="flex flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <Outlet />
      </div>
    </div>
  );
}
