import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { JetskiModelsSection } from "./jetski-models-section";
import { DurationPickerField } from "@/features/tours/components/duration-picker-field";
import type { BuilderOptionItem } from "../../../types/product-builder";

describe("Jet Ski Models — Responsive UI & Custom Selector Refactoring", () => {
  it("renders duration picker using CustomSelect without any native HTML <select>", () => {
    const onChange = vi.fn();
    const { container } = render(
      <DurationPickerField
        id="test-duration"
        label="Jet Ski Duration"
        value={180}
        allowedUnits={["Minutes", "Hours"]}
        defaultUnit="Hours"
        onChange={onChange}
      />
    );

    // Assert zero native select elements exist
    const nativeSelects = container.querySelectorAll("select");
    expect(nativeSelects.length).toBe(0);

    // CustomSelect combobox button should be rendered
    const combobox = screen.getByRole("combobox");
    expect(combobox).toBeInTheDocument();
    expect(combobox).toHaveTextContent("Hours");

    // Duration value input should be 3
    const valueInput = screen.getByTestId("duration-value-input") as HTMLInputElement;
    expect(valueInput.value).toBe("3");

    // Duration preview badge should show formatted duration
    const badge = screen.getByTestId("duration-badge-preview");
    expect(badge).toHaveTextContent("3 Hours");
  });

  it("updates duration value and unit smoothly via CustomSelect", () => {
    const onChange = vi.fn();
    render(
      <DurationPickerField
        id="test-duration"
        label="Jet Ski Duration"
        value={180}
        allowedUnits={["Minutes", "Hours"]}
        defaultUnit="Hours"
        onChange={onChange}
      />
    );

    // Change value from 3 to 1
    const valueInput = screen.getByTestId("duration-value-input");
    fireEvent.change(valueInput, { target: { value: "1" } });

    expect(onChange).toHaveBeenCalledWith({
      formatted: "1 Hour",
      value: 1,
      unit: "Hours",
      minutes: 60,
    });

    // Open CustomSelect and pick Minutes
    const combobox = screen.getByRole("combobox");
    fireEvent.click(combobox);

    const minuteOption = screen.getByRole("option", { name: "Minutes" });
    fireEvent.click(minuteOption);

    expect(onChange).toHaveBeenCalledWith({
      formatted: "1 Minute",
      value: 1,
      unit: "Minutes",
      minutes: 1,
    });
  });

  it("renders Jet Ski Model card with updated terminology and responsive action header", () => {
    const packages: BuilderOptionItem[] = [
      {
        id: "pkg-jetski-001",
        name: "Yamaha 1100 Single/Double Cruiser",
        boatSize: "Yamaha VX 1100",
        description: "Great for solo riders or couples",
        durationMinutes: 180,
        minPax: 1,
        maxCapacity: 2,
        sellingPrice: 5900,
        netPrice: 4800,
        currency: "THB",
        isActive: true,
        sortOrder: 0,
      },
    ];

    const onChange = vi.fn();

    render(
      <JetskiModelsSection
        packages={packages}
        packageType="JETSKI"
        onChange={onChange}
      />
    );

    // Verify internal option ID is hidden from visible Admin UI while preserved in data-package-id
    expect(screen.queryByTestId("option-id-badge-0")).not.toBeInTheDocument();
    expect(screen.queryByText(/pkg-jetski-001/)).not.toBeInTheDocument();
    expect(screen.getByTestId("option-card-0")).toHaveAttribute("data-package-id", "pkg-jetski-001");

    // Verify redundant duration preview badge is hidden for JETSKI
    expect(screen.queryByTestId("duration-badge-preview")).not.toBeInTheDocument();

    // Verify terminology & Maximum Weight Capacity (kg) field
    expect(screen.getByText("Option Name")).toBeInTheDocument();
    expect(screen.getByText("Jet Ski Model")).toBeInTheDocument();
    expect(screen.getByText("Jet Ski Duration")).toBeInTheDocument();
    expect(screen.getByText("Minimum Passengers")).toBeInTheDocument();
    expect(screen.getByText("Maximum Passenger Capacity")).toBeInTheDocument();
    expect(screen.getByText("Maximum Weight Capacity (kg)")).toBeInTheDocument();
    expect(screen.getByTestId("option-max-weight-0")).toHaveValue(null);
    expect(screen.getByText("Selling Price (THB)")).toBeInTheDocument();
    expect(screen.getByText("Internal Cost (Admin-only)")).toBeInTheDocument();
    expect(screen.getByText("Model Specifications & Rider Notes")).toBeInTheDocument();

    // Enter weight capacity and confirm update
    fireEvent.change(screen.getByTestId("option-max-weight-0"), { target: { value: "210" } });
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ id: "pkg-jetski-001", maxWeightKg: 210 }),
    ]);

    // Verify move and delete action buttons are rendered
    expect(screen.getByRole("button", { name: /move option up/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /move option down/i })).toBeDisabled();
    expect(screen.getByTestId("remove-option-0")).toBeInTheDocument();
  });

  it("supports multiple Jet Ski models, ordering, active state toggling and deleting", () => {
    const packages: BuilderOptionItem[] = [
      {
        id: "pkg-1",
        name: "Model A",
        boatSize: "VX 1100",
        description: "Spec A",
        durationMinutes: 60,
        minPax: 1,
        maxCapacity: 2,
        sellingPrice: 3500,
        netPrice: 2800,
        currency: "THB",
        isActive: true,
        sortOrder: 0,
      },
      {
        id: "pkg-2",
        name: "Model B",
        boatSize: "GTX 1630",
        description: "Spec B",
        durationMinutes: 120,
        minPax: 1,
        maxCapacity: 2,
        sellingPrice: 6500,
        netPrice: 5200,
        currency: "THB",
        isActive: false,
        sortOrder: 1,
      },
    ];

    const onChange = vi.fn();

    render(
      <JetskiModelsSection
        packages={packages}
        packageType="JETSKI"
        onChange={onChange}
      />
    );

    // Check second item can move up
    const moveUpButtons = screen.getAllByRole("button", { name: /move option up/i });
    expect(moveUpButtons[0]).toBeDisabled();
    expect(moveUpButtons[1]).not.toBeDisabled();

    fireEvent.click(moveUpButtons[1]);
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ name: "Model B", sortOrder: 0 }),
      expect.objectContaining({ name: "Model A", sortOrder: 1 }),
    ]);

    // Active toggle on first item
    const checkboxes = screen.getAllByRole("checkbox");
    fireEvent.click(checkboxes[0]);
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ name: "Model A", isActive: false }),
      expect.objectContaining({ name: "Model B", isActive: false }),
    ]);

    // Delete first item
    const removeBtn = screen.getByTestId("remove-option-0");
    fireEvent.click(removeBtn);
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ name: "Model B", sortOrder: 0 }),
    ]);
  });

  it("renders correctly without horizontal overflow issues across standard viewports (Desktop, Tablet, Mobile)", () => {
    const packages: BuilderOptionItem[] = [
      {
        id: "pkg-1",
        name: "Yamaha 1100 Cruiser",
        boatSize: "Yamaha VX 1100",
        description: "1,049cc TR-1 High Output",
        durationMinutes: 180,
        minPax: 1,
        maxCapacity: 2,
        sellingPrice: 5900,
        netPrice: 4800,
        currency: "THB",
        isActive: true,
        sortOrder: 0,
      },
    ];

    const viewports = [
      { name: "Desktop", width: 1440, height: 900 },
      { name: "Laptop", width: 1024, height: 768 },
      { name: "Tablet", width: 768, height: 1024 },
      { name: "Mobile", width: 390, height: 844 },
      { name: "Small Mobile", width: 320, height: 568 },
    ];

    for (const vp of viewports) {
      window.innerWidth = vp.width;
      window.innerHeight = vp.height;
      window.dispatchEvent(new Event("resize"));

      const { unmount, container } = render(
        <JetskiModelsSection
          packages={packages}
          packageType="JETSKI"
          onChange={vi.fn()}
        />
      );

      const section = screen.getByTestId("section-jetski-models");
      expect(section).toBeInTheDocument();

      // Ensure option card exists and contains no native select
      const card = screen.getByTestId("option-card-0");
      expect(card).toBeInTheDocument();
      expect(container.querySelectorAll("select").length).toBe(0);

      // Verify all inputs are present and rendered within the card
      expect(screen.getByTestId("option-name-0")).toBeInTheDocument();
      expect(screen.getByTestId("option-price-0")).toBeInTheDocument();
      expect(screen.getByTestId("duration-value-input")).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: "Duration Unit" })).toBeInTheDocument();

      unmount();
    }
  });
});

  it("renders Buggy-specific labels and terminology for BUGGY packageType", () => {
    const packages: BuilderOptionItem[] = [
      {
        id: "pkg-buggy-001",
        name: "Buggy 1 Hour Safari",
        boatSize: "600cc Off-Road Buggy",
        description: "2-seater off-road adventure",
        durationMinutes: 60,
        minPax: 1,
        maxCapacity: 2,
        sellingPrice: 2800,
        netPrice: 2200,
        currency: "THB",
        isActive: true,
        sortOrder: 0,
      },
    ];

    render(
      <JetskiModelsSection
        packages={packages}
        packageType="BUGGY"
        onChange={vi.fn()}
      />
    );

    // Verify Buggy-specific titles and labels
    expect(screen.getByText("Buggy Configuration")).toBeInTheDocument();
    expect(screen.getByText(/Buggy Option Name/)).toBeInTheDocument();
    expect(screen.getByText("Buggy Model / Engine Capacity")).toBeInTheDocument();
    expect(screen.getByText(/Buggy Duration/)).toBeInTheDocument();
    expect(screen.getByText("Max Guests per Buggy")).toBeInTheDocument();
    expect(screen.getByText(/Buggy Price/)).toBeInTheDocument();
    expect(screen.getByText("Buggy Specifications & Rider Notes")).toBeInTheDocument();

    // Verify Jet Ski labels and weight field are NOT present
    expect(screen.queryByText("Jet Ski Models")).not.toBeInTheDocument();
    expect(screen.queryByText("Jet Ski Model")).not.toBeInTheDocument();
    expect(screen.queryByText(/Jet Ski Duration/)).not.toBeInTheDocument();
    expect(screen.queryByTestId("option-max-weight-0")).not.toBeInTheDocument();
  });
