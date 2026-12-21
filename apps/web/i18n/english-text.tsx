// Purpose: Marks English-only seeded text with lang="en" when the active UI locale is Hindi.
"use client";

import type { ReactNode } from "react";
import { usePreferences } from "@/features/preferences/preferences-provider";

export function EnglishText({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { locale } = usePreferences();
  return (
    <span lang={locale === "hi" ? "en" : undefined} className={className}>
      {children}
    </span>
  );
}
