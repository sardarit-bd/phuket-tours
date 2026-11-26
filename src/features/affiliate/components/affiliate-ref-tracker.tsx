"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useTrackAffiliateClickMutation } from "../api/affiliate-api";
import {
  setClientReferralCode,
  clearClientReferralCode,
} from "@/lib/affiliate/referral-cookie";

function AffiliateRefTrackerInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [trackClick] = useTrackAffiliateClickMutation();
  const lastTrackedRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    const ref = searchParams?.get("ref")?.trim();
    if (!ref) return;

    // Cache the referral code in persistent client storage
    setClientReferralCode(ref, false);

    const dedupeKey = `${ref}:${pathname}`;
    if (lastTrackedRef.current === dedupeKey) return;
    lastTrackedRef.current = dedupeKey;

    const landingUrl = `${pathname || "/"}${searchParams?.toString() ? `?${searchParams.toString()}` : ""}`;
    const referrer = typeof document !== "undefined" ? document.referrer || null : null;

    void trackClick({ code: ref, landingUrl, referrer })
      .unwrap()
      .then((res) => {
        if (res.data?.valid && res.data?.code) {
          setClientReferralCode(res.data.code, true);
        } else {
          clearClientReferralCode();
        }
      })
      .catch(() => {
        // Keep existing pending code on network failure
      });
  }, [pathname, searchParams, trackClick]);

  return null;
}

export function AffiliateRefTracker() {
  return (
    <React.Suspense fallback={null}>
      <AffiliateRefTrackerInner />
    </React.Suspense>
  );
}
