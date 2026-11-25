import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SingleDatePicker } from "./single-date-picker";

describe("SingleDatePicker component", () => {
  it("renders trigger with placeholder and opens calendar popover on click", () => {
    render(<SingleDatePicker placeholder="Pick tour date" />);

    const trigger = screen.getByRole("button", { name: "Pick tour date" });
    expect(trigger).toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByText("Su")).toBeInTheDocument();
    expect(screen.getByText("Mo")).toBeInTheDocument();
  });

  it("selects a date and fires onChange with YYYY-MM-DD", () => {
    const handleChange = vi.fn();
    render(<SingleDatePicker onChange={handleChange} defaultValue="2026-05-15" />);

    const trigger = screen.getByRole("button", { name: /2026-05-15/i });
    fireEvent.click(trigger);

    // Click day 20
    const day20 = screen.getByRole("button", { name: "20" });
    fireEvent.click(day20);

    expect(handleChange).toHaveBeenCalledWith("2026-05-20");
  });
});
