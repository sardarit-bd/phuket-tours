import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Textarea } from "./textarea";

describe("Textarea component", () => {
  it("renders with default styling and placeholder", () => {
    render(<Textarea placeholder="Enter full tour description" />);
    const textarea = screen.getByPlaceholderText("Enter full tour description");
    expect(textarea).toBeInTheDocument();
    expect(textarea).toHaveClass("rounded-xl");
  });

  it("applies error styling when error=true", () => {
    render(<Textarea placeholder="Error textarea" error={true} />);
    const textarea = screen.getByPlaceholderText("Error textarea");
    expect(textarea).toHaveClass("border-destructive");
  });

  it("handles user typing and change events", () => {
    const handleChange = vi.fn();
    render(<Textarea placeholder="Type here" onChange={handleChange} />);
    const textarea = screen.getByPlaceholderText("Type here");
    fireEvent.change(textarea, { target: { value: "Detailed safari route itinerary." } });
    expect(handleChange).toHaveBeenCalled();
  });
});
