import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { CreateStandardTourView } from "./create-standard-tour-view";
import * as adminApiModule from "@/features/admin/api/admin-api";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/dashboard/admin/tours/create-standard",
}));

vi.mock("@/features/admin/api/admin-media-api", () => ({
  useGetAdminMediaQuery: vi.fn(() => ({
    data: { data: { items: [], pagination: {} } },
    isLoading: false,
  })),
}));

vi.mock("@/features/admin/api/admin-api", () => ({
  useCreateAdminServiceMutation: vi.fn(),
  useUpdateAdminServiceMutation: vi.fn(),
  useGetAdminServiceByIdQuery: vi.fn(() => ({ data: undefined, isLoading: false })),
}));

describe("CreateStandardTourView Navigation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(adminApiModule.useCreateAdminServiceMutation).mockReturnValue([
      vi.fn(),
      { isLoading: false } as any,
    ]);
    vi.mocked(adminApiModule.useUpdateAdminServiceMutation).mockReturnValue([
      vi.fn(),
      { isLoading: false } as any,
    ]);
  });

  it("navigates directly to Tours Management and does not link to Select Tour Type", () => {
    render(<CreateStandardTourView />);

    const backLink = screen.getByRole("link", { name: /Back to Tours Management/i });
    expect(backLink).toBeInTheDocument();
    expect(backLink).toHaveAttribute("href", "/dashboard/admin/tours");

    // Ensure Select Tour Type link is not present
    expect(screen.queryByText(/Back to Tour Type Selection/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Back to Tour Type Selection/i })).not.toBeInTheDocument();
  });

  it("renders editor header and links directly to Tours Management in edit mode", () => {
    render(<CreateStandardTourView tourId="tour-std-1" isEditMode={true} />);

    const backLink = screen.getByRole("link", { name: /Back to Tours Management/i });
    expect(backLink).toBeInTheDocument();
    expect(backLink).toHaveAttribute("href", "/dashboard/admin/tours");

    expect(screen.getByRole("heading", { level: 1, name: "Edit Standard Tour Package" })).toBeInTheDocument();
  });
});
