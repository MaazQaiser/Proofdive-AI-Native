"use client";

import { Bell, Settings } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/ThemeToggle";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

function HeaderIconTooltip({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={cn("group relative inline-flex", className)}>
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute top-full left-1/2 z-50 mt-2 -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-overline whitespace-nowrap text-background opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}

type RoleShellUtilityActionsProps = {
  settingsHref: string;
  notificationsPanel: ReactNode;
  /** The app's light/dark switch. Only for shells that follow the theme
   *  (org admin, partner): dark is the default there too, and this is the
   *  user's way to light. Super admin keeps its fixed light canvas. */
  themeToggle?: boolean;
  className?: string;
};

/** Settings / Notifications icons with hover tooltips for role shell headers. */
export function RoleShellUtilityActions({
  settingsHref,
  notificationsPanel,
  themeToggle = false,
  className,
}: RoleShellUtilityActionsProps) {
  return (
    <div className={cn("flex items-center gap-3 text-muted-foreground", className)}>
      {themeToggle ? <ThemeToggle className="size-8 text-muted-foreground" /> : null}
      <HeaderIconTooltip label="Settings">
        <Link href={settingsHref} aria-label="Settings" className="hover:text-foreground">
          <Settings className="h-4 w-4" />
        </Link>
      </HeaderIconTooltip>
      <Popover>
        <HeaderIconTooltip label="Notifications">
          <PopoverTrigger asChild>
            <button type="button" aria-label="Notifications" className="hover:text-foreground">
              <Bell className="h-4 w-4" />
            </button>
          </PopoverTrigger>
        </HeaderIconTooltip>
        <PopoverContent
          align="end"
          sideOffset={12}
          className="app-canvas-wash w-auto overflow-hidden p-0"
        >
          {notificationsPanel}
        </PopoverContent>
      </Popover>
    </div>
  );
}
