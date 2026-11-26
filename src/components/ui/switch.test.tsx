import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Switch } from "./switch";

describe("Switch component", () => {
  it("renders with label and description", () => {
    render(
      <Switch
        label="Private Transfer Available"
        description="Enable private vehicle upgrades"
      />
    );
    expect(screen.getByText("Private Transfer Available")).toBeInTheDocument();
    expect(screen.getByText("Enable private vehicle upgrades")).toBeInTheDocument();
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false");
  });

  it("toggles state on click and calls onCheckedChange", () => {
    const handleCheckedChange = vi.fn();
    render(
      <Switch
        label="Active Status"
        checked={false}
        onCheckedChange={handleCheckedChange}
      />
    );

    const switchBtn = screen.getByRole("switch");
    fireEvent.click(switchBtn);

    expect(handleCheckedChange).toHaveBeenCalledWith(true);
  });

  it("toggles on Space and Enter keyboard interactions", () => {
    const handleCheckedChange = vi.fn();
    render(
      <Switch
        label="Toggle"
        checked={false}
        onCheckedChange={handleCheckedChange}
      />
    );

    const switchBtn = screen.getByRole("switch");
    fireEvent.keyDown(switchBtn, { key: " " });
    expect(handleCheckedChange).toHaveBeenCalledWith(true);

    fireEvent.keyDown(switchBtn, { key: "Enter" });
    expect(handleCheckedChange).toHaveBeenCalledWith(true);
  });
});
