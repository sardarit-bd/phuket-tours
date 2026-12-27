import * as React from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ParticipantAvatar } from "./message-primitives";

describe("ParticipantAvatar", () => {
  it("renders profile image when avatarUrl is provided and falls back to initials on error", () => {
    render(
      <ParticipantAvatar
        name="Ethan Ramirez"
        avatarUrl="https://cdn.example.com/ethan.jpg"
      />,
    );

    const img = screen.getByRole("img", { name: "Ethan Ramirez" });
    expect(img.tagName).toBe("IMG");
    expect(img).toHaveAttribute("src", "https://cdn.example.com/ethan.jpg");

    // Simulate broken image -> graceful fallback to initials
    fireEvent.error(img);
    expect(screen.getByText("ER")).toBeInTheDocument();
  });

  it("renders initials fallback when avatarUrl is null or empty (e.g. Guest)", () => {
    render(<ParticipantAvatar name="Grace Guest" avatarUrl={null} />);
    expect(screen.getByText("GG")).toBeInTheDocument();
  });
});
