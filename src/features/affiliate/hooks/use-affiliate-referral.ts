"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  getClientReferralCode,
  getValidatedClientReferralCode,
  setClientReferralCode,
  clearClientReferralCode,
} from "@/lib/affiliate/referral-cookie";
import { useValidateReferralCodeQuery } from "../api/affiliate-api";

export function useAffiliateReferral() {
  const searchParams = useSearchParams();
  const urlRef = searchParams?.get("ref")?.trim() || undefined;

  const [hasCheckedStorage, setHasCheckedStorage] = React.useState(false);
  const [storedCode, setStoredCode] = React.useState<string | undefined>(undefined);

  React.useEffect(() => {
    const code = getClientReferralCode(urlRef);
    setStoredCode(code);
    setHasCheckedStorage(true);
  }, [urlRef]);

  // Prefer urlRef immediately on first render so backend validation starts without waiting for useEffect
  const activeCode = urlRef || storedCode;

  // Query backend to validate the active code if present
  const {
    data: valRes,
    isLoading,
    isFetching,
    isError,
  } = useValidateReferralCodeQuery(activeCode || "", {
    skip: !activeCode,
  });

  React.useEffect(() => {
    if (!activeCode) return;

    if (valRes?.data?.valid && valRes.data.code) {
      setClientReferralCode(valRes.data.code, true);
    } else if (valRes?.data && !valRes.data.valid) {
      clearClientReferralCode();
    }
  }, [activeCode, valRes]);

  const validatedStored = hasCheckedStorage ? getValidatedClientReferralCode() : undefined;
  const matchesValidatedCache =
    Boolean(activeCode) &&
    Boolean(validatedStored) &&
    activeCode!.toUpperCase() === validatedStored!.toUpperCase();

  // If backend explicitly responded, trust backend response.
  // Otherwise, while fetching, trust matching validated cache if already validated in this session.
  const isValidReferral =
    valRes?.data !== undefined
      ? Boolean(valRes.data.valid)
      : matchesValidatedCache;

  // Still resolving if:
  // 1. We haven't checked client storage yet (and no urlRef), OR
  // 2. We have an activeCode and backend validation hasn't settled yet (and isn't already confirmed in cache).
  const isValidating =
    (!hasCheckedStorage && !urlRef) ||
    (Boolean(activeCode) &&
      !isValidReferral &&
      (isLoading || isFetching || (valRes === undefined && !isError)));

  return {
    referralCode: isValidReferral ? (valRes?.data?.code || activeCode) : undefined,
    pendingReferralCode: activeCode,
    isValidReferral,
    isValidating,
  };
}
