"use client";

import { useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "../slices/auth-slice";

/**
 * Returns true ONLY when the authenticated user's role is ADMIN.
 * Staff, Agent, Customer, and Guest all return false.
 */
export function useIsAdminRole(): boolean {
  const user = useAppSelector(selectCurrentUser);
  return String(user?.role || "").toUpperCase() === "ADMIN";
}
