import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { DashboardSidebar } from "./dashboard-sidebar";
import { adminNavConfig, userNavConfig } from "../types/dashboard-nav";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/admin",
}));

vi.mock("@/store/hooks", () => ({
  useAppSelector: () => ({
    id: "admin-1",
    name: "Admin User",
    email: "admin@phukettours.com",
    role: "admin",
  }),
}));

vi.mock("@/features/admin/hooks/use-permissions", () => ({
  usePermissions: () => ({
    hasPermission: () => true,
    isAdmin: true,
    permissions: [],
  }),
}));

vi.mock("@/features/affiliate/components/customer-affiliate-promo-card", () => ({
  CustomerAffiliatePromoCard: () => null,
}));

const mockUseGetUnreadMessageCountQuery = vi.fn();

vi.mock("@/features/messages/api/messages-api", () => ({
  useGetUnreadMessageCountQuery: (...args: unknown[]) =>
    mockUseGetUnreadMessageCountQuery(...args),
}));

describe("Admin DashboardSidebar — Real-Time Unread Message Badge", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hides the badge when unread count is 0", () => {
    mockUseGetUnreadMessageCountQuery.mockReturnValue({
      data: {
        success: true,
        data: { unreadMessages: 0, unreadConversations: 0 },
      },
    });

    render(<DashboardSidebar config={adminNavConfig} />);

    expect(screen.getByText("Messages")).toBeInTheDocument();
    expect(screen.queryByTestId("admin-messages-unread-badge")).not.toBeInTheDocument();
  });

  it("displays '1' when there is 1 unread customer message", () => {
    mockUseGetUnreadMessageCountQuery.mockReturnValue({
      data: {
        success: true,
        data: { unreadMessages: 1, unreadConversations: 1 },
      },
    });

    render(<DashboardSidebar config={adminNavConfig} />);

    const badge = screen.getByTestId("admin-messages-unread-badge");
    expect(badge).toHaveTextContent("1");
    expect(badge).toHaveAttribute("aria-label", "1 unread messages");
  });

  it("displays exact count for multiple unread messages across conversations", () => {
    mockUseGetUnreadMessageCountQuery.mockReturnValue({
      data: {
        success: true,
        data: { unreadMessages: 12, unreadConversations: 4 },
      },
    });

    render(<DashboardSidebar config={adminNavConfig} />);

    const badge = screen.getByTestId("admin-messages-unread-badge");
    expect(badge).toHaveTextContent("12");
  });

  it("displays '99+' when unread count exceeds 99", () => {
    mockUseGetUnreadMessageCountQuery.mockReturnValue({
      data: {
        success: true,
        data: { unreadMessages: 142, unreadConversations: 20 },
      },
    });

    render(<DashboardSidebar config={adminNavConfig} />);

    const badge = screen.getByTestId("admin-messages-unread-badge");
    expect(badge).toHaveTextContent("99+");
    expect(badge).toHaveAttribute("aria-label", "142 unread messages");
  });

  it("updates dynamically without page refresh when unread count changes", () => {
    mockUseGetUnreadMessageCountQuery.mockReturnValue({
      data: {
        success: true,
        data: { unreadMessages: 3, unreadConversations: 2 },
      },
    });

    const { rerender } = render(<DashboardSidebar config={adminNavConfig} />);
    expect(screen.getByTestId("admin-messages-unread-badge")).toHaveTextContent("3");

    // Simulate Admin reading a conversation (count drops to 0)
    mockUseGetUnreadMessageCountQuery.mockReturnValue({
      data: {
        success: true,
        data: { unreadMessages: 0, unreadConversations: 0 },
      },
    });

    rerender(<DashboardSidebar config={adminNavConfig} />);
    expect(screen.queryByTestId("admin-messages-unread-badge")).not.toBeInTheDocument();
  });

  it("skips unread query for non-admin sidebars", () => {
    mockUseGetUnreadMessageCountQuery.mockReturnValue({
      data: undefined,
    });

    render(<DashboardSidebar config={userNavConfig} />);

    expect(mockUseGetUnreadMessageCountQuery).toHaveBeenCalledWith(undefined, {
      skip: true,
    });
    expect(screen.queryByTestId("admin-messages-unread-badge")).not.toBeInTheDocument();
  });
});
