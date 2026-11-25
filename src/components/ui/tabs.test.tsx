import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Tabs } from "./tabs";

describe("Tabs component", () => {
  const tabs = [
    { id: "all", label: "All Bookings", badge: 42 },
    { id: "pending", label: "Pending Approval", badge: 5 },
    { id: "completed", label: "Completed" },
  ];

  it("renders tab items and highlights active tab", () => {
    render(<Tabs tabs={tabs} activeTab="all" onTabChange={vi.fn()} variant="pill" />);

    expect(screen.getByRole("tab", { name: /All Bookings/i })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /Pending Approval/i })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("calls onTabChange when a tab is clicked", () => {
    const handleTabChange = vi.fn();
    render(<Tabs tabs={tabs} activeTab="all" onTabChange={handleTabChange} variant="underline" />);

    const pendingTab = screen.getByRole("tab", { name: /Pending Approval/i });
    fireEvent.click(pendingTab);

    expect(handleTabChange).toHaveBeenCalledWith("pending");
  });
});
