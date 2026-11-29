import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TourPackageDetailsSection } from "./tour-package-details-section";
import { TourPackageCheckoutPanel } from "@/features/checkout/components/tour-package-checkout-panel";
import { TourPackageSnapshotCard } from "@/features/bookings/components/tour-package-snapshot-card";
import {
  calculateTourPackagePreview,
  isTourPackageService,
  type TourPackagePricingSnapshot,
} from "../utils/tour-package-pricing";
import type { Tour } from "../types/tour";
import type {
  TourPackagePricingConfig,
  TourPackagePickupConfig,
} from "@/features/admin/types/product-builder";

const SAMPLE_PRICING: TourPackagePricingConfig = {
  currency: "THB",
  adultPrice: 2000,
  discountedPrice: 1800,
  childPrice: 1400,
  freeInfant: true,
  childAgeRange: "4-11",
  infantAgeRange: "0-3",
  minGuests: 1,
  maxGuests: 10,
  languageGuidePrice: 1500,
};

const SAMPLE_PICKUP: TourPackagePickupConfig = {
  locations: [
    { id: "loc-1", location: "Patong", pickupTime: "07:30 - 07:45" },
    { id: "loc-2", location: "Kata / Karon", pickupTime: "07:15 - 07:30" },
  ],
  freeTransferPiers: ["Royal Phuket Marina", "Ao Po Pier"],
  privateTransferPrice: 1500,
  privateTransferMaxPassengers: 8,
  currency: "THB",
};

const BASE_TOUR: Tour = {
  id: "tour-1",
  slug: "phi-phi-tour",
  title: "Phi Phi Island Tour",
  description: "Full day island tour",
  categoryId: "cat-1",
  images: [],
  duration: "Full Day",
  durationCategory: "full-day",
  destination: "Phi Phi Islands",
  destinationCategory: "phi-phi-islands",
  tourType: "island-tours",
  price: { amount: 1800, currency: "THB", hasPrice: true },
  editorType: "TOUR_PACKAGE",
  metadata: {
    editorType: "TOUR_PACKAGE",
    tourPackagePricing: SAMPLE_PRICING,
    tourPackagePickup: SAMPLE_PICKUP,
    taxRate: 7,
  },
};

describe("TOUR_PACKAGE Public Details, Checkout, Snapshot & Isolation", () => {
  it("renders configured pricing and pickup info on Public Tour Details", () => {
    render(<TourPackageDetailsSection tour={BASE_TOUR} />);
    expect(screen.getByTestId("tour-package-pricing-card")).toBeTruthy();
    expect(screen.getByTestId("tour-package-pickup-card")).toBeTruthy();
    expect(screen.getByText(/Ages 4-11/i)).toBeTruthy();
    expect(screen.getByText(/Ages 0-3/i)).toBeTruthy();
    expect(screen.getByText(/Language Guide/i)).toBeTruthy();
    expect(screen.getByText(/Patong/i)).toBeTruthy();
    expect(screen.getByText(/07:30 - 07:45/i)).toBeTruthy();
    expect(screen.getByText(/Royal Phuket Marina/i)).toBeTruthy();
    expect(screen.getByText(/Ao Po Pier/i)).toBeTruthy();
    expect(screen.getByText(/Up to 1–8 passengers per van/i)).toBeTruthy();
  });

  it("handles missing optional configuration safely without empty sections", () => {
    const emptyTour: Tour = { ...BASE_TOUR, metadata: { editorType: "TOUR_PACKAGE" } };
    const { container } = render(<TourPackageDetailsSection tour={emptyTour} />);
    expect(container.firstChild).toBeNull();
  });

  it("calculates checkout preview for adult, child, free/paid infant, language guide, private transfer, and VAT", () => {
    const preview = calculateTourPackagePreview(SAMPLE_PRICING, {
      adults: 2,
      children: 1,
      infants: 1,
      includeLanguageGuide: true,
      isPrivateTransfer: true,
      pickupConfig: SAMPLE_PICKUP,
      taxRate: 7,
    });
    // Adult 2*1800=3600 (discount 400), Child 1400, Infant 0, Guide 1500, Private 1500 -> 8000; VAT 7% = 560 -> 8560
    expect(preview.adultSubtotal).toBe(3600);
    expect(preview.discountAmount).toBe(400);
    expect(preview.childSubtotal).toBe(1400);
    expect(preview.infantSubtotal).toBe(0);
    expect(preview.languageGuidePrice).toBe(1500);
    expect(preview.privateTransferCharge).toBe(1500);
    expect(preview.taxAmount).toBe(560);
    expect(preview.finalTotal).toBe(8560);
    expect(preview.guestLimitError).toBeNull();

    // Paid infant + guest limit exceeded
    const paidInfantPreview = calculateTourPackagePreview(
      { ...SAMPLE_PRICING, freeInfant: false, infantPrice: 400, maxGuests: 3 },
      { adults: 2, children: 1, infants: 1, includeLanguageGuide: false, isPrivateTransfer: false }
    );
    expect(paidInfantPreview.infantSubtotal).toBe(400);
    expect(paidInfantPreview.guestLimitError).toMatch(/Maximum 3 guest/i);
  });

  it("renders interactive checkout panel and hides language guide when not configured", () => {
    const onAdultsChange = vi.fn();
    const onGuideChange = vi.fn();
    const onPrivateChange = vi.fn();
    const onSelectPickup = vi.fn();
    const preview = calculateTourPackagePreview(SAMPLE_PRICING, {
      adults: 2,
      children: 0,
      infants: 0,
      includeLanguageGuide: false,
      isPrivateTransfer: false,
      pickupConfig: SAMPLE_PICKUP,
    });

    const { rerender } = render(
      <TourPackageCheckoutPanel
        pricing={SAMPLE_PRICING}
        pickup={SAMPLE_PICKUP}
        preview={preview}
        adults={2}
        childrenCount={0}
        infants={0}
        onAdultsChange={onAdultsChange}
        onChildrenChange={vi.fn()}
        onInfantsChange={vi.fn()}
        includeLanguageGuide={false}
        onIncludeLanguageGuideChange={onGuideChange}
        selectedPickupLocation=""
        selectedPickupTime=""
        onSelectPickup={onSelectPickup}
        isPrivateTransfer={false}
        onPrivateTransferChange={onPrivateChange}
      />
    );

    expect(screen.getByTestId("tp-language-guide-section")).toBeTruthy();
    fireEvent.click(screen.getByTestId("tp-language-guide-checkbox"));
    expect(onGuideChange).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByTestId("tp-private-transfer-checkbox"));
    expect(onPrivateChange).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByText(/Select pickup location/i));
    fireEvent.click(screen.getByText(/Patong \(07:30 - 07:45\)/i));
    expect(onSelectPickup).toHaveBeenCalledWith("Patong", "07:30 - 07:45");

    // Hide language guide when not configured
    const noGuidePricing = { ...SAMPLE_PRICING, languageGuidePrice: null };
    const noGuidePreview = calculateTourPackagePreview(noGuidePricing, {
      adults: 2,
      children: 0,
      infants: 0,
    });
    rerender(
      <TourPackageCheckoutPanel
        pricing={noGuidePricing}
        pickup={SAMPLE_PICKUP}
        preview={noGuidePreview}
        adults={2}
        childrenCount={0}
        infants={0}
        onAdultsChange={onAdultsChange}
        onChildrenChange={vi.fn()}
        onInfantsChange={vi.fn()}
        includeLanguageGuide={false}
        onIncludeLanguageGuideChange={onGuideChange}
        selectedPickupLocation=""
        selectedPickupTime=""
        onSelectPickup={onSelectPickup}
        isPrivateTransfer={false}
        onPrivateTransferChange={onPrivateChange}
      />
    );
    expect(screen.queryByTestId("tp-language-guide-section")).toBeNull();
  });

  it("renders historical TourPackageSnapshotCard and handles legacy bookings safely", () => {
    const snapshot: TourPackagePricingSnapshot = {
      packageName: "Phi Phi Island Tour",
      currency: "THB",
      adultQuantity: 2,
      adultPrice: 1800,
      adultOriginalPrice: 2000,
      adultSubtotal: 3600,
      discountAmount: 400,
      childQuantity: 1,
      childPrice: 1400,
      childSubtotal: 1400,
      infantQuantity: 1,
      infantPrice: 0,
      infantSubtotal: 0,
      childAgeRange: "4-11",
      infantAgeRange: "0-3",
      languageGuideSelected: true,
      languageGuidePrice: 1500,
      pickupLocation: "Patong",
      pickupTime: "07:30 - 07:45",
      isPrivateTransfer: true,
      privateTransferPrice: 1500,
      taxRate: 7,
      taxAmount: 560,
      subtotal: 6500,
      finalTotal: 8560,
    };

    const { rerender, container } = render(
      <TourPackageSnapshotCard snapshot={snapshot} />
    );
    expect(screen.getByTestId("tour-package-snapshot-card")).toBeTruthy();
    expect(screen.getByText(/Phi Phi Island Tour/i)).toBeTruthy();
    expect(screen.getByText(/Language Guide Add-on/i)).toBeTruthy();
    expect(screen.getByText(/Private Transfer/i)).toBeTruthy();
    expect(screen.getByText(/VAT \(7%\)/i)).toBeTruthy();

    // Legacy booking without snapshot
    rerender(<TourPackageSnapshotCard snapshot={null} />);
    expect(container.firstChild).toBeNull();
  });

  it("enforces package isolation across all six package types", () => {
    const meta = { tourPackagePricing: SAMPLE_PRICING };
    expect(isTourPackageService("TOUR_PACKAGE", meta)).toBe(true);
    expect(isTourPackageService("AQUATHRILL", meta)).toBe(false);
    expect(isTourPackageService("JETSKI", meta)).toBe(false);
    expect(isTourPackageService("ATV", meta)).toBe(false);
    expect(isTourPackageService("BUGGY", meta)).toBe(false);
    expect(isTourPackageService("SIREY_ELEPHANTS", meta)).toBe(false);
  });
});
