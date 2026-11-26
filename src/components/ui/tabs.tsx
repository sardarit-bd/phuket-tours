"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TabItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  disabled?: boolean;
}

export type TabsVariant = "pill" | "underline" | "segmented";

export interface TabsProps<T extends string = string> {
  tabs: TabItem<T>[];
  activeTab: T;
  onTabChange: (tabId: T) => void;
  variant?: TabsVariant;
  className?: string;
  tabClassName?: string;
  "aria-label"?: string;
}

export function Tabs<T extends string = string>({
  tabs,
  activeTab,
  onTabChange,
  variant = "pill",
  className,
  tabClassName,
  "aria-label": ariaLabel = "Tabs Navigation",
}: TabsProps<T>) {
  return (
    <nav
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "flex items-center",
        variant === "pill" && "gap-2 overflow-x-auto py-1",
        variant === "underline" && "gap-6 border-b border-border overflow-x-auto",
        variant === "segmented" && "p-1 rounded-xl bg-slate-100/80 border border-slate-200/60 inline-flex gap-1",
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={`tabpanel-${tab.id}`}
            id={`tab-${tab.id}`}
            disabled={tab.disabled}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "inline-flex items-center gap-2 whitespace-nowrap text-xs font-semibold transition-all select-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed outline-none",
              variant === "pill" && [
                "px-3.5 py-1.5 rounded-full border",
                isActive
                  ? "bg-[#176779] text-white border-[#176779] shadow-xs"
                  : "bg-white text-muted-foreground border-border hover:border-[#176779]/40 hover:text-foreground",
              ],
              variant === "underline" && [
                "py-2.5 border-b-2 -mb-px font-bold",
                isActive
                  ? "border-[#176779] text-[#176779]"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-slate-300",
              ],
              variant === "segmented" && [
                "px-3 py-1.5 rounded-lg font-medium",
                isActive
                  ? "bg-white text-[#18282A] shadow-xs font-bold"
                  : "text-muted-foreground hover:text-foreground",
              ],
              tabClassName
            )}
          >
            {tab.icon && <span className="shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={cn(
                  "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-bold",
                  isActive ? "bg-white/20 text-white" : "bg-slate-100 text-muted-foreground"
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
