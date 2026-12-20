import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AdminToursView } from "./admin-tours-view";
import * as adminApiModule from "@/features/admin/api/admin-api";
import * as permissionsHookModule from "../../hooks/use-permissions";
import type { AdminServiceRecord } from "../../types/admin";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/dashboard/admin/tours",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/features/admin/api/admin-api", () => {
  return {
    useGetAdminServicesQuery: vi.fn(),
    useUpdateAdminServiceStatusMutation: vi.fn(),
    useBulkUpdateAdminServiceStatusMutation: vi.fn(),
    useGetAdminServiceByIdQuery: vi.fn(() => ({
      data: { success: true, data: MOCK_TOUR },
      isLoading: false,
    })),
    useCreateAdminServiceMutation: vi.fn(() => [
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({ success: true, data: MOCK_TOUR }) }),
      { isLoading: false },
    ]),
    useUpdateAdminServiceMutation: vi.fn(() => [
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({ success: true, data: MOCK_TOUR }) }),
      { isLoading: false },
    ]),
    useUpdateAdminServicePricingMutation: vi.fn(() => [
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({ success: true, data: {} }) }),
      { isLoading: false },
    ]),
    useUpdateAdminServiceAvailabilityMutation: vi.fn(() => [
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({ success: true, data: {} }) }),
      { isLoading: false },
    ]),
    useGetAdminServicePricingQuery: vi.fn(() => ({ data: { data: [] }, isLoading: false })),
    useGetAdminServiceAvailabilityQuery: vi.fn(() => ({ data: { data: [] }, isLoading: false })),
    useGetAdminTourCategoriesQuery: vi.fn(() => ({
      data: { success: true, data: [] },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })),
    useGetAdminMinimalToursQuery: vi.fn(() => ({
      data: { success: true, data: { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 1, nextCursor: null, hasMore: false } } },
      isLoading: false,
      isFetching: false,
    })),
    useLazyGetAdminMinimalToursQuery: vi.fn(() => [
      vi.fn().mockReturnValue({
        unwrap: vi.fn().mockResolvedValue({ success: true, data: { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 1, nextCursor: null, hasMore: false } } }),
        abort: vi.fn(),
      }),
    ]),
    useGetAdminTourDestinationsQuery: vi.fn(() => ({
      data: { success: true, data: [] },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })),
    useCreateAdminTourDestinationMutation: vi.fn(() => [vi.fn(), { isLoading: false }]),
    useUpdateAdminTourDestinationMutation: vi.fn(() => [vi.fn(), { isLoading: false }]),
    useDeleteAdminTourDestinationMutation: vi.fn(() => [vi.fn(), { isLoading: false }]),
    useDeleteAdminServiceMutation: vi.fn(() => [
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({ success: true, data: { id: "tour-101", name: "Similan Islands Tour" } }) }),
      { isLoading: false },
    ]),
  };
});

vi.mock("@/features/admin/api/admin-media-api", () => {
  return {
    useGetAdminMediaQuery: vi.fn(() => ({
      data: { data: { items: [], pagination: {} } },
      isLoading: false,
    })),
    useCreateUploadSignatureMutation: vi.fn(() => [vi.fn(), { isLoading: false }]),
    useConfirmUploadedMediaMutation: vi.fn(() => [vi.fn(), { isLoading: false }]),
  };
});

vi.mock("../../hooks/use-permissions", () => ({
  usePermissions: vi.fn(),
}));

const MOCK_TOUR: AdminServiceRecord = {
  id: "tour-101",
  name: "Similan Islands Snorkeling Day Trip",
  description: "Explore the crystal clear waters of Similan",
  type: "TOUR",
  status: "PUBLISHED",
  providerName: "Blue Ocean Marine",
  providerId: "prov-1",
  metadata: {
    destination: "Similan Islands",
    duration: "Full day (8 hours)",
  },
  createdAt: "2026-01-01T08:00:00.000Z",
  updatedAt: "2026-01-15T12:00:00.000Z",
  pricingSummary: {
    currency: "THB",
    basePrice: 3500,
    discountedPrice: 3100,
    taxRate: 7,
    validFrom: null,
    validTo: null,
  },
  availabilitySummary: {
    availableDateCount: 15,
    unavailableDateCount: 1,
    totalCapacity: 25,
    bookedCount: 10,
  },
};

const MOCK_PAGINATION = {
  page: 1,
  limit: 10,
  total: 462,
  totalPages: 47,
};

describe("AdminToursView component", () => {
  const mockRefetch = vi.fn();
  const mockUpdateStatus = vi.fn();
  const mockBulkUpdateStatus = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_APP_URL = "https://phuket.sardarit.cloud";

    // Default: admin (unrestricted) so existing tests keep passing
    vi.mocked(permissionsHookModule.usePermissions).mockReturnValue({
      permissions: ["tours.view", "tours.create", "tours.edit"],
      isAdmin: true,
      isStaff: false,
      isLoading: false,
      hasPermission: vi.fn(() => true),
      hasAnyPermission: vi.fn(() => true),
      hasAllPermissions: vi.fn(() => true),
    });

    mockUpdateStatus.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        success: true,
        data: { ...MOCK_TOUR, status: "UNPUBLISHED" },
      }),
    });

    mockBulkUpdateStatus.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        success: true,
        data: {
          updatedCount: 1,
          requestedCount: 1,
          updatedIds: ["tour-101"],
          notFoundIds: [],
          status: "DRAFT",
        },
      }),
    });

    vi.mocked(adminApiModule.useUpdateAdminServiceStatusMutation).mockReturnValue([
      mockUpdateStatus,
      { isLoading: false } as unknown as ReturnType<typeof adminApiModule.useUpdateAdminServiceStatusMutation>[1],
    ]);

    vi.mocked(adminApiModule.useBulkUpdateAdminServiceStatusMutation).mockReturnValue([
      mockBulkUpdateStatus,
      { isLoading: false } as unknown as ReturnType<typeof adminApiModule.useBulkUpdateAdminServiceStatusMutation>[1],
    ]);

    // Default mock implementation for useGetAdminServicesQuery
    vi.mocked(adminApiModule.useGetAdminServicesQuery).mockImplementation((params) => {
      const query = typeof params === "object" && params !== null ? (params as { limit?: number; status?: string }) : null;

      // Summary cards query mocks
      if (query?.limit === 1) {
        if (query?.status === "PUBLISHED") {
          return {
            data: { success: true, data: { items: [], pagination: { total: 320 } } },
            isLoading: false,
          } as unknown as ReturnType<typeof adminApiModule.useGetAdminServicesQuery>;
        }
        if (query?.status === "DRAFT") {
          return {
            data: { success: true, data: { items: [], pagination: { total: 85 } } },
            isLoading: false,
          } as unknown as ReturnType<typeof adminApiModule.useGetAdminServicesQuery>;
        }
        if (query?.status === "UNPUBLISHED") {
          return {
            data: { success: true, data: { items: [], pagination: { total: 57 } } },
            isLoading: false,
          } as unknown as ReturnType<typeof adminApiModule.useGetAdminServicesQuery>;
        }
        // Total query
        return {
          data: { success: true, data: { items: [], pagination: { total: 462 } } },
          isLoading: false,
        } as unknown as ReturnType<typeof adminApiModule.useGetAdminServicesQuery>;
      }

      // Main list table query mock
      return {
        data: {
          success: true,
          data: {
            items: [MOCK_TOUR],
            pagination: MOCK_PAGINATION,
          },
        },
        isLoading: false,
        isFetching: false,
        isError: false,
        error: undefined,
        refetch: mockRefetch,
      } as unknown as ReturnType<typeof adminApiModule.useGetAdminServicesQuery>;
    });
  });

  it("renders page header, summary cards, table, and pagination", () => {
    render(<AdminToursView />);

    // Header
    expect(screen.getByRole("heading", { level: 1, name: "Tours Management" })).toBeInTheDocument();
    expect(screen.getByTestId("tours-total-count-badge")).toHaveTextContent("462 Tours");
    expect(screen.getByTestId("add-new-tour-button")).toBeInTheDocument();

    // Summary Cards with live backend totals
    expect(screen.getByTestId("summary-card-all")).toHaveTextContent("462");
    expect(screen.getByTestId("summary-card-published")).toHaveTextContent("320");
    expect(screen.getByTestId("summary-card-draft")).toHaveTextContent("85");
    expect(screen.getByTestId("summary-card-unpublished")).toHaveTextContent("57");

    // Table Row
    expect(screen.getByText("Similan Islands Snorkeling Day Trip")).toBeInTheDocument();
    expect(screen.getByText("Similan Islands")).toBeInTheDocument();
    expect(screen.getByText("Blue Ocean Marine")).toBeInTheDocument();
    expect(screen.getByText("THB 3,500")).toBeInTheDocument();
    expect(screen.getByText("15 dates open")).toBeInTheDocument();

    // Pagination
    expect(screen.getByTestId("tours-pagination")).toBeInTheDocument();
    expect(screen.getByText("1–10")).toBeInTheDocument();
  });

  it("renders table skeleton during initial load", () => {
    vi.mocked(adminApiModule.useGetAdminServicesQuery).mockImplementation((params) => {
      const query = typeof params === "object" && params !== null ? (params as { limit?: number }) : null;
      if (query?.limit === 1) {
        return { data: undefined, isLoading: true } as unknown as ReturnType<typeof adminApiModule.useGetAdminServicesQuery>;
      }
      return {
        data: undefined,
        isLoading: true,
        isFetching: false,
        isError: false,
      } as unknown as ReturnType<typeof adminApiModule.useGetAdminServicesQuery>;
    });

    render(<AdminToursView />);
    expect(screen.getByTestId("tours-table-skeleton")).toBeInTheDocument();
  });

  it("renders error state with retry action on failure", () => {
    vi.mocked(adminApiModule.useGetAdminServicesQuery).mockImplementation((params) => {
      const query = typeof params === "object" && params !== null ? (params as { limit?: number }) : null;
      if (query?.limit === 1) {
        return { data: undefined, isLoading: false } as unknown as ReturnType<typeof adminApiModule.useGetAdminServicesQuery>;
      }
      return {
        data: undefined,
        isLoading: false,
        isFetching: false,
        isError: true,
        error: { status: 400, data: { message: "Failed to load services data" } },
        refetch: mockRefetch,
      } as unknown as ReturnType<typeof adminApiModule.useGetAdminServicesQuery>;
    });

    render(<AdminToursView />);
    expect(screen.getByTestId("tours-error-state")).toBeInTheDocument();
    expect(screen.getByText("Failed to load services data")).toBeInTheDocument();

    const retryBtn = screen.getByTestId("tours-retry-button");
    fireEvent.click(retryBtn);
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it("renders empty state when no tours match", () => {
    vi.mocked(adminApiModule.useGetAdminServicesQuery).mockImplementation((params) => {
      const query = typeof params === "object" && params !== null ? (params as { limit?: number }) : null;
      if (query?.limit === 1) {
        return { data: undefined, isLoading: false } as unknown as ReturnType<typeof adminApiModule.useGetAdminServicesQuery>;
      }
      return {
        data: { success: true, data: { items: [], pagination: { total: 0, totalPages: 0 } } },
        isLoading: false,
        isFetching: false,
        isError: false,
      } as unknown as ReturnType<typeof adminApiModule.useGetAdminServicesQuery>;
    });

    render(<AdminToursView />);
    expect(screen.getByTestId("tours-empty-db-state")).toBeInTheDocument();
    expect(screen.getByText("No tour listings created yet")).toBeInTheDocument();
  });

  it("opens details modal and displays tour metadata", async () => {
    render(<AdminToursView />);

    const tourLink = screen.getByText("Similan Islands Snorkeling Day Trip");
    fireEvent.click(tourLink);

    // Modal dialog title and details should be present (loaded via next/dynamic)
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Pricing & Package Variations")).toBeInTheDocument();
    expect(screen.getByText("Availability & Departure Schedule")).toBeInTheDocument();
  });

  it("handles bulk selection and triggers confirmation modal", async () => {
    render(<AdminToursView />);

    // Select the tour row
    const checkbox = screen.getByTestId("select-tour-checkbox-tour-101");
    fireEvent.click(checkbox);

    // Bulk action bar should become visible
    expect(screen.getByTestId("bulk-action-bar")).toBeInTheDocument();
    expect(screen.getByText("1 selected")).toBeInTheDocument();

    // Click Move to Draft in Bulk Bar
    const bulkDraftBtn = screen.getByTestId("bulk-draft-button");
    fireEvent.click(bulkDraftBtn);

    // Bulk Confirm Modal should open
    expect(screen.getByText("Confirm Bulk Status Update")).toBeInTheDocument();

    // Click Confirm & Apply in Dialog
    const confirmBtn = screen.getByTestId("confirm-bulk-status-button");
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockBulkUpdateStatus).toHaveBeenCalledWith({
        serviceIds: ["tour-101"],
        status: "DRAFT",
      });
    });
  });

  it("opens TourTypeSelectorModal when Add New Tour button is clicked and navigates upon selection", async () => {
    render(<AdminToursView />);

    const addBtn = screen.getByTestId("add-new-tour-button");
    fireEvent.click(addBtn);

    // Modal opens titled "What would you like to create?" (loaded via next/dynamic)
    expect(await screen.findByText("What would you like to create?")).toBeInTheDocument();
    expect(screen.getByText("Choose a tour type to get started.")).toBeInTheDocument();

    // Four tour type options present
    expect(screen.getByText("Tour Package")).toBeInTheDocument();
    expect(screen.getByText("AquaThrill")).toBeInTheDocument();
    expect(screen.getByText("Jetski Package")).toBeInTheDocument();
    expect(screen.getByText("Sirey Elephants Package")).toBeInTheDocument();

    // Click on AquaThrill option
    const aquathrillOption = screen.getByTestId("tour-type-option-aquathrill");
    fireEvent.click(aquathrillOption);

    // Router navigates to dedicated AquaThrill creation page
    expect(mockPush).toHaveBeenCalledWith("/dashboard/admin/tours?mode=builder&type=aquathrill");
  });

  it("navigates to dedicated edit page when Edit Tour is clicked", () => {
    render(<AdminToursView />);

    const trigger = screen.getByTestId("tour-actions-trigger-tour-101");
    fireEvent.click(trigger);

    const editBtn = screen.getByText("Edit Tour");
    fireEvent.click(editBtn);

    // MOCK_TOUR is standard tour, so it routes to edit-standard
    expect(mockPush).toHaveBeenCalledWith("/dashboard/admin/tours?mode=builder&type=tour-package&serviceId=tour-101");
  });

  it("hides Add New Tour when the user lacks tours.create (staff without permission)", () => {
    vi.mocked(permissionsHookModule.usePermissions).mockReturnValue({
      permissions: ["tours.view"],
      isAdmin: false,
      isStaff: true,
      isLoading: false,
      hasPermission: vi.fn((p) => (p === "tours.view" ? true : false)),
      hasAnyPermission: vi.fn(() => false),
      hasAllPermissions: vi.fn(() => false),
    });

    render(<AdminToursView />);

    expect(screen.queryByTestId("add-new-tour-button")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Tours Management" })).toBeInTheDocument();
  });

  it("hides tour edit actions when the user lacks tours.edit but grants them", () => {
    vi.mocked(permissionsHookModule.usePermissions).mockReturnValue({
      permissions: ["tours.view"],
      isAdmin: false,
      isStaff: true,
      isLoading: false,
      hasPermission: vi.fn((p) => (p === "tours.view" ? true : false)),
      hasAnyPermission: vi.fn(() => false),
      hasAllPermissions: vi.fn(() => false),
    });

    render(<AdminToursView />);

    // Header create is hidden because staff lacks tours.create
    expect(screen.queryByTestId("add-new-tour-button")).not.toBeInTheDocument();

    // Open the tour actions menu on the first row.
    // Edit Tour and Publish/Draft/Unpublish buttons are gated by canEdit=tours.edit.
    const trigger = screen.getByTestId("tour-actions-trigger-tour-101");
    fireEvent.click(trigger);

    const menu = screen.getByTestId("tour-actions-menu-tour-101");
    expect(menu).toBeInTheDocument();
    expect(screen.queryByText("Edit Tour")).not.toBeInTheDocument();
    expect(screen.queryByText("Publish Tour")).not.toBeInTheDocument();
    expect(screen.queryByText("Delete Tour")).not.toBeInTheDocument();
    // View Details is always available
    expect(screen.getByText("View Details")).toBeInTheDocument();
  });

  it("shows tour edit actions when the user holds tours.edit but hides Delete Tour for non-admin", () => {
    vi.mocked(permissionsHookModule.usePermissions).mockReturnValue({
      permissions: ["tours.view", "tours.edit"],
      isAdmin: false,
      isStaff: true,
      isLoading: false,
      hasPermission: vi.fn((p) => p === "tours.view" || p === "tours.edit"),
      hasAnyPermission: vi.fn(() => true),
      hasAllPermissions: vi.fn(() => true),
    });

    render(<AdminToursView />);

    // Create is still hidden (no tours.create) but edit is allowed
    expect(screen.queryByTestId("add-new-tour-button")).not.toBeInTheDocument();

    const trigger = screen.getByTestId("tour-actions-trigger-tour-101");
    fireEvent.click(trigger);

    // Edit button now visible; status transitions gated by same canEdit also visible
    expect(screen.getByText("Edit Tour")).toBeInTheDocument();
    expect(screen.getByText("Move to Draft")).toBeInTheDocument();
    // Delete Tour is strictly Admin-only, so staff does not see it
    expect(screen.queryByText("Delete Tour")).not.toBeInTheDocument();
  });

  it("shows Delete Tour action when the user is an Admin and opens DeleteTourDialog on click", async () => {
    vi.mocked(permissionsHookModule.usePermissions).mockReturnValue({
      permissions: ["*"],
      isAdmin: true,
      isStaff: false,
      isLoading: false,
      hasPermission: vi.fn(() => true),
      hasAnyPermission: vi.fn(() => true),
      hasAllPermissions: vi.fn(() => true),
    });

    render(<AdminToursView />);

    const trigger = screen.getByTestId("tour-actions-trigger-tour-101");
    fireEvent.click(trigger);

    const deleteBtn = screen.getByTestId("delete-tour-action-tour-101");
    expect(deleteBtn).toBeInTheDocument();
    fireEvent.click(deleteBtn);

    // DeleteTourDialog should open (loaded via next/dynamic)
    expect(await screen.findByText("Delete Tour Package")).toBeInTheDocument();
    expect(screen.getByTestId("confirm-delete-tour-button")).toBeInTheDocument();
  });
});
