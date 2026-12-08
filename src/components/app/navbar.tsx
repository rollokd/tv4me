import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  CalendarDaysIcon,
  LibraryIcon,
  ListChecksIcon,
  SearchIcon,
  TvIcon,
  UserIcon,
} from "lucide-react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/theme-toggle";
import SignOutButton from "@/components/sign-out-button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import ShowCommandDialog from "./show-command-dialog";

type Section = "watchlist" | "upcoming" | "library";

function useActiveSection(): Section | null {
  const { pathname, tab } = useRouterState({
    select: (s) => ({
      pathname: s.location.pathname,
      tab: (s.location.search as { tab?: string }).tab,
    }),
  });
  if (pathname.startsWith("/watch-list"))
    return tab === "upcoming" ? "upcoming" : "watchlist";
  if (pathname.startsWith("/shows")) return "library";
  return null;
}

function NavBar({ userId }: { userId: string }) {
  const active = useActiveSection();
  const [commandOpen, setCommandOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  // ⌘K / Ctrl+K opens search from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      {/* Top bar: full navigation on desktop; logo + search on mobile. */}
      <header className="sticky top-0 z-40 shrink-0 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-3 md:px-6">
          <Link
            to="/watch-list"
            search={{ tab: "up-next" }}
            className="flex items-center gap-2 rounded-full pr-2 font-semibold tracking-tight"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-accent text-background">
              <TvIcon className="size-4" />
            </span>
            TV4Me
          </Link>

          <nav aria-label="Main" className="ml-4 hidden items-center gap-1 md:flex">
            <TopLink to="/watch-list" active={active === "watchlist" || active === "upcoming"}>
              <ListChecksIcon className="size-4" />
              Watchlist
            </TopLink>
            <TopLink to="/shows" active={active === "library"}>
              <LibraryIcon className="size-4" />
              Library
            </TopLink>
          </nav>

          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="ml-auto flex h-10 min-w-0 items-center gap-2 rounded-full bg-muted/70 px-4 text-sm text-muted-foreground transition hover:bg-muted md:w-64"
          >
            <SearchIcon className="size-4 shrink-0" />
            <span className="hidden sm:inline">Search shows</span>
            <kbd className="ml-auto hidden rounded border border-border px-1.5 text-[10px] md:inline">
              ⌘K
            </kbd>
          </button>

          <div className="hidden items-center gap-2 md:flex">
            <ModeToggle />
            <SignOutButton variant="ghost" className="rounded-full">
              Sign out
            </SignOutButton>
          </div>
        </div>
      </header>

      {/* Bottom tab bar on mobile, like a native app. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <ul className="grid grid-cols-4">
          <TabItem
            to="/watch-list"
            search={{ tab: "up-next" }}
            label="Watchlist"
            icon={ListChecksIcon}
            active={active === "watchlist"}
          />
          <TabItem
            to="/watch-list"
            search={{ tab: "upcoming" }}
            label="Upcoming"
            icon={CalendarDaysIcon}
            active={active === "upcoming"}
          />
          <TabItem
            to="/shows"
            label="Library"
            icon={LibraryIcon}
            active={active === "library"}
          />
          <li>
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              className="flex w-full flex-col items-center gap-1 py-2.5 text-[11px] text-muted-foreground"
            >
              <UserIcon className="size-5" />
              Account
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={accountOpen} onOpenChange={setAccountOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <SheetHeader>
            <SheetTitle>Account</SheetTitle>
            <SheetDescription>Appearance and sign out.</SheetDescription>
          </SheetHeader>
          <div className="flex items-center justify-between px-4">
            <span className="text-sm">Theme</span>
            <ModeToggle />
          </div>
          <div className="px-4">
            <SignOutButton variant="outline" className="w-full rounded-full">
              Sign out
            </SignOutButton>
          </div>
        </SheetContent>
      </Sheet>

      <ShowCommandDialog
        userId={userId}
        open={commandOpen}
        onOpenChange={setCommandOpen}
      />
    </>
  );
}

function TopLink({
  to,
  active,
  children,
}: {
  to: "/watch-list" | "/shows";
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      asChild
      className={clsx(
        "h-9 rounded-full px-4",
        active ? "bg-muted text-foreground" : "text-muted-foreground",
      )}
    >
      <Link
        to={to}
        search={to === "/watch-list" ? { tab: "up-next" } : undefined}
        aria-current={active ? "page" : undefined}
      >
        {children}
      </Link>
    </Button>
  );
}

function TabItem({
  to,
  search,
  label,
  icon: Icon,
  active,
}: {
  to: "/watch-list" | "/shows";
  search?: { tab: "up-next" | "upcoming" };
  label: string;
  icon: typeof TvIcon;
  active: boolean;
}) {
  return (
    <li>
      <Link
        to={to}
        search={search}
        aria-current={active ? "page" : undefined}
        className={clsx(
          "flex flex-col items-center gap-1 py-2.5 text-[11px] transition",
          active ? "text-accent" : "text-muted-foreground",
        )}
      >
        <Icon className="size-5" />
        {label}
      </Link>
    </li>
  );
}

export default NavBar;
