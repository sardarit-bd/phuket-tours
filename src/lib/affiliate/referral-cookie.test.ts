import { describe, it, expect, beforeEach } from "vitest";
import { getClientReferralCode, setClientReferralCode } from "./referral-cookie";

describe("referral-cookie helpers", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it("stores and retrieves referral code from sessionStorage & localStorage", () => {
    setClientReferralCode("AFFB5XAWS");
    expect(getClientReferralCode()).toBe("AFFB5XAWS");
  });

  it("prioritizes urlParam if provided and caches it", () => {
    const code = getClientReferralCode("AFFNEW123");
    expect(code).toBe("AFFNEW123");
    expect(sessionStorage.getItem("pt_aff_ref_code")).toBe("AFFNEW123");
    expect(localStorage.getItem("pt_aff_ref_code")).toBe("AFFNEW123");
  });

  it("returns undefined if no referral code is stored or passed", () => {
    expect(getClientReferralCode()).toBeUndefined();
  });
});
