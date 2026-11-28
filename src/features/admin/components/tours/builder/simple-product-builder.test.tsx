import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { SimpleProductBuilder } from "./simple-product-builder";

const mockCreateService = vi.fn();
const mockGetOrCreateRevision = vi.fn();
const mockSaveRevision = vi.fn();
const mockPublishRevision = vi.fn();
const mockArchiveService = vi.fn();
const mockRestoreService = vi.fn();
const mockRefetchService = vi.fn();

const mockGlobalZones = [
  {
    id: "zone-patong",
    zoneName: "Patong Beach",
    areaName: "West Coast",
    morningPickupTime: "07:30",
    afternoonPickupTime: "12:30",
    surchargeAmount: 0,
    privateTransferCharge: 1200,
    isActive: true,
    serviceId: null,
  },
];

vi.mock("../../../api/admin-api", () => ({
  useGetAdminServiceByIdQuery: () => ({
    data: {
      data: {
        id: "svc-1",
        name: "7 Islands Jet Ski Safari",
        status: "PUBLISHED",
        archivedAt: null,
      },
    },
    refetch: mockRefetchService,
  }),
  useCreateAdminServiceMutation: () => [
    (args: unknown) => ({ unwrap: () => mockCreateService(args) }),
    { isLoading: false },
  ],
  useGetOrCreateServiceRevisionMutation: () => [
    (args: unknown) => ({ unwrap: () => mockGetOrCreateRevision(args) }),
    { isLoading: false },
  ],
  useSaveServiceRevisionMutation: () => [
    (args: unknown) => ({ unwrap: () => mockSaveRevision(args) }),
    { isLoading: false },
  ],
  usePublishServiceRevisionMutation: () => [
    (args: unknown) => ({ unwrap: () => mockPublishRevision(args) }),
    { isLoading: false },
  ],
  useDiscardServiceRevisionMutation: () => [
    () => ({ unwrap: () => Promise.resolve({ data: { id: "rev-1", status: "DISCARDED" } }) }),
    { isLoading: false },
  ],
  useArchiveAdminServiceMutation: () => [
    (args: unknown) => ({ unwrap: () => mockArchiveService(args) }),
    { isLoading: false },
  ],
  useRestoreAdminServiceMutation: () => [
    (args: unknown) => ({ unwrap: () => mockRestoreService(args) }),
    { isLoading: false },
  ],
  useGetGlobalPickupZonesQuery: () => ({
    data: { data: mockGlobalZones },
    isLoading: false,
    isError: false,
  }),
}));

vi.mock("../tour-editor/tour-media-picker-dialog", () => ({
  TourMediaPickerDialog: () => null,
}));

function makeRevision(overrides: Record<string, unknown> = {}) {
  return {
    data: {
      id: "rev-1",
      serviceId: "svc-1",
      version: 2,
      baseServiceVersion: 3,
      status: "ACTIVE",
      draftData: {
        name: "7 Islands Jet Ski Safari",
        description: "<p>Full day jet ski adventure</p>",
        packages: [
          {
            id: "pkg-existing-1",
            name: "Yamaha VX 1100",
            boatSize: "Yamaha VX 1100",
            durationMinutes: 180,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 5900,
            netPrice: 4800,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
        ],
        pricing: { currency: "THB", basePrice: 5900, discountedPrice: null, taxRate: 7 },
        pickupAssignments: [{ pickupZoneId: "zone-patong", isActive: true, sortOrder: 0 }],
        timeSlots: [],
        availability: [],
        metadata: { itinerary: [], images: [], imageAlts: {} },
      },
      ...overrides,
    },
  };
}

describe("SimpleProductBuilder (8-Step Simplified Creator)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetOrCreateRevision.mockResolvedValue(makeRevision());
    mockSaveRevision.mockResolvedValue(makeRevision({ version: 3 }));
    mockPublishRevision.mockResolvedValue({ data: { id: "svc-1", status: "PUBLISHED" } });
    mockArchiveService.mockResolvedValue({
      data: { id: "svc-1", status: "PUBLISHED", archivedAt: "2026-11-28T10:00:00Z" },
    });
    mockRestoreService.mockResolvedValue({
      data: { id: "svc-1", status: "PUBLISHED", archivedAt: null },
    });
  });

  it("renders all 8 steps in exact order and preserves Package ID", async () => {
    render(<SimpleProductBuilder serviceId="svc-1" />);
    await waitFor(() => expect(mockGetOrCreateRevision).toHaveBeenCalledWith("svc-1"));

    // Step 1: Basic Information (strictly Package Name + Description)
    expect(screen.getByTestId("section-tour-info")).toBeTruthy();
    expect(screen.getByTestId("input-tour-name")).toBeTruthy();
    expect(screen.getByTestId("input-tour-description")).toBeTruthy();

    fireEvent.click(screen.getByTestId("tab-itinerary"));
    expect(screen.getByTestId("section-itinerary")).toBeTruthy();

    fireEvent.click(screen.getByTestId("tab-models"));
    expect(screen.getByTestId("section-jetski-models")).toBeTruthy();
    expect(screen.getByTestId("option-id-badge-0").textContent).toContain("pkg-existing-1");

    fireEvent.click(screen.getByTestId("tab-pricing"));
    expect(screen.getByTestId("section-pricing")).toBeTruthy();

    fireEvent.click(screen.getByTestId("tab-pickup"));
    expect(screen.getByTestId("section-pickup-transfers")).toBeTruthy();

    fireEvent.click(screen.getByTestId("tab-photos"));
    expect(screen.getByTestId("section-photos-media")).toBeTruthy();

    fireEvent.click(screen.getByTestId("tab-availability"));
    expect(screen.getByTestId("section-availability")).toBeTruthy();

    fireEvent.click(screen.getByTestId("tab-preview"));
    expect(screen.getByTestId("section-preview-publish")).toBeTruthy();
  });

  it("handles HTTP 409 conflict and reloads latest version", async () => {
    mockSaveRevision.mockRejectedValueOnce({ status: 409 });

    render(<SimpleProductBuilder serviceId="svc-1" />);
    await waitFor(() => expect(mockGetOrCreateRevision).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByTestId("manual-save-button"));
    await waitFor(() => expect(screen.getByTestId("conflict-warning-banner")).toBeTruthy());

    fireEvent.click(screen.getByTestId("reload-latest-button"));
    await waitFor(() => expect(mockGetOrCreateRevision).toHaveBeenCalledTimes(2));
  });

  it("publishes only after explicit confirmation on Step 8", async () => {
    render(<SimpleProductBuilder serviceId="svc-1" />);
    await waitFor(() => expect(mockGetOrCreateRevision).toHaveBeenCalled());

    fireEvent.click(screen.getByTestId("tab-preview"));
    fireEvent.click(screen.getByTestId("open-confirm-publish-button"));
    expect(screen.getByTestId("confirm-publish-modal")).toBeTruthy();

    fireEvent.click(screen.getByTestId("confirm-publish-button"));
    await waitFor(() => {
      expect(mockPublishRevision).toHaveBeenCalledWith(
        expect.objectContaining({ serviceId: "svc-1", revisionId: "rev-1" })
      );
    });
  });
});
