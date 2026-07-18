"use client";

import { Languages } from "lucide-react";

import { LANGS } from "@/lib/i18n";
import { useI18n } from "@/components/layout/language-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function LanguageToggle() {
  const { lang, setLang } = useI18n();

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-xl" aria-label="Change language">
              <Languages className="h-[1.1rem] w-[1.1rem]" />
              <span className="sr-only">Change language</span>
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>Language: {lang === "en" ? "English" : "ไทย"}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end">
        {LANGS.map((l) => (
          <DropdownMenuItem key={l.value} onClick={() => setLang(l.value)}>
            {l.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
