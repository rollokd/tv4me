"use client";
import React from "react";
import { Button } from "./ui/button";
import { authClient } from "@/lib/auth-client";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";

const SignOutButton = (props: React.ComponentProps<typeof Button>) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: async () => {
          // Query keys aren't per user, so drop the previous account's data.
          queryClient.clear();
          await router.invalidate();
          await navigate({ to: "/", replace: true });
        },
      },
    });
  };
  return (
    <Button onClick={handleSignOut} {...props}>
      Sign Out
    </Button>
  );
};

export default SignOutButton;
