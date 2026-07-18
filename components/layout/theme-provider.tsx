"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ThemeProviderProps } from "next-themes/dist/types";

/** Thin re-export wrapper so app/layout.tsx can import { ThemeProvider }
 * from "@/components/layout/theme-provider" without pulling next-themes
 * directly into a Server Component. */
export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
