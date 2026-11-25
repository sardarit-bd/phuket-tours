import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AquaThrillSessionZoneSection } from "./aquathrill-session-zone-section";
import { AQUATHRILL_PREDEFINED_ZONES } from "./aquathrill-predefined-zones";
import type { AquaThrillPickupZoneItem } from "./aquathrill-live-preview";

describe("AquaThrillSessionZoneSection - Predefined Pickup Zones", () => {
  const mockOnSessionsChange = vi.fn();
  const mockOnZonesChange = vi.fn();

  const mockSessions = [
    { id: "s1", name: "Morning Session", departureTime: "09:00", isActive: true, sortOrder: 0 },
    { id: "s2", name: "Afternoon Session", departureTime: "13:30", isActive: true, sortOrder: 1 },
  ];

  const initialZones: AquaThrillPickupZoneItem[] = [
    {
      id: "z1",
      zoneName: "Patong Beach, Nanai",
      morningPickupTime: "07:45",
      afternoonPickupTime: "12:30",
      morningPierArrival: "08:30 AM",
      afternoonPierArrival: "12:30 PM",
      surchargeAmount: 0,
      surchargeUnit: "PER_BOOKING",
      hasPrivateTransfer: true,
      privateTransferCharge: 1600,
      currency: "THB",
      isActive: true,
      sortOrder: 0,
    },
  ];

  it("contains all 11 client predefined zones in AQUATHRILL_PREDEFINED_ZONES", () => {
    expect(AQUATHRILL_PREDEFINED_ZONES).toHaveLength(11);

    const names = AQUATHRILL_PREDEFINED_ZONES.map((z) => z.zoneName);
    expect(names).toContain("Maikhao, Nai Yang, Nai Thon");
    expect(names).toContain("Ao Por, Layan, Airport");
    expect(names).toContain("Laguna, Bangtao, Surin Beach");
    expect(names).toContain("Kamala, Naka Lay");
    expect(names).toContain("Cape Panwa, Ao Yon");
    expect(names).toContain("Rawai, Nai Harn, Sai Yuan");
    expect(names).toContain("Boat Lagoon, Leam Hin, Koh Kaew");
    expect(names).toContain("Kalim Beach, Tritrang");
    expect(names).toContain("Patong Beach, Nanai");
    expect(names).toContain("Kata Beach, Karon Beach");
    expect(names).toContain("Phuket Town, Sirey");
  });

  it("opens modal with searchable dropdown and auto-populates zone details upon selection", () => {
    render(
      <AquaThrillSessionZoneSection
        sessions={mockSessions}
        onSessionsChange={mockOnSessionsChange}
        zones={initialZones}
        onZonesChange={mockOnZonesChange}
        currency="THB"
      />
    );

    // Click "Add Zone"
    const addZoneBtn = screen.getByRole("button", { name: /Add Zone/i });
    fireEvent.click(addZoneBtn);

    // Modal opens titled "Select Pickup Area / Zone"
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Select Pickup Area / Zone *")).toBeInTheDocument();

    const dropdown = screen.getByTestId("select-pickup-zone-dropdown");
    expect(dropdown).toBeInTheDocument();

    // Click trigger to open CustomSelect options
    const trigger = dropdown.querySelector("button");
    if (trigger) {
      fireEvent.click(trigger);
    }

    // Already-added zone (Patong Beach, Nanai) should be disabled in dropdown
    const patongOption = screen.getByRole("option", { name: /Patong Beach, Nanai.*Added/i });
    expect(patongOption).toHaveAttribute("aria-disabled", "true");

    // Select "Maikhao, Nai Yang, Nai Thon" (THB 2,000 / Van)
    const maikhaoOption = screen.getByRole("option", { name: /Maikhao, Nai Yang, Nai Thon/i });
    fireEvent.click(maikhaoOption);

    // Details should be auto-populated: 07:00, 12:00, and 2000 THB for standard van surcharge and 2000 THB private van fee
    expect(screen.getByDisplayValue("07:00")).toBeInTheDocument();
    expect(screen.getByDisplayValue("12:00")).toBeInTheDocument();
    expect(screen.getAllByDisplayValue("2000")).toHaveLength(2);

    // Save zone
    const submitBtn = screen.getByTestId("save-pickup-zone-modal-btn");
    fireEvent.click(submitBtn);

    expect(mockOnZonesChange).toHaveBeenCalled();
    const newZones = mockOnZonesChange.mock.calls[0][0];
    const added = newZones[newZones.length - 1];
    expect(added.zoneName).toBe("Maikhao, Nai Yang, Nai Thon");
    expect(added.morningPickupTime).toBe("07:00");
    expect(added.afternoonPickupTime).toBe("12:00");
    expect(added.surchargeAmount).toBe(2000);
    expect(added.surchargeUnit).toBe("PER_VEHICLE");
    expect(added.privateTransferCharge).toBe(2000);
  });

  it("loads all 11 official client schedule presets when clicking Load Official Client Schedule", () => {
    mockOnZonesChange.mockClear();

    render(
      <AquaThrillSessionZoneSection
        sessions={mockSessions}
        onSessionsChange={mockOnSessionsChange}
        zones={[]}
        onZonesChange={mockOnZonesChange}
        currency="THB"
      />
    );

    const loadBtn = screen.getByRole("button", { name: /Load Official Client Schedule/i });
    fireEvent.click(loadBtn);

    expect(mockOnZonesChange).toHaveBeenCalled();
    const loadedZones = mockOnZonesChange.mock.calls[0][0];
    expect(loadedZones).toHaveLength(11);
    expect(loadedZones[0].zoneName).toBe("Maikhao, Nai Yang, Nai Thon");
    expect(loadedZones[10].zoneName).toBe("Phuket Town, Sirey");
  });
});
