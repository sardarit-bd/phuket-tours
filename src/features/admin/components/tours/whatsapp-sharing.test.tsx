import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TourActionsMenu } from "./tour-actions-menu";
import { TourDetailsDialog } from "./tour-details-dialog";
import { ShareLinksDialog } from "./share-links-dialog";
import { ToursHeader } from "./tours-header";
import type { AdminServiceRecord } from "../../types/admin";

const mockUseGetAdminServiceByIdQuery = vi.fn();
const mockUseGetAdminTourCategoriesQuery = vi.fn();
const mockTriggerMinimalTours = vi.fn();
const mockUseGetAdminTourDestinationsQuery = vi.fn();

vi.mock("../../api/admin-api", () => ({
  useGetAdminServiceByIdQuery: (...args: unknown[]) =>
    mockUseGetAdminServiceByIdQuery(...args),
  useGetAdminTourCategoriesQuery: (...args: unknown[]) =>
    mockUseGetAdminTourCategoriesQuery(...args),
  useLazyGetAdminMinimalToursQuery: () => [mockTriggerMinimalTours],
  useGetAdminTourDestinationsQuery: (...args: unknown[]) =>
    mockUseGetAdminTourDestinationsQuery(...args),
}));

const baseTour: AdminServiceRecord = {
  id: "tour-123",
  name: "Phi Phi Island Speedboat",
  description: "Full day island tour",
  type: "TOUR",
  status: "PUBLISHED",
  providerId: null,
  providerName: "Phuket Sea Tours",
  metadata: { destination: "Phi Phi Islands" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

describe("Individual Tour & Category WhatsApp Sharing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_APP_URL = "https://phuket.sardarit.cloud";
    mockUseGetAdminServiceByIdQuery.mockReturnValue({ data: undefined });
    mockUseGetAdminTourCategoriesQuery.mockReturnValue({
      data: {
        data: [
          { id: "cat-1", slug: "jet-ski", name: "Jet Ski", usageCount: 3 },
          {
            id: "cat-2",
            slug: "snorkeling-diving",
            name: "Snorkeling & Diving",
            usageCount: 5,
          },
        ],
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mockTriggerMinimalTours.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        success: true,
        data: {
          items: [{ id: baseTour.id, name: baseTour.name, status: "PUBLISHED" }],
          pagination: {
            page: 1,
            limit: 20,
            total: 1,
            totalPages: 1,
            nextCursor: null,
            hasMore: false,
          },
        },
      }),
      abort: vi.fn(),
    });
    mockUseGetAdminTourDestinationsQuery.mockReturnValue({
      data: {
        data: [
          {
            id: "dest-1",
            name: "Jet Ski Phuket",
            slug: "jet-ski-phuket",
            isPublished: true,
            publishedTourCount: 2,
          },
          {
            id: "dest-2",
            name: "Draft Destination",
            slug: "draft-dest",
            isPublished: false,
            publishedTourCount: 0,
          },
        ],
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  describe("TourActionsMenu", () => {
    it("shows Share via WhatsApp and Copy Public Link for PUBLISHED tours", () => {
      render(
        <TourActionsMenu
          tour={baseTour}
          onViewDetails={vi.fn()}
          onEditTour={vi.fn()}
          onStatusChange={vi.fn()}
          canEdit={false}
        />
      );

      fireEvent.click(screen.getByTestId("tour-actions-trigger-tour-123"));

      const waLink = screen.getByTestId("share-tour-whatsapp-tour-123");
      expect(waLink).toBeInTheDocument();
      expect(waLink.getAttribute("href")).toContain("https://wa.me/?text=");
      expect(decodeURIComponent(waLink.getAttribute("href") || "")).toContain(
        "/tours/tour-123"
      );

      const copyBtn = screen.getByTestId("copy-tour-link-tour-123");
      fireEvent.click(copyBtn);
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining("/tours/tour-123")
      );
    });

    it("hides sharing actions for DRAFT and UNPUBLISHED tours", () => {
      const { rerender } = render(
        <TourActionsMenu
          tour={{ ...baseTour, status: "DRAFT" }}
          onViewDetails={vi.fn()}
          onEditTour={vi.fn()}
          onStatusChange={vi.fn()}
        />
      );

      fireEvent.click(screen.getByTestId("tour-actions-trigger-tour-123"));
      expect(
        screen.queryByTestId("share-tour-whatsapp-tour-123")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("copy-tour-link-tour-123")
      ).not.toBeInTheDocument();

      rerender(
        <TourActionsMenu
          tour={{ ...baseTour, status: "UNPUBLISHED" }}
          onViewDetails={vi.fn()}
          onEditTour={vi.fn()}
          onStatusChange={vi.fn()}
        />
      );
      expect(
        screen.queryByTestId("share-tour-whatsapp-tour-123")
      ).not.toBeInTheDocument();
    });
  });

  describe("TourDetailsDialog", () => {
    it("renders Share via WhatsApp and Copy Public Link for PUBLISHED tours", () => {
      render(
        <TourDetailsDialog
          isOpen={true}
          onClose={vi.fn()}
          tour={baseTour}
        />
      );

      const waBtn = screen.getByTestId("tour-details-whatsapp-share-btn");
      expect(waBtn.getAttribute("href")).toContain("https://wa.me/?text=");
      expect(decodeURIComponent(waBtn.getAttribute("href") || "")).toContain(
        "/tours/tour-123"
      );

      fireEvent.click(screen.getByTestId("tour-details-copy-link-btn"));
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining("/tours/tour-123")
      );
    });

    it("disables sharing and shows publish note for DRAFT tours", () => {
      render(
        <TourDetailsDialog
          isOpen={true}
          onClose={vi.fn()}
          tour={{ ...baseTour, status: "DRAFT" }}
        />
      );

      expect(
        screen.queryByTestId("tour-details-whatsapp-share-btn")
      ).not.toBeInTheDocument();
      expect(
        screen.getByTestId("tour-details-share-disabled-note")
      ).toBeInTheDocument();
    });
  });

  describe("ShareLinksDialog", () => {
    it("renders categories from useGetAdminTourCategoriesQuery with Copy and WhatsApp actions", () => {
      render(<ShareLinksDialog isOpen={true} onClose={vi.fn()} />);

      expect(screen.getByTestId("share-links-categories-tab")).toBeInTheDocument();
      expect(screen.getByTestId("share-category-row-jet-ski")).toBeInTheDocument();
      expect(
        screen.getByTestId("share-category-row-snorkeling-diving")
      ).toBeInTheDocument();

      const waLink = screen.getByTestId("whatsapp-category-snorkeling-diving");
      expect(waLink.getAttribute("href")).toContain("https://wa.me/?text=");
      expect(decodeURIComponent(waLink.getAttribute("href") || "")).toContain(
        "Snorkeling & Diving"
      );
      expect(decodeURIComponent(waLink.getAttribute("href") || "")).toContain(
        "/tours?category=snorkeling-diving"
      );

      fireEvent.click(screen.getByTestId("copy-category-url-jet-ski"));
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining("/tours?category=jet-ski")
      );
    });
  });

  describe("ToursHeader (Admin & Staff view-only access)", () => {
    it("renders Share Links button even when canCreate is false (tours.view staff)", () => {
      const onShareLinks = vi.fn();
      render(
        <ToursHeader
          totalCount={10}
          canCreate={false}
          onShareLinks={onShareLinks}
        />
      );

      expect(screen.queryByTestId("add-new-tour-button")).not.toBeInTheDocument();
      const shareBtn = screen.getByTestId("share-links-button");
      fireEvent.click(shareBtn);
      expect(onShareLinks).toHaveBeenCalledTimes(1);
    });
  });
});
