"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  FileBarChart,
  LayoutDashboard,
  ListChecks,
  Pencil,
  Settings,
  Snowflake,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { initials } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/components/layout/language-provider";
import type { StringKey } from "@/lib/i18n";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/lib/types";

const NAV_ITEMS: { href: string; labelKey: StringKey; icon: typeof LayoutDashboard }[] = [
  { href: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
  { href: "/calendar", labelKey: "calendar", icon: CalendarDays },
  { href: "/tasks", labelKey: "tasks", icon: ListChecks },
  { href: "/reports", labelKey: "reports", icon: FileBarChart },
  { href: "/settings", labelKey: "settings", icon: Settings },
];

export interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { t } = useI18n();
  const [profile, setProfile] = React.useState<Profile | null>(null);

  React.useEffect(() => {
    const supabase = createClient();
    let active = true;
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !active) return;
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (active && data) setProfile(data as Profile);
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
          <Snowflake className="h-5 w-5" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold">Factory Task Calendar</p>
          <p className="text-xs text-muted-foreground">Tuna Plant Ops</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname?.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {t(item.labelKey)}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar className="h-9 w-9">
            <AvatarFallback>{profile ? initials(profile.full_name) : "?"}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-medium">{profile?.full_name ?? "Loading..."}</p>
          </div>
          <Link
            href={`/welcome?redirectedFrom=${encodeURIComponent(pathname || "/dashboard")}`}
            onClick={onNavigate}
          >
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              aria-label={t("changeName")}
              title={t("changeName")}
            >
              <Pencil className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
