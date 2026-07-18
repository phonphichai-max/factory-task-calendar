"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, Menu, Plus, Search } from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Sidebar } from "@/components/layout/sidebar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LanguageToggle } from "@/components/layout/language-toggle";
import { useI18n } from "@/components/layout/language-provider";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export interface TopbarProps {
  onQuickAdd?: () => void;
}

export function Topbar({ onQuickAdd }: TopbarProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [notifCount, setNotifCount] = React.useState<number>(0);
  const [notifItems, setNotifItems] = React.useState<{ id: string; message: string; created_at: string }[]>([]);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("notifications")
          .select("id, message, created_at, read")
          .order("created_at", { ascending: false })
          .limit(10);
        if (!active || error || !data) return;
        setNotifItems(data.map((d: any) => ({ id: d.id, message: d.message, created_at: d.created_at })));
        setNotifCount(data.filter((d: any) => !d.read).length);
      } catch {
        // notifications table may not exist yet — fail silently, bell just shows 0
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/tasks?search=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <Sidebar onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation menu"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={searchRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPh")}
          className="pl-9 pr-14"
          aria-label="Global search"
        />
        <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
          &#8984;K
        </kbd>
      </form>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <Button onClick={onQuickAdd} size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">{t("quickAdd")}</span>
        </Button>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
              <Bell className="h-[1.1rem] w-[1.1rem]" />
              {notifCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px]"
                >
                  {notifCount > 9 ? "9+" : notifCount}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80">
            <p className="mb-2 text-sm font-semibold">Notifications</p>
            {notifItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notifications yet.</p>
            ) : (
              <ul className="space-y-2 max-h-72 overflow-y-auto scrollbar-thin">
                {notifItems.map((n) => (
                  <li key={n.id} className="rounded-lg border border-border p-2 text-xs">
                    {n.message}
                  </li>
                ))}
              </ul>
            )}
          </PopoverContent>
        </Popover>

        <LanguageToggle />
        <ThemeToggle />
      </div>
    </header>
  );
}
