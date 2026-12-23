import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PickupTransfersSection } from "./pickup-transfers-section";
import type {
  BuilderCustomPickupZone,
  BuilderPickupAssignment,
  GlobalPickupZone,
} from "../../../types/product-builder";

const MOCK_GLOBAL_ZONES: GlobalPickupZone[] = [
  {
    id: "zone-patong",
    zoneName: "Patong",
    morningPickupTime: "08:00 AM",
    afternoonPickupTime: "12:00 PM",
    surchargeAmount: 0,
    privateTransferCharge: null,
    isActive: true,
  },
  {
    id: "zone-kata-karon",
    zoneName: "Kata - Karon",
    morningPickupTime: "07:30 AM",
    afternoonPickupTime: "11:30 AM",
    surchargeAmount: 0,
    privateTransferCharge: null,
    isActive: true,
  },
  {
    id: "zone-kamala",
    zoneName: "Kamala",
    morningPickupTime: "07:30 AM",
    afternoonPickupTime: "11:30 AM",
    surchargeAmount: 0,
    privateTransferCharge: null,
    isActive: true,
  },
];

vi.mock("../../../api/admin-api", () => ({
  useGetGlobalPickupZonesQuery: () => ({
    data: { data: MOCK_GLOBAL_ZONES },
    isLoading: false,
    isError: false,
  }),
}));

function Harness({
  initialAssignments,
  initialCustomZones = [],
}: {
  initialAssignments: BuilderPickupAssignment[];
  initialCustomZones?: BuilderCustomPickupZone[];
}) {
  const [assignments, setAssignments] = React.useState(initialAssignments);
  const [customZones, setCustomZones] = React.useState(initialCustomZones);

  return (
    <PickupTransfersSection
      assignments={assignments}
      customPickupZones={customZones}
      onChange={setAssignments}
      onChangeCustomPickupZones={setCustomZones}
    />
  );
}

describe("PickupTransfersSection drag-and-drop sorting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders pickup locations in saved sortOrder in both summary table and Customize mode", () => {
    render(
      <Harness
        initialAssignments={[
          { pickupZoneId: "zone-kamala", isActive: true, sortOrder: 0 },
          { pickupZoneId: "zone-patong", isActive: true, sortOrder: 1 },
          { pickupZoneId: "zone-kata-karon", isActive: true, sortOrder: 2 },
        ]}
      />
    );

    const summaryRows = screen.getAllByTestId(/^standard-summary-row-/);
    expect(summaryRows.map((el) => el.getAttribute("data-testid"))).toEqual([
      "standard-summary-row-zone-kamala",
      "standard-summary-row-zone-patong",
      "standard-summary-row-zone-kata-karon",
    ]);

    fireEvent.click(screen.getByTestId("customize-pickup-button"));
    const customizeCards = screen.getAllByTestId(/^pickup-zone-row-/);
    expect(customizeCards.map((el) => el.getAttribute("data-testid"))).toEqual([
      "pickup-zone-row-zone-kamala",
      "pickup-zone-row-zone-patong",
      "pickup-zone-row-zone-kata-karon",
    ]);
  });

  it("reorders pickup location cards via drag-and-drop and updates sortOrder", () => {
    const onChange = vi.fn();
    render(
      <PickupTransfersSection
        assignments={[
          { pickupZoneId: "zone-patong", isActive: true, sortOrder: 0 },
          { pickupZoneId: "zone-kata-karon", isActive: true, sortOrder: 1 },
          { pickupZoneId: "zone-kamala", isActive: true, sortOrder: 2 },
        ]}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByTestId("customize-pickup-button"));

    const kamalaCard = screen.getByTestId("pickup-zone-row-zone-kamala");
    const patongCard = screen.getByTestId("pickup-zone-row-zone-patong");

    fireEvent.dragStart(kamalaCard, {
      dataTransfer: { effectAllowed: "move", setData: vi.fn(), getData: () => "2" },
    });
    fireEvent.dragOver(patongCard, {
      dataTransfer: { dropEffect: "move" },
    });
    fireEvent.drop(patongCard, {
      dataTransfer: { getData: () => "2" },
    });
    fireEvent.dragEnd(kamalaCard);

    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ pickupZoneId: "zone-kamala", sortOrder: 0 }),
      expect.objectContaining({ pickupZoneId: "zone-patong", sortOrder: 1 }),
      expect.objectContaining({ pickupZoneId: "zone-kata-karon", sortOrder: 2 }),
    ]);
  });

  it("supports accessible keyboard reordering via ArrowUp/ArrowDown on the drag handle", () => {
    render(
      <Harness
        initialAssignments={[
          { pickupZoneId: "zone-patong", isActive: true, sortOrder: 0 },
          { pickupZoneId: "zone-kata-karon", isActive: true, sortOrder: 1 },
          { pickupZoneId: "zone-kamala", isActive: true, sortOrder: 2 },
        ]}
      />
    );

    fireEvent.click(screen.getByTestId("customize-pickup-button"));

    const kataHandle = screen.getByTestId("pickup-drag-handle-zone-kata-karon");
    fireEvent.keyDown(kataHandle, { key: "ArrowUp" });

    const customizeCards = screen.getAllByTestId(/^pickup-zone-row-/);
    expect(customizeCards.map((el) => el.getAttribute("data-testid"))).toEqual([
      "pickup-zone-row-zone-kata-karon",
      "pickup-zone-row-zone-patong",
      "pickup-zone-row-zone-kamala",
    ]);
  });

  it("supports unified drag-and-drop ordering across custom and standard pickup locations", () => {
    render(
      <Harness
        initialCustomZones={[
          {
            id: "custom-1",
            zoneName: "Boat Lagoon",
            morningPickupTime: "08:15 AM",
            afternoonPickupTime: "12:15 PM",
            transferType: "PAID",
            surchargeAmount: 300,
            hasPrivateTransfer: false,
            privateTransferCharge: null,
            surchargeUnit: "PER_BOOKING",
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
        ]}
        initialAssignments={[
          { pickupZoneId: "zone-patong", isActive: true, sortOrder: 1 },
          { pickupZoneId: "zone-kata-karon", isActive: true, sortOrder: 2 },
        ]}
      />
    );

    fireEvent.click(screen.getByTestId("customize-pickup-button"));

    const customHandle = screen.getByTestId("pickup-drag-handle-custom-0");
    fireEvent.keyDown(customHandle, { key: "ArrowDown" });

    const allCards = Array.from(
      screen.getByTestId("standard-pickup-customize-list").querySelectorAll("[data-pickup-item-key]")
    );
    expect(allCards.map((el) => el.getAttribute("data-pickup-item-key"))).toEqual([
      "std:zone-patong",
      "custom:custom-1",
      "std:zone-kata-karon",
      "std:zone-kamala",
    ]);
  });
});
