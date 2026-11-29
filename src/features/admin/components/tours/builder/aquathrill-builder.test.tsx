import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  AquaThrillBoatsSection,
  DEFAULT_AQUATHRILL_CONFIG,
} from "./aquathrill-boats-section";
import {
  getPublishValidation,
  PreviewPublishSection,
} from "./preview-publish-section";
import type { BuilderDraftData } from "../../../types/product-builder";

const makeAquaThrillDraft = (
  overrides: Partial<BuilderDraftData> = {}
): BuilderDraftData => ({
  name: "Self-Drive Mini Speedboat Tour Phuket",
  description: "Experience Phuket islands on your own mini speedboat.",
  itineraryContent: "",
  itinerary: [],
  importantInfo: [],
  packages: [],
  pricing: {
    currency: "THB",
    basePrice: 0,
    discountedPrice: null,
    taxRate: 7,
  },
  aquaThrillConfig: structuredClone(DEFAULT_AQUATHRILL_CONFIG),
  pickupAssignments: [],
  featuredImage: null,
  images: [],
  imageAlts: {},
  timeSlots: [],
  scheduleDetails: {
    isDaily: true,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    operatingHours: "",
  },
  availability: [],
  metadata: { editorType: "AQUATHRILL" },
  ...overrides,
});

describe("AquaThrill Builder — Default Data, Validation & CustomSelect", () => {
  it("passes publish validation with unchanged default durations, boats, pricing, and transfer rules", () => {
    const draft = makeAquaThrillDraft();
    const { requiredErrors, allItems } = getPublishValidation(draft, "AQUATHRILL");

    expect(requiredErrors).toHaveLength(0);

    const modelsItem = allItems.find((i) => i.step === "models");
    expect(modelsItem?.label).toBe("Boat & Duration Options");
    expect(modelsItem?.status).toContain("5 active boat options across 3 durations");

    const pickupItem = allItems.find((i) => i.step === "pickup");
    expect(pickupItem?.status).toContain("3 transfer rules configured");
  });

  it("fails publish validation if all boats for active durations have 0 selling price", () => {
    const draft = makeAquaThrillDraft();
    draft.aquaThrillConfig!.boats = draft.aquaThrillConfig!.boats.map((b) => ({
      ...b,
      sellingPrice: 0,
    }));

    const { requiredErrors } = getPublishValidation(draft, "AQUATHRILL");
    expect(requiredErrors.some((e) => e.step === "models")).toBe(true);
    expect(requiredErrors.some((e) => e.step === "pricing")).toBe(true);
  });

  it("uses CustomSelect (zero native <select> elements) and updates Transfer Mode via controlled state", () => {
    const onChange = vi.fn();
    const { container } = render(
      <AquaThrillBoatsSection
        config={structuredClone(DEFAULT_AQUATHRILL_CONFIG)}
        onChange={onChange}
      />
    );

    // Zero native <select> elements in AquaThrillBoatsSection
    expect(container.querySelectorAll("select").length).toBe(0);

    // Open CustomSelect for 1h Transfer Mode and switch to Hotel transfers available
    const wrapper = screen.getByTestId("aquathrill-transfer-mode-1h");
    const trigger = wrapper.querySelector('[role="combobox"]') ?? wrapper;
    fireEvent.click(trigger);
    const option = screen.getByRole("option", { name: "Hotel transfers available" });
    fireEvent.click(option);

    expect(onChange).toHaveBeenCalledTimes(1);
    const updated = onChange.mock.calls[0][0];
    expect(updated.durations[0].transferMode).toBe("HOTEL_TRANSFER");
  });

  it("allows adding a duration and removing a duration without corrupting remaining boat associations", () => {
    const onChange = vi.fn();
    render(
      <AquaThrillBoatsSection
        config={structuredClone(DEFAULT_AQUATHRILL_CONFIG)}
        onChange={onChange}
      />
    );

    // Add a duration
    fireEvent.click(screen.getByText("Add Duration"));
    expect(onChange).toHaveBeenCalledTimes(1);
    const afterAdd = onChange.mock.calls[0][0];
    expect(afterAdd.durations).toHaveLength(4);

    // Remove the 1h duration (first Remove duration button)
    const removeButtons = screen.getAllByTitle("Remove duration");
    fireEvent.click(removeButtons[0]);
    const afterRemove = onChange.mock.calls[1][0];
    expect(afterRemove.durations.some((d: { id: string }) => d.id === "1h")).toBe(false);
    expect(afterRemove.boats.some((b: { durationId: string }) => b.durationId === "1h")).toBe(
      false
    );
    expect(afterRemove.boats.length).toBe(4);
  });

  it("renders PreviewPublishSection with 5 Boat Options, 3,500 THB starting price, 28 Pickup Areas, and enabled Publish Package button", () => {
    const draft = makeAquaThrillDraft();
    render(
      <PreviewPublishSection
        draft={draft}
        packageType="AQUATHRILL"
        isPublishing={false}
        hasConflict={false}
        onOpenConfirmPublish={vi.fn()}
      />
    );

    expect(screen.getByText(/5 Boat Options/i)).toBeInTheDocument();
    expect(screen.getAllByText(/3,500 THB/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/28 Pickup Areas/i)).toBeInTheDocument();
    expect(screen.getByTestId("open-confirm-publish-button")).not.toBeDisabled();
  });
});
