/**
 * Utility helpers to read, validate and preserve the affiliate referral code on the frontend.
 */

const AFFILIATE_REF_STORAGE_KEY = "pt_aff_ref_code";
const AFFILIATE_REF_VALIDATED_KEY = "pt_aff_ref_validated";

/**
 * Stores the referral code in sessionStorage and localStorage as a client-side fallback.
 */
export function setClientReferralCode(code: string, isValidated: boolean = false): void {
  if (typeof window === "undefined" || !code) return;
  try {
    sessionStorage.setItem(AFFILIATE_REF_STORAGE_KEY, code.trim());
    localStorage.setItem(AFFILIATE_REF_STORAGE_KEY, code.trim());
    if (isValidated) {
      sessionStorage.setItem(AFFILIATE_REF_VALIDATED_KEY, code.trim());
      localStorage.setItem(AFFILIATE_REF_VALIDATED_KEY, code.trim());
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Clears client-side stored referral code if proven invalid.
 */
export function clearClientReferralCode(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(AFFILIATE_REF_STORAGE_KEY);
    localStorage.removeItem(AFFILIATE_REF_STORAGE_KEY);
    sessionStorage.removeItem(AFFILIATE_REF_VALIDATED_KEY);
    localStorage.removeItem(AFFILIATE_REF_VALIDATED_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Retrieves the active referral code from URL search param, sessionStorage, or localStorage.
 */
export function getClientReferralCode(urlParam?: string | null): string | undefined {
  if (urlParam && urlParam.trim()) {
    setClientReferralCode(urlParam.trim(), false);
    return urlParam.trim();
  }

  if (typeof window === "undefined") return undefined;

  try {
    const sessionVal = sessionStorage.getItem(AFFILIATE_REF_STORAGE_KEY);
    if (sessionVal && sessionVal.trim()) return sessionVal.trim();

    const localVal = localStorage.getItem(AFFILIATE_REF_STORAGE_KEY);
    if (localVal && localVal.trim()) return localVal.trim();

    return undefined;
  } catch {
    return undefined;
  }
}

/**
 * Checks if a referral code is marked as validated by the backend.
 */
export function getValidatedClientReferralCode(): string | undefined {
  if (typeof window === "undefined") return undefined;

  try {
    const sessionVal = sessionStorage.getItem(AFFILIATE_REF_VALIDATED_KEY);
    if (sessionVal && sessionVal.trim()) return sessionVal.trim();

    const localVal = localStorage.getItem(AFFILIATE_REF_VALIDATED_KEY);
    if (localVal && localVal.trim()) return localVal.trim();

    return undefined;
  } catch {
    return undefined;
  }
}
