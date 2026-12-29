import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import ProfilePage from "@/components/app/profile/profile-page";
import { profileStatsQueryOptions } from "@/queries/users/profile";

export const Route = createFileRoute("/(app)/profile/")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(profileStatsQueryOptions()),
  head: () => ({ meta: [{ title: "Profile · TV4Me" }] }),
  component: ProfileRoute,
});

function ProfileRoute() {
  const { data } = useSuspenseQuery(profileStatsQueryOptions());
  const { session } = Route.useRouteContext();
  return <ProfilePage stats={data} email={session.user.email} />;
}
