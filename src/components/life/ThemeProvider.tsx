"use client";

import { Suspense, createContext, useContext } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { THEME_MAP } from "@/data/life/themes";

type Theme = "ocean" | "cosmic";

const ThemeContext = createContext<{ theme: Theme }>({ theme: "ocean" });

// Static route segments directly under /life/ that are not a world id.
const RESERVED_SEGMENTS = new Set(["alien", "design-your-alien", "gallery", "learn"]);

function resolveTheme(pathname: string, searchParams: URLSearchParams, defaultTheme: Theme): Theme {
  // 1. World encoded in the URL path, e.g. /life/europa, /life/mars.
  const segment = pathname.split("/")[2];
  if (segment && !RESERVED_SEGMENTS.has(segment) && segment in THEME_MAP) {
    return THEME_MAP[segment];
  }

  // 2. World passed as a query param, e.g. design-your-alien?world=titan.
  const world = searchParams.get("world");
  if (world && world in THEME_MAP) {
    return THEME_MAP[world];
  }
  if (world?.startsWith("dynamic:")) {
    return "cosmic";
  }

  // 3. Legacy ?theme= override — kept for any previously-shared/exported URLs.
  const explicitTheme = searchParams.get("theme");
  if (explicitTheme === "ocean" || explicitTheme === "cosmic") {
    return explicitTheme;
  }

  return defaultTheme;
}

// Split out because useSearchParams() requires a <Suspense> boundary to avoid
// forcing the whole route to client-side render during static generation
// (e.g. the prerendered /life/[planet] pages).
function ThemeResolver({
  defaultTheme,
  children,
}: {
  defaultTheme: Theme;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const theme = resolveTheme(pathname, searchParams, defaultTheme);

  return (
    <div data-theme={theme} className="min-h-screen bg-life-bg-primary text-life-text-primary">
      <ThemeContext.Provider value={{ theme }}>
        {children}
      </ThemeContext.Provider>
    </div>
  );
}

export function ThemeProvider({
  defaultTheme = "ocean",
  children,
}: {
  defaultTheme?: Theme;
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={<div data-theme={defaultTheme} className="min-h-screen bg-life-bg-primary text-life-text-primary" />}
    >
      <ThemeResolver defaultTheme={defaultTheme}>{children}</ThemeResolver>
    </Suspense>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
