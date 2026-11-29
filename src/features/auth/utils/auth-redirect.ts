const AUTH_REDIRECT_STORAGE_KEY = "phuket_auth_redirect";

/**
 * Validates that a redirect target is a safe internal relative application route.
 * Rejects external URLs, protocol-relative URLs (//), backslash bypasses (/\),
 * control characters, and auth loops (/sign-in, /sign-up).
 */
export function sanitizeInternalRedirect(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return null;
  if (/[\r\n\t]/.test(trimmed)) return null;
  if (/^\/(sign-in|sign-up)(\?|#|$)/i.test(trimmed)) return null;
  return trimmed;
}

export function isCustomerAllowedRedirect(path: string): boolean {
  return (
    !path.startsWith("/dashboard/admin") &&
    !path.startsWith("/dashboard/staff") &&
    !path.startsWith("/dashboard/agent")
  );
}

export function saveAuthRedirect(path?: string | null): void {
  const safe = sanitizeInternalRedirect(path);
  if (!safe) return;
  try {
    window.sessionStorage.setItem(AUTH_REDIRECT_STORAGE_KEY, safe);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function getStoredAuthRedirect(): string | null {
  try {
    const stored = window.sessionStorage.getItem(AUTH_REDIRECT_STORAGE_KEY);
    return sanitizeInternalRedirect(stored);
  } catch {
    return null;
  }
}

export function clearStoredAuthRedirect(): void {
  try {
    window.sessionStorage.removeItem(AUTH_REDIRECT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function buildAuthHref(
  target: "/sign-in" | "/sign-up",
  redirect?: string | null
): string {
  const safe = sanitizeInternalRedirect(redirect);
  if (!safe) return target;
  return `${target}?redirect=${encodeURIComponent(safe)}`;
}
