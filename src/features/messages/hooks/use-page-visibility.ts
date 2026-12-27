"use client";

import * as React from "react";

/**
 * Tracks whether the browser tab is currently visible so RTK Query polling
 * can pause automatically when the tab is inactive.
 */
export function usePageVisibility(): boolean {
  const [isVisible, setIsVisible] = React.useState<boolean>(() => {
    if (typeof document === "undefined") return true;
    return document.visibilityState !== "hidden";
  });

  React.useEffect(() => {
    if (typeof document === "undefined") return;

    const handleVisibilityChange = () => {
      setIsVisible(document.visibilityState !== "hidden");
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return isVisible;
}
