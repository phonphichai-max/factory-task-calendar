"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/components/layout/language-provider";
import { LanguageToggle } from "@/components/layout/language-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Not a gate — every visitor already has a session and an auto-generated
// display name (see handle_new_user in supabase/schema.sql). This page is
// purely an optional "change your name" utility, reached via the sidebar's
// pencil icon.
export default function WelcomePage() {
  const router = useRouter();
  const { t } = useI18n();

  const [name, setName] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoaded(true);
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .single();
      if (profile?.full_name) setName(profile.full_name);
      setLoaded(true);
    })();
  }, []);

  function redirectTarget() {
    const params = new URLSearchParams(window.location.search);
    return params.get("redirectedFrom") || "/dashboard";
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setSaving(true);
    setError(null);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("No session yet — please reload and try again.");

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ full_name: trimmed })
        .eq("id", user.id);
      if (updateError) throw updateError;

      router.push(redirectTarget());
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setSaving(false);
    }
  }

  return (
    <Card className="w-full max-w-md rounded-2xl border-0 p-8 shadow-xl shadow-slate-200/50 dark:shadow-none">
      <div className="mb-8 flex items-start justify-between text-center">
        <div className="w-9" />
        <div className="flex-1">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-xl font-bold text-white">
            FT
          </div>
          <h1 className="text-xl font-semibold tracking-tight">{t("changeName")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("whoSub")}</p>
        </div>
        <LanguageToggle />
      </div>

      <form className="space-y-4" onSubmit={handleSave}>
        <div className="space-y-1.5">
          <Label htmlFor="name">{t("yourName")}</Label>
          <Input
            id="name"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Somchai Suksawat"
            disabled={!loaded}
          />
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => router.push(redirectTarget())}
            disabled={saving}
          >
            {t("cancel")}
          </Button>
          <Button type="submit" className="flex-1" disabled={saving || !loaded || !name.trim()}>
            {saving ? "..." : t("saveChanges")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
