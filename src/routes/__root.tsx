import type { QueryClient } from "@tanstack/react-query";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
} from "@tanstack/react-router";
import { ThemeColorSync } from "@/components/theme-color-sync";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getPreferredLocale } from "@/lib/locale";
import appCss from "@/styles/globals.css?url";

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  // Resolved once during SSR and hydrated, so server and client format alike.
  loader: () => ({ locale: getPreferredLocale() }),
  staleTime: Infinity,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "TV4Me" },
      {
        name: "description",
        content:
          "A quieter way to keep your TV library and episode progress in order.",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico" },
    ],
  }),
  component: RootDocument,
});

function RootDocument() {
  return (
    // The background sits on <html> too: Safari tints its status bar and
    // toolbars from the root canvas, which must follow the .dark class.
    <html lang="en" className="bg-background" suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* Written here, not in head(), which keeps only one tag per name.
            Follows the OS until the app's own theme is known (ThemeColorSync). */}
        <meta
          name="theme-color"
          media="(prefers-color-scheme: light)"
          content="#ffffff"
        />
        <meta
          name="theme-color"
          media="(prefers-color-scheme: dark)"
          content="#0a0a0a"
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <TooltipProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <ThemeColorSync />
            <Outlet />
            <Toaster />
          </ThemeProvider>
        </TooltipProvider>
        <Scripts />
      </body>
    </html>
  );
}
