"use client";

import * as React from "react";

import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { Toaster } from "@/components/ui/toaster";
import { TaskModal } from "@/components/tasks/task-modal";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [quickAddOpen, setQuickAddOpen] = React.useState(false);
  const [profiles, setProfiles] = React.useState<Profile[]>([]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("profiles").select("*").order("full_name");
      if (active && data) setProfiles(data as Profile[]);
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="hidden w-72 shrink-0 border-r border-border lg:block">
        <Sidebar />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onQuickAdd={() => setQuickAddOpen(true)} />
        <main className="flex-1 overflow-y-auto scrollbar-thin p-4 sm:p-6">{children}</main>
      </div>
      <TaskModal
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        mode="create"
        profiles={profiles}
        onSaved={() => setQuickAddOpen(false)}
      />
      <Toaster />
    </div>
  );
}
