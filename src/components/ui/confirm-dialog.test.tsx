import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ConfirmDialog } from "./confirm-dialog";

describe("ConfirmDialog component", () => {
  it("renders title, description, and action buttons when open", () => {
    const handleConfirm = vi.fn();
    const handleClose = vi.fn();

    render(
      <ConfirmDialog
        isOpen={true}
        onClose={handleClose}
        onConfirm={handleConfirm}
        title="Delete Tour Package"
        description="This action cannot be undone."
        confirmLabel="Delete Tour"
        cancelLabel="Keep Tour"
        variant="danger"
      />
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Delete Tour Package")).toBeInTheDocument();
    expect(screen.getByText("This action cannot be undone.")).toBeInTheDocument();

    const confirmBtn = screen.getByRole("button", { name: "Delete Tour" });
    fireEvent.click(confirmBtn);
    expect(handleConfirm).toHaveBeenCalled();

    const cancelBtn = screen.getByRole("button", { name: "Keep Tour" });
    fireEvent.click(cancelBtn);
    expect(handleClose).toHaveBeenCalled();
  });

  it("disables buttons when isLoading=true", () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Processing"
        isLoading={true}
      />
    );

    const confirmBtn = screen.getByRole("button", { name: /Confirm/i });
    const cancelBtn = screen.getByRole("button", { name: /Cancel/i });
    expect(confirmBtn).toBeDisabled();
    expect(cancelBtn).toBeDisabled();
  });
});
