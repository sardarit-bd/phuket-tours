import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { Dialog } from "./dialog";

describe("Dialog scroll lock", () => {
  beforeEach(() => {
    document.body.style.overflow = "";
    document.body.style.paddingRight = "";
    document.documentElement.style.overflow = "";
    document.documentElement.style.overscrollBehavior = "";
  });

  it("locks body and html scroll when open and restores previous styles on close", () => {
    document.body.style.overflow = "auto";

    const { rerender } = render(
      <Dialog isOpen={true} onClose={vi.fn()} title="Share Public Links">
        <p>Content</p>
      </Dialog>
    );

    expect(document.body.style.overflow).toBe("hidden");
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.documentElement.style.overscrollBehavior).toBe("none");

    rerender(
      <Dialog isOpen={false} onClose={vi.fn()} title="Share Public Links">
        <p>Content</p>
      </Dialog>
    );

    expect(document.body.style.overflow).toBe("auto");
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.documentElement.style.overscrollBehavior).toBe("");
  });

  it("keeps scroll locked when sibling closed dialogs re-render or a nested dialog closes", () => {
    const { rerender, unmount } = render(
      <>
        <Dialog isOpen={true} onClose={() => {}} title="Share Public Links">
          <p>First</p>
        </Dialog>
        <Dialog isOpen={false} onClose={() => {}} title="Other Dialog">
          <p>Second</p>
        </Dialog>
      </>
    );

    expect(document.body.style.overflow).toBe("hidden");

    // Re-render sibling closed dialog with a fresh onClose arrow function
    rerender(
      <>
        <Dialog isOpen={true} onClose={() => {}} title="Share Public Links">
          <p>First</p>
        </Dialog>
        <Dialog isOpen={false} onClose={() => {}} title="Other Dialog">
          <p>Second</p>
        </Dialog>
      </>
    );

    expect(document.body.style.overflow).toBe("hidden");

    // Open second dialog, then close it — scroll must remain locked
    rerender(
      <>
        <Dialog isOpen={true} onClose={() => {}} title="Share Public Links">
          <p>First</p>
        </Dialog>
        <Dialog isOpen={true} onClose={() => {}} title="Other Dialog">
          <p>Second</p>
        </Dialog>
      </>
    );
    rerender(
      <>
        <Dialog isOpen={true} onClose={() => {}} title="Share Public Links">
          <p>First</p>
        </Dialog>
        <Dialog isOpen={false} onClose={() => {}} title="Other Dialog">
          <p>Second</p>
        </Dialog>
      </>
    );

    expect(document.body.style.overflow).toBe("hidden");

    // Unmount remaining open dialog — scroll must be restored
    unmount();
    expect(document.body.style.overflow).toBe("");
    expect(document.documentElement.style.overflow).toBe("");
  });
});
