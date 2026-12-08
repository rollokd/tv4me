import { createContext, useContext, type ReactNode } from "react";
import type { SeriesWithWatchedKeys } from "@/lib/library-service";

type ShowsShellContextValue = {
  series: SeriesWithWatchedKeys[];
};

const ShowsShellContext = createContext<ShowsShellContextValue | null>(null);

export function useShowsShell() {
  const context = useContext(ShowsShellContext);
  if (!context) {
    throw new Error("useShowsShell must be used within ShowsShell");
  }
  return context;
}

/** Shares the library between the grid and the show page. */
export default function ShowsShell({
  series,
  children,
}: {
  series: SeriesWithWatchedKeys[];
  children: ReactNode;
}) {
  return (
    <ShowsShellContext.Provider value={{ series }}>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </ShowsShellContext.Provider>
  );
}
