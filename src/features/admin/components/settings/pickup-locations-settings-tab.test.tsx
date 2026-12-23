import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PickupLocationsSettingsTab } from "./pickup-locations-settings-tab";

const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockReorder = vi.fn();
const mockRestore = vi.fn();

vi.mock("../../api/admin-api", () => ({
  useGetGlobalPickupZonesQuery: () => ({
    data: {
      data: [
        {
          id: "z-patong",
          zoneName: "Patong",
          morningPickupTime: "08:00 AM",
          afternoonPickupTime: "12:00 PM",
          surchargeAmount: 0,
          privateTransferCharge: null,
          isActive: true,
        },
        {
          id: "z-kata",
          zoneName: "Kata - Karon",
          morningPickupTime: "07:30 AM",
          afternoonPickupTime: "11:30 AM",
          surchargeAmount: 0,
          privateTransferCharge: null,
          isActive: true,
        },
      ],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCreateGlobalPickupZoneMutation: () => [
    (arg: unknown) => ({ unwrap: () => mockCreate(arg) }),
    { isLoading: false },
  ],
  useUpdateGlobalPickupZoneMutation: () => [
    (arg: unknown) => ({ unwrap: () => mockUpdate(arg) }),
    { isLoading: false },
  ],
  useReorderGlobalPickupZonesMutation: () => [
    (arg: unknown) => ({ unwrap: () => mockReorder(arg) }),
    { isLoading: false },
  ],
  useRestoreDefaultGlobalPickupZonesMutation: () => [
    () => ({ unwrap: () => mockRestore() }),
    { isLoading: false },
  ],
}));

describe("PickupLocationsSettingsTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreate.mockResolvedValue({ success: true });
    mockUpdate.mockResolvedValue({ success: true });
    mockReorder.mockResolvedValue({ success: true });
    mockRestore.mockResolvedValue({
      success: true,
      summary: { created: 14, skipped: 0, finalGlobalCount: 14 },
    });
  });

  it("renders global pickup locations and triggers Restore Defaults", async () => {
    const onSuccess = vi.fn();
    render(<PickupLocationsSettingsTab onSuccess={onSuccess} />);

    expect(screen.getByText("Patong")).toBeInTheDocument();
    expect(screen.getByText("Kata - Karon")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("restore-default-global-pickup-button"));
    expect(mockRestore).toHaveBeenCalledTimes(1);
  });

  it("allows adding a new global pickup location", async () => {
    render(<PickupLocationsSettingsTab />);

    fireEvent.click(screen.getByTestId("add-global-pickup-button"));
    fireEvent.change(screen.getByTestId("new-global-pickup-name"), {
      target: { value: "Kamala" },
    });
    fireEvent.click(screen.getByTestId("save-new-global-pickup-button"));

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        zoneName: "Kamala",
        isActive: true,
      })
    );
  });

  it("reorders global pickup locations via keyboard ArrowUp on drag handle", async () => {
    render(<PickupLocationsSettingsTab />);

    const kataHandle = screen.getByTestId("global-pickup-drag-z-kata");
    fireEvent.keyDown(kataHandle, { key: "ArrowUp" });

    expect(mockReorder).toHaveBeenCalledWith({
      orderedIds: ["z-kata", "z-patong"],
    });
  });
});
