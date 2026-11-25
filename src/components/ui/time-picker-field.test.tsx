import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TimePickerField } from "./time-picker-field";

describe("TimePickerField component", () => {
  it("renders formatted time and shows common time presets", () => {
    render(<TimePickerField defaultValue="08:30" />);

    const input = screen.getByDisplayValue("08:30");
    expect(input).toBeInTheDocument();

    fireEvent.focus(input);
    expect(screen.getByText("Common Times")).toBeInTheDocument();
    expect(screen.getByText("07:00")).toBeInTheDocument();
    expect(screen.getByText("12:00")).toBeInTheDocument();
  });

  it("selects preset and updates value", () => {
    const handleChange = vi.fn();
    render(<TimePickerField onChange={handleChange} />);

    const input = screen.getByPlaceholderText("HH:mm");
    fireEvent.focus(input);

    const preset1230 = screen.getByRole("button", { name: "12:30" });
    fireEvent.click(preset1230);

    expect(handleChange).toHaveBeenCalledWith("12:30");
  });
});
