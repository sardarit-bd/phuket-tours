import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  PackagesConfigTab,
  parseZoneDescription,
  serializeZoneDescription,
} from "./packages-config-tab";
import * as adminApiModule from "../../../api/admin-api";

vi.mock("../../../api/admin-api", () => {
  return {
    useGetAdminServicePackagesQuery: vi.fn(),
    useCreateAdminServicePackageMutation: vi.fn(),
    useUpdateAdminServicePackageMutation: vi.fn(),
    useDeleteAdminServicePackageMutation: vi.fn(),
    useGetAdminServiceTimeSlotsQuery: vi.fn(),
    useCreateAdminServiceTimeSlotMutation: vi.fn(),
    useUpdateAdminServiceTimeSlotMutation: vi.fn(),
    useDeleteAdminServiceTimeSlotMutation: vi.fn(),
    useGetAdminPickupZonesQuery: vi.fn(),
    useCreateAdminPickupZoneMutation: vi.fn(),
    useUpdateAdminPickupZoneMutation: vi.fn(),
    useDeleteAdminPickupZoneMutation: vi.fn(),
  };
});

describe("PackagesConfigTab - Pickup Schedule Amendment", () => {
  const mockOnPricingTypeChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(adminApiModule.useGetAdminServicePackagesQuery).mockReturnValue({
      data: {
        success: true,
        message: "Packages retrieved",
        data: [
          {
            id: "pkg-1",
            serviceId: "tour-123",
            name: "60 Min Self-Drive Boat",
            description: "Exciting 60 min tour",
            durationMinutes: 60,
            boatSize: "12 Ft",
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 3500,
            netPrice: 2800,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
            createdAt: "2026-11-24T00:00:00.000Z",
            updatedAt: "2026-11-24T00:00:00.000Z",
          },
        ],
      },
      isLoading: false,
      refetch: vi.fn(),
    } as any);

    vi.mocked(adminApiModule.useCreateAdminServicePackageMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) }),
      { isLoading: false },
    ] as any);
    vi.mocked(adminApiModule.useUpdateAdminServicePackageMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) }),
      { isLoading: false },
    ] as any);
    vi.mocked(adminApiModule.useDeleteAdminServicePackageMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) }),
      { isLoading: false },
    ] as any);

    vi.mocked(adminApiModule.useGetAdminServiceTimeSlotsQuery).mockReturnValue({
      data: {
        success: true,
        message: "Time slots retrieved",
        data: [
          {
            id: "slot-1",
            serviceId: "tour-123",
            packageId: null,
            name: "Morning Session",
            departureTime: "09:00",
            capacity: 4,
            isActive: true,
            sortOrder: 0,
            createdAt: "2026-11-24T00:00:00.000Z",
            updatedAt: "2026-11-24T00:00:00.000Z",
          },
        ],
      },
      isLoading: false,
      refetch: vi.fn(),
    } as any);

    vi.mocked(adminApiModule.useCreateAdminServiceTimeSlotMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) }),
      { isLoading: false },
    ] as any);
    vi.mocked(adminApiModule.useUpdateAdminServiceTimeSlotMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) }),
      { isLoading: false },
    ] as any);
    vi.mocked(adminApiModule.useDeleteAdminServiceTimeSlotMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) }),
      { isLoading: false },
    ] as any);

    // Provide client-defined reference zones:
    // 1. Kata Beach, Karon Beach (Free, Morning 07:15, Afternoon 12:00, Private Car 1600 THB)
    // 2. Laguna, Bangtao (250 THB / Person, Morning 07:30, Afternoon 12:00)
    // 3. Maikhao, Nai Yang (2,000 THB / Van, Morning 07:00, Afternoon 12:00)
    vi.mocked(adminApiModule.useGetAdminPickupZonesQuery).mockReturnValue({
      data: {
        success: true,
        message: "Pickup zones retrieved",
        data: [
          {
            id: "zone-1",
            serviceId: "tour-123",
            operatorName: "AquaThrill",
            zoneName: "Kata Beach, Karon Beach",
            description: serializeZoneDescription("Standard free area", {
              morningPickupTime: "07:15",
              afternoonPickupTime: "12:00",
              hasPrivateTransfer: true,
              privateTransferCharge: 1600,
            }),
            surchargeAmount: 0,
            surchargeUnit: "PER_BOOKING",
            currency: "THB",
            isActive: true,
            sortOrder: 0,
            createdAt: "2026-11-24T00:00:00.000Z",
            updatedAt: "2026-11-24T00:00:00.000Z",
          },
          {
            id: "zone-2",
            serviceId: "tour-123",
            operatorName: "AquaThrill",
            zoneName: "Laguna, Bangtao, Surin Beach",
            description: serializeZoneDescription("Per person surcharge area", {
              morningPickupTime: "07:30",
              afternoonPickupTime: "12:00",
              hasPrivateTransfer: false,
            }),
            surchargeAmount: 250,
            surchargeUnit: "PER_PERSON",
            currency: "THB",
            isActive: true,
            sortOrder: 1,
            createdAt: "2026-11-24T00:00:00.000Z",
            updatedAt: "2026-11-24T00:00:00.000Z",
          },
          {
            id: "zone-3",
            serviceId: "tour-123",
            operatorName: "AquaThrill",
            zoneName: "Maikhao, Nai Yang, Nai Thon",
            description: serializeZoneDescription("Van surcharge area", {
              morningPickupTime: "07:00",
              afternoonPickupTime: "12:00",
              hasPrivateTransfer: false,
            }),
            surchargeAmount: 2000,
            surchargeUnit: "PER_VEHICLE",
            currency: "THB",
            isActive: true,
            sortOrder: 2,
            createdAt: "2026-11-24T00:00:00.000Z",
            updatedAt: "2026-11-24T00:00:00.000Z",
          },
        ],
      },
      isLoading: false,
      refetch: vi.fn(),
    } as any);

    vi.mocked(adminApiModule.useCreateAdminPickupZoneMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) }),
      { isLoading: false },
    ] as any);
    vi.mocked(adminApiModule.useUpdateAdminPickupZoneMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) }),
      { isLoading: false },
    ] as any);
    vi.mocked(adminApiModule.useDeleteAdminPickupZoneMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) }),
      { isLoading: false },
    ] as any);
  });

  it("renders pier arrival deadlines (08:30 AM & 12:30 PM)", () => {
    render(
      <PackagesConfigTab
        serviceId="tour-123"
        pricingType="PER_PACKAGE"
        onPricingTypeChange={mockOnPricingTypeChange}
        operatorName="AquaThrill"
      />
    );

    expect(screen.getByText("Pier Arrival Deadlines:")).toBeInTheDocument();
    expect(screen.getByText(/08:30 AM/)).toBeInTheDocument();
    expect(screen.getByText(/12:30 PM/)).toBeInTheDocument();
  });

  it("renders pickup zones with morning and afternoon pickup times", () => {
    render(
      <PackagesConfigTab
        serviceId="tour-123"
        pricingType="PER_PACKAGE"
        onPricingTypeChange={mockOnPricingTypeChange}
        operatorName="AquaThrill"
      />
    );

    expect(screen.getByText("Kata Beach, Karon Beach")).toBeInTheDocument();
    expect(screen.getByText("07:15")).toBeInTheDocument();
    expect(screen.getAllByText("12:00").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("FREE INCLUDED")).toBeInTheDocument();
    expect(screen.getByText("+1,600 THB / Car")).toBeInTheDocument();

    expect(screen.getByText("Laguna, Bangtao, Surin Beach")).toBeInTheDocument();
    expect(screen.getByText("07:30")).toBeInTheDocument();
    expect(screen.getByText("+250 THB")).toBeInTheDocument();
    expect(screen.getByText("/ Person")).toBeInTheDocument();

    expect(screen.getByText("Maikhao, Nai Yang, Nai Thon")).toBeInTheDocument();
    expect(screen.getByText("07:00")).toBeInTheDocument();
    expect(screen.getByText("+2,000 THB")).toBeInTheDocument();
    expect(screen.getByText("/ Van")).toBeInTheDocument();
  });

  it("opens Schedule Guide lightbox modal when clicking View Schedule Guide", () => {
    render(
      <PackagesConfigTab
        serviceId="tour-123"
        pricingType="PER_PACKAGE"
        onPricingTypeChange={mockOnPricingTypeChange}
        operatorName="AquaThrill"
      />
    );

    const guideBtn = screen.getByRole("button", { name: /view schedule guide/i });
    fireEvent.click(guideBtn);

    expect(screen.getByText("AquaThrill Official Pickup & Transfer Schedule")).toBeInTheDocument();
    expect(screen.getByText("Boat Lagoon, Leam Hin, Koh Kaew")).toBeInTheDocument();
    expect(screen.getByText("Phuket Town, Sirey")).toBeInTheDocument();
    expect(screen.getByText(/THB 1,600 per car/i)).toBeInTheDocument();
  });

  it("parses and serializes structured zone descriptions correctly", () => {
    const serialized = serializeZoneDescription("Resort area", {
      morningPickupTime: "07:45",
      afternoonPickupTime: "12:30",
      hasPrivateTransfer: true,
      privateTransferCharge: 1600,
    });

    const parsed = parseZoneDescription(serialized);
    expect(parsed.notes).toBe("Resort area");
    expect(parsed.schedule.morningPickupTime).toBe("07:45");
    expect(parsed.schedule.afternoonPickupTime).toBe("12:30");
    expect(parsed.schedule.hasPrivateTransfer).toBe(true);
    expect(parsed.schedule.privateTransferCharge).toBe(1600);

    // Backward compatibility with legacy plain-text description
    const legacyParsed = parseZoneDescription("Old plain description text");
    expect(legacyParsed.notes).toBe("Old plain description text");
    expect(legacyParsed.schedule.morningPickupTime).toBe("");
    expect(legacyParsed.schedule.hasPrivateTransfer).toBe(false);
  });
});
