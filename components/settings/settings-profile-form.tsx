"use client";

import Link from "next/link";

import type { Profile } from "@/lib/types";
import { initials } from "@/lib/utils";
import { useI18n } from "@/components/layout/language-provider";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

export interface SettingsProfileFormProps {
  profile: Profile | null;
}

export function SettingsProfileForm({ profile }: SettingsProfileFormProps) {
  const { t } = useI18n();

  if (!profile) {
    return <p className="text-sm text-muted-foreground">Loading...</p>;
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar className="h-14 w-14">
        <AvatarFallback className="text-lg">{initials(profile.full_name)}</AvatarFallback>
      </Avatar>
      <div className="flex-1">
        <p className="font-medium">{profile.full_name}</p>
        <p className="text-xs text-muted-foreground">
          This name is credited on tasks you create or edit.
        </p>
      </div>
      <Button asChild variant="outline" size="sm">
        <Link href={`/welcome?redirectedFrom=${encodeURIComponent("/settings")}`}>{t("changeName")}</Link>
      </Button>
    </div>
  );
}
