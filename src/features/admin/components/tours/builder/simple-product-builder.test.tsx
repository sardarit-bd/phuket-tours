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
  useGetAdminTourCategoriesQuery: () => ({
    data: {
      success: true,
      data: [
        { id: "cat-1", slug: "island-tours", name: "Island Tours", createdAt: "", updatedAt: "" },
      ],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCreateAdminTourCategoryMutation: () => [
    (args: { name: string }) => ({
      unwrap: () =>
        Promise.resolve({
          success: true,
          created: true,
          data: {
            id: "cat-new",
            slug: args.name.toLowerCase().replace(/\s+/g, "-"),
            name: args.name,
            createdAt: "",
            updatedAt: "",
          },
        }),
    }),
    { isLoading: false },
  ],
  useDeleteAdminTourCategoryMutation: () => [
    () => ({
      unwrap: () =>
        Promise.resolve({
          success: true,
          data: {
            deleted: { id: "cat-1", slug: "island-tours", name: "Island Tours" },
            affectedToursCount: 0,
          },
        }),
    }),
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
    expect(screen.queryByTestId("option-id-badge-0")).toBeNull();
    expect(screen.getByTestId("option-card-0")).toHaveAttribute("data-package-id", "pkg-existing-1");

    // Configure model-specific weight capacity and verify it saves in draftData
    fireEvent.change(screen.getByTestId("option-max-weight-0"), { target: { value: "200" } });
    fireEvent.click(screen.getByTestId("manual-save-button"));
    await waitFor(() =>
      expect(mockSaveRevision).toHaveBeenCalledWith(
        expect.objectContaining({
          draftData: expect.objectContaining({
            packages: expect.arrayContaining([
              expect.objectContaining({ id: "pkg-existing-1", maxWeightKg: 200 }),
            ]),
            metadata: expect.objectContaining({
              jetskiModelWeights: { "pkg-existing-1": 200 },
            }),
          }),
        })
      )
    );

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

  it("Test 1 & 2: preserves Package Name, Description rich text, and Itinerary rich text across step switches", async () => {
    render(<SimpleProductBuilder />);

    // Enter Package Name and Description on Step 1
    const nameInput = screen.getByTestId("input-tour-name") as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "8 Islands Safari" } });
    const descEditor = screen.getByTestId("input-tour-description");
    descEditor.innerHTML = "<p><strong>Thrilling</strong> island tour</p>";
    fireEvent.input(descEditor);

    // Navigate to Step 2 (Itinerary) and enter itinerary rich text
    fireEvent.click(screen.getByTestId("tab-itinerary"));
    const itinEditor = screen.getByTestId("input-itinerary-content");
    itinEditor.innerHTML = "<ul><li>Koh Pae</li><li>Koh Yao</li></ul>";
    fireEvent.input(itinEditor);

    // Navigate to Step 3 (Jet Ski Models) then back to Step 1 and Step 2
    fireEvent.click(screen.getByTestId("tab-models"));
    fireEvent.click(screen.getByTestId("tab-basic"));

    expect((screen.getByTestId("input-tour-name") as HTMLInputElement).value).toBe("8 Islands Safari");
    expect(screen.getByTestId("input-tour-description").innerHTML).toBe(
      "<p><strong>Thrilling</strong> island tour</p>"
    );

    fireEvent.click(screen.getByTestId("tab-itinerary"));
    expect(screen.getByTestId("input-itinerary-content").innerHTML).toBe(
      "<ul><li>Koh Pae</li><li>Koh Yao</li></ul>"
    );
  });

  it("Test 3 & 4 & 6: preserves multiple Jet Ski models and Pickup selections across all 8 steps", async () => {
    render(<SimpleProductBuilder serviceId="svc-1" />);
    await waitFor(() => expect(mockGetOrCreateRevision).toHaveBeenCalled());

    // Step 3: Add a second Jet Ski model
    fireEvent.click(screen.getByTestId("tab-models"));
    fireEvent.click(screen.getByTestId("add-option-button"));
    fireEvent.change(screen.getByTestId("option-name-1"), { target: { value: "Sea-Doo GTX 1630" } });
    fireEvent.change(screen.getByTestId("option-price-1"), { target: { value: "6900" } });

    // Step 4 -> Step 5 (Pickup) -> Step 6 -> Step 7 -> Step 8 -> back to Step 3 & Step 5
    fireEvent.click(screen.getByTestId("tab-pricing"));
    fireEvent.click(screen.getByTestId("tab-pickup"));
    fireEvent.click(screen.getByTestId("customize-pickup-button"));
    fireEvent.change(screen.getByTestId("override-am-zone-patong"), { target: { value: "08:15 AM" } });

    fireEvent.click(screen.getByTestId("tab-photos"));
    fireEvent.click(screen.getByTestId("tab-availability"));
    fireEvent.click(screen.getByTestId("tab-preview"));

    // Return to Step 3: both models remain
    fireEvent.click(screen.getByTestId("tab-models"));
    expect((screen.getByTestId("option-name-0") as HTMLInputElement).value).toBe("Yamaha VX 1100");
    expect((screen.getByTestId("option-name-1") as HTMLInputElement).value).toBe("Sea-Doo GTX 1630");

    // Return to Step 5: override remains
    fireEvent.click(screen.getByTestId("tab-pickup"));
    fireEvent.click(screen.getByTestId("customize-pickup-button"));
    expect((screen.getByTestId("override-am-zone-patong") as HTMLInputElement).value).toBe("08:15 AM");
  });

  it("Test 5 & 7: restores persisted gallery photos and alt text after reload", async () => {
    mockGetOrCreateRevision.mockResolvedValueOnce(
      makeRevision({
        draftData: {
          name: "Saved Gallery Tour",
          description: "<p>Saved desc</p>",
          packages: [],
          pricing: { currency: "THB", basePrice: 5000, discountedPrice: null, taxRate: 0 },
          pickupAssignments: [],
          timeSlots: [],
          availability: [],
          metadata: {
            featuredImage: "https://res.cloudinary.com/demo/image/upload/p1.jpg",
            images: ["https://res.cloudinary.com/demo/image/upload/p1.jpg"],
            imageAlts: { "https://res.cloudinary.com/demo/image/upload/p1.jpg": "Cover alt" },
          },
        },
      })
    );

    render(<SimpleProductBuilder serviceId="svc-1" />);
    await waitFor(() => expect(mockGetOrCreateRevision).toHaveBeenCalled());

    fireEvent.click(screen.getByTestId("tab-photos"));
    expect(screen.getByTestId("gallery-thumb-0")).toBeTruthy();
    fireEvent.click(screen.getByTestId("tab-basic"));
    fireEvent.click(screen.getByTestId("tab-photos"));
    expect(screen.getByTestId("gallery-thumb-0")).toBeTruthy();
  });

  it("Test 8: slow autosave response never overwrites newer in-memory edits", async () => {
    let resolveSlowSave!: (val: unknown) => void;
    mockSaveRevision.mockImplementationOnce(
      () => new Promise((resolve) => { resolveSlowSave = resolve; })
    );

    render(<SimpleProductBuilder serviceId="svc-1" />);
    await waitFor(() => expect(mockGetOrCreateRevision).toHaveBeenCalled());

    // Trigger a manual save (in-flight)
    fireEvent.click(screen.getByTestId("manual-save-button"));

    // While save is in-flight, user makes a newer edit
    const nameInput = screen.getByTestId("input-tour-name") as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "Newer In-Memory Title" } });

    // Resolve the older slow save
    resolveSlowSave(makeRevision({ version: 3 }));

    await waitFor(() => {
      expect((screen.getByTestId("input-tour-name") as HTMLInputElement).value).toBe(
        "Newer In-Memory Title"
      );
    });
  });

  it("Test 9: keeps Edit Package header visually stable without dynamic save text and shows floating error toast on failure", async () => {
    render(<SimpleProductBuilder serviceId="svc-1" />);
    await waitFor(() => expect(mockGetOrCreateRevision).toHaveBeenCalled());

    const indicator = screen.getByTestId("save-status-indicator");
    // Initial load: no timestamp, no "Saved", "Saving...", or "Unsaved changes" text
    expect(indicator.textContent?.trim()).toBe("");
    expect(screen.queryByText(/Saving\.\.\./i)).toBeNull();
    expect(screen.queryByText(/Unsaved changes/i)).toBeNull();
    expect(screen.queryByText(/Saved \d/i)).toBeNull();

    // Editing field: still no "Unsaved changes" text in header
    const nameInput = screen.getByTestId("input-tour-name") as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "Updated Package Title" } });
    expect(indicator.textContent?.trim()).toBe("");
    expect(screen.queryByText(/Unsaved changes/i)).toBeNull();

    // Saving in-flight: compact icon only, no "Saving..." text
    let rejectSave!: (err: unknown) => void;
    mockSaveRevision.mockImplementationOnce(
      () => new Promise((_, reject) => { rejectSave = reject; })
    );
    fireEvent.click(screen.getByTestId("manual-save-button"));
    expect(indicator.getAttribute("aria-label")).toBe("Saving draft");
    expect(indicator.textContent?.trim()).toBe("");
    expect(screen.queryByText(/Saving\.\.\./i)).toBeNull();

    // Failed save: non-layout-shifting floating toast appears, header stays text-free
    rejectSave({ data: { message: "Network save failure" } });
    await waitFor(() => {
      const toast = screen.getByTestId("save-error-toast");
      expect(toast.textContent).toContain("Network save failure");
    });
    expect(indicator.getAttribute("aria-label")).toBe("Save failed");
    expect(indicator.textContent?.trim()).toBe("");

    // Dismissing error toast removes it cleanly
    fireEvent.click(screen.getByLabelText("Dismiss error"));
    expect(screen.queryByTestId("save-error-toast")).toBeNull();
  });

  it("Test 10: handles empty custom pickup location draft with inline validation, one-click removal, and valid save", async () => {
    render(<SimpleProductBuilder serviceId="svc-1" />);
    await waitFor(() => expect(mockGetOrCreateRevision).toHaveBeenCalled());

    // Open Pickup step and Customize panel
    fireEvent.click(screen.getByTestId("tab-pickup"));
    fireEvent.click(screen.getByTestId("customize-pickup-button"));

    // Add an empty custom pickup location draft
    fireEvent.click(screen.getByTestId("add-pickup-location-button"));
    expect((screen.getByTestId("custom-zone-name-0") as HTMLInputElement).value).toBe("");
    expect(screen.getByText("Unsaved Draft")).toBeTruthy();

    // Attempting manual save without a name shows inline validation and does NOT hit backend
    mockSaveRevision.mockClear();
    fireEvent.click(screen.getByTestId("manual-save-button"));

    expect(mockSaveRevision).not.toHaveBeenCalled();
    expect(screen.queryByTestId("save-error-toast")).toBeNull();
    expect(screen.getByTestId("pickup-custom-validation-banner").textContent).toContain(
      "Custom Location #1"
    );
    expect(screen.getByTestId("custom-zone-name-error-0").textContent).toContain(
      "Location Name is required"
    );

    // One-click Remove Draft clears the empty draft and validation errors, allowing normal save
    fireEvent.click(screen.getByTestId("delete-custom-zone-0"));
    expect(screen.queryByTestId("custom-zone-name-0")).toBeNull();
    expect(screen.queryByTestId("pickup-custom-validation-banner")).toBeNull();

    fireEvent.click(screen.getByTestId("manual-save-button"));
    await waitFor(() => expect(mockSaveRevision).toHaveBeenCalledTimes(1));
    const firstPayload = mockSaveRevision.mock.calls[0]?.[0]?.draftData;
    expect(firstPayload?.pickupZones ?? []).toEqual([]);

    // Adding a custom location with a valid name persists it cleanly
    fireEvent.click(screen.getByTestId("add-pickup-location-button"));
    fireEvent.change(screen.getByTestId("custom-zone-name-0"), {
      target: { value: "  Mai Khao Beach  " },
    });

    mockSaveRevision.mockClear();
    fireEvent.click(screen.getByTestId("manual-save-button"));
    await waitFor(() => expect(mockSaveRevision).toHaveBeenCalledTimes(1));
    const secondPayload = mockSaveRevision.mock.calls[0]?.[0]?.draftData;
    expect(secondPayload?.pickupZones).toHaveLength(1);
    expect(secondPayload?.pickupZones?.[0]?.zoneName).toBe("Mai Khao Beach");
  });

  it("Test 11: inserts every new custom pickup location draft at the very top of the schedule and preserves order", async () => {
    mockGetOrCreateRevision.mockResolvedValueOnce(
      makeRevision({
        draftData: {
          name: "Ordered Pickup Tour",
          description: "<p>Desc</p>",
          packages: [],
          pricing: { currency: "THB", basePrice: 5000, discountedPrice: null, taxRate: 0 },
          pickupAssignments: [],
          pickupZones: [
            {
              id: "existing-1",
              zoneName: "Existing Alpha",
              morningPickupTime: "08:00 AM",
              afternoonPickupTime: "01:00 PM",
              transferType: "FREE",
              surchargeAmount: 0,
              hasPrivateTransfer: false,
              privateTransferCharge: null,
              surchargeUnit: "PER_BOOKING",
              currency: "THB",
              isActive: true,
              sortOrder: 0,
            },
            {
              id: "existing-2",
              zoneName: "Existing Beta",
              morningPickupTime: "08:15 AM",
              afternoonPickupTime: "01:15 PM",
              transferType: "FREE",
              surchargeAmount: 0,
              hasPrivateTransfer: false,
              privateTransferCharge: null,
              surchargeUnit: "PER_BOOKING",
              currency: "THB",
              isActive: true,
              sortOrder: 1,
            },
          ],
          timeSlots: [],
          availability: [],
          metadata: {},
        },
      })
    );

    render(<SimpleProductBuilder serviceId="svc-1" />);
    await waitFor(() => expect(mockGetOrCreateRevision).toHaveBeenCalled());

    fireEvent.click(screen.getByTestId("tab-pickup"));
    fireEvent.click(screen.getByTestId("customize-pickup-button"));

    // Click + Add Pickup Location -> first new draft appears at index 0 (very top)
    fireEvent.click(screen.getByTestId("add-pickup-location-button"));
    expect((screen.getByTestId("custom-zone-name-0") as HTMLInputElement).value).toBe("");
    expect((screen.getByTestId("custom-zone-name-1") as HTMLInputElement).value).toBe("Existing Alpha");
    expect((screen.getByTestId("custom-zone-name-2") as HTMLInputElement).value).toBe("Existing Beta");

    // Name the first new draft
    fireEvent.change(screen.getByTestId("custom-zone-name-0"), { target: { value: "First New Top" } });

    // Click + Add Pickup Location again -> second (newest) draft appears at index 0 above First New Top
    fireEvent.click(screen.getByTestId("add-pickup-location-button"));
    expect((screen.getByTestId("custom-zone-name-0") as HTMLInputElement).value).toBe("");
    expect((screen.getByTestId("custom-zone-name-1") as HTMLInputElement).value).toBe("First New Top");
    expect((screen.getByTestId("custom-zone-name-2") as HTMLInputElement).value).toBe("Existing Alpha");
    expect((screen.getByTestId("custom-zone-name-3") as HTMLInputElement).value).toBe("Existing Beta");

    // Verify DOM order: custom-pickup-zone-0 appears before standard pickup locations
    const list = screen.getByTestId("standard-pickup-customize-list");
    const firstChild = list.querySelector('[data-testid="custom-pickup-zone-0"]');
    const firstStandard = list.querySelector('[data-testid^="standard-pickup-zone-"]');
    expect(firstChild).toBeTruthy();
    if (firstChild && firstStandard) {
      expect(
        Boolean(firstChild.compareDocumentPosition(firstStandard) & Node.DOCUMENT_POSITION_FOLLOWING)
      ).toBe(true);
    }

    // Remove the newest unsaved draft -> remaining locations stay intact in exact order
    fireEvent.click(screen.getByTestId("delete-custom-zone-0"));
    expect((screen.getByTestId("custom-zone-name-0") as HTMLInputElement).value).toBe("First New Top");
    expect((screen.getByTestId("custom-zone-name-1") as HTMLInputElement).value).toBe("Existing Alpha");
    expect((screen.getByTestId("custom-zone-name-2") as HTMLInputElement).value).toBe("Existing Beta");

    // Save and verify serialized order & sequential sortOrder
    mockSaveRevision.mockClear();
    fireEvent.click(screen.getByTestId("manual-save-button"));
    await waitFor(() => expect(mockSaveRevision).toHaveBeenCalledTimes(1));
    const savedZones = mockSaveRevision.mock.calls[0]?.[0]?.draftData?.pickupZones ?? [];
    expect(savedZones.map((z: { zoneName: string; sortOrder: number }) => [z.zoneName, z.sortOrder])).toEqual([
      ["First New Top", 0],
      ["Existing Alpha", 1],
      ["Existing Beta", 2],
    ]);
  });
});
