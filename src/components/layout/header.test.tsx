import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { Header } from "./header";
import { makeStore, type AppStore } from "@/store";
import { setCredentials, selectIsAuthenticated } from "@/features/auth/slices/auth-slice";

// Mock next/navigation router and pathname
const mockPush = vi.fn();
let currentMockPathname = "/";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => currentMockPathname,
}));

const mockUseGetPublicTravelServicesQuery = vi.fn();

vi.mock("@/features/travel-services/api/travel-services-api", () => ({
  useGetPublicTravelServicesQuery: () => mockUseGetPublicTravelServicesQuery(),
}));

describe("Header / Navbar component", () => {
  let store: AppStore;

  const renderWithStore = (
    ui: React.ReactElement,
    initialStateCallback?: (store: AppStore) => void
  ) => {
    store = makeStore();
    if (initialStateCallback) {
      initialStateCallback(store);
    }
    return {
      ...render(<Provider store={store}>{ui}</Provider>),
      store,
    };
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockClear();
    currentMockPathname = "/";
    mockUseGetPublicTravelServicesQuery.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      isSuccess: false,
    });
  });

  it("renders the official PhuketTours logo with correct attributes", () => {
    renderWithStore(<Header />);
    const logoImg = screen.getByRole("img", { name: /phukettours/i });
    expect(logoImg).toBeInTheDocument();
    expect(logoImg).toHaveAttribute("src", expect.stringContaining("Logo.png"));
  });

  it("renders the main navigation links", () => {
    renderWithStore(<Header />);
    expect(screen.getByRole("link", { name: /^home$/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^tours$/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^about$/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^contact$/i })).toBeInTheDocument();
  });

  it("renders Tours as a normal link pointing to /tours without dropdown toggles", async () => {
    const user = userEvent.setup();
    renderWithStore(<Header />);

    const toursLink = screen.getByRole("link", { name: /^tours$/i });
    expect(toursLink).toBeInTheDocument();
    expect(toursLink).toHaveAttribute("href", "/tours");

    // Verify there is no dropdown toggle button
    expect(
      screen.queryByRole("button", { name: /toggle tours dropdown menu/i })
    ).not.toBeInTheDocument();

    // Hovering over Tours does not display a dropdown menu or category links
    await user.hover(toursLink);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  describe("Travel Services Dropdown Menu", () => {
    it("renders Travel Services trigger between main nav and action controls", () => {
      renderWithStore(<Header />);
      const triggers = screen.getAllByRole("button", {
        name: /travel services/i,
      });
      expect(triggers.length).toBeGreaterThan(0);
      expect(triggers[0]).toHaveAttribute("aria-expanded", "false");
    });

    it("opens dropdown on click and displays Trip.com and 12Go affiliate links with target='_blank' and rel='noopener noreferrer'", async () => {
      renderWithStore(<Header />);

      const desktopTrigger = screen.getAllByRole("button", {
        name: /travel services/i,
      })[0];

      fireEvent.click(desktopTrigger);
      expect(desktopTrigger).toHaveAttribute("aria-expanded", "true");

      const menu = screen.getByRole("menu", { name: /travel services options/i });
      expect(menu).toBeInTheDocument();

      const tripLink = screen.getByRole("menuitem", { name: /hotels & flights/i });
      expect(tripLink).toBeInTheDocument();
      expect(tripLink).toHaveAttribute("href", "https://www.trip.com/t/vKM1Lhak6X2");
      expect(tripLink).toHaveAttribute("target", "_blank");
      expect(tripLink).toHaveAttribute("rel", "noopener noreferrer");

      const transferLink = screen.getByRole("menuitem", { name: /ferries & transfers/i });
      expect(transferLink).toBeInTheDocument();
      expect(transferLink).toHaveAttribute("href", "https://qblc-travel.12go.asia/en");
      expect(transferLink).toHaveAttribute("target", "_blank");
      expect(transferLink).toHaveAttribute("rel", "noopener noreferrer");
    });

    it("opens dropdown on mouseEnter on parent container and stays open", () => {
      renderWithStore(<Header />);

      const desktopTrigger = screen.getAllByRole("button", {
        name: /travel services/i,
      })[0];
      const parentContainer = desktopTrigger.closest("div.relative")!;

      fireEvent.mouseEnter(parentContainer);
      expect(desktopTrigger).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByRole("menu", { name: /travel services options/i })).toBeInTheDocument();

      // Moving mouse inside dropdown menu keeps it open
      const dropdownBridge = screen.getByRole("menu", { name: /travel services options/i }).parentElement!;
      fireEvent.mouseEnter(dropdownBridge);
      expect(desktopTrigger).toHaveAttribute("aria-expanded", "true");
    });

    it("opens dropdown with keyboard navigation (Enter and ArrowDown)", () => {
      renderWithStore(<Header />);

      const desktopTrigger = screen.getAllByRole("button", {
        name: /travel services/i,
      })[0];

      fireEvent.keyDown(desktopTrigger, { key: "ArrowDown" });
      expect(desktopTrigger).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByRole("menu", { name: /travel services options/i })).toBeInTheDocument();

      fireEvent.keyDown(window, { key: "Escape" });
      expect(desktopTrigger).toHaveAttribute("aria-expanded", "false");
    });

    it("renders Travel Services in mobile drawer and allows expanding partner links", async () => {
      renderWithStore(<Header />);

      // Open mobile drawer
      const mobileToggle = screen.getByRole("button", {
        name: /toggle navigation menu/i,
      });
      fireEvent.click(mobileToggle);

      // Find mobile Travel Services accordion
      const mobileServicesBtn = screen.getByRole("button", {
        name: /travel services partners menu/i,
      });
      expect(mobileServicesBtn).toBeInTheDocument();
      expect(mobileServicesBtn).toHaveAttribute("aria-expanded", "false");

      // Expand accordion
      fireEvent.click(mobileServicesBtn);
      expect(mobileServicesBtn).toHaveAttribute("aria-expanded", "true");

      // Verify links
      const tripLink = screen.getByText("Hotels & Flights").closest("a");
      expect(tripLink).not.toBeNull();
      expect(tripLink).toHaveAttribute("href", "https://www.trip.com/t/vKM1Lhak6X2");
      expect(tripLink).toHaveAttribute("target", "_blank");
      expect(tripLink).toHaveAttribute("rel", "noopener noreferrer");

      const transferLink = screen.getByText("Ferries & Transfers").closest("a");
      expect(transferLink).not.toBeNull();
      expect(transferLink).toHaveAttribute("href", "https://qblc-travel.12go.asia/en");
      expect(transferLink).toHaveAttribute("target", "_blank");
      expect(transferLink).toHaveAttribute("rel", "noopener noreferrer");
    });

    it("falls back to default services when the Travel Services API returns an error", () => {
      mockUseGetPublicTravelServicesQuery.mockReturnValue({
        data: undefined,
        isLoading: false,
        isError: true,
        isSuccess: false,
      });

      renderWithStore(<Header />);

      const desktopTrigger = screen.getAllByRole("button", {
        name: /travel services/i,
      })[0];
      fireEvent.click(desktopTrigger);

      expect(screen.getByRole("menuitem", { name: /hotels & flights/i })).toBeInTheDocument();
      expect(screen.getByRole("menuitem", { name: /ferries & transfers/i })).toBeInTheDocument();
    });

    it("renders dynamic API travel services instead of defaults on desktop and mobile", () => {
      mockUseGetPublicTravelServicesQuery.mockReturnValue({
        data: {
          success: true,
          data: [
            {
              id: "ts-custom-1",
              title: "Travel Insurance",
              provider: "SafetyWing",
              description: "Global travel medical coverage",
              href: "https://safetywing.com/example",
              icon: "shield",
              displayOrder: 1,
              isActive: true,
              createdAt: "2026-01-01T00:00:00.000Z",
              updatedAt: "2026-01-01T00:00:00.000Z",
            },
          ],
        },
        isLoading: false,
        isError: false,
        isSuccess: true,
      });

      renderWithStore(<Header />);

      // Desktop dropdown
      const desktopTrigger = screen.getAllByRole("button", {
        name: /travel services/i,
      })[0];
      fireEvent.click(desktopTrigger);

      const customLink = screen.getByRole("menuitem", { name: /travel insurance/i });
      expect(customLink).toHaveAttribute("href", "https://safetywing.com/example");
      expect(customLink).toHaveAttribute("target", "_blank");
      expect(customLink).toHaveAttribute("rel", "noopener noreferrer");
      expect(screen.queryByRole("menuitem", { name: /hotels & flights/i })).not.toBeInTheDocument();

      // Mobile accordion
      const mobileToggle = screen.getByRole("button", {
        name: /toggle navigation menu/i,
      });
      fireEvent.click(mobileToggle);
      const mobileServicesBtn = screen.getByRole("button", {
        name: /travel services partners menu/i,
      });
      fireEvent.click(mobileServicesBtn);

      const mobileLinks = screen.getAllByText("Travel Insurance");
      expect(mobileLinks.length).toBeGreaterThanOrEqual(2);
    });

    it("renders empty state and does not restore defaults when API succeeds with an empty array", () => {
      mockUseGetPublicTravelServicesQuery.mockReturnValue({
        data: {
          success: true,
          data: [],
        },
        isLoading: false,
        isError: false,
        isSuccess: true,
      });

      renderWithStore(<Header />);

      // Desktop dropdown
      const desktopTrigger = screen.getAllByRole("button", {
        name: /travel services/i,
      })[0];
      fireEvent.click(desktopTrigger);

      expect(screen.getByText(/no travel services available/i)).toBeInTheDocument();
      expect(screen.queryByRole("menuitem", { name: /hotels & flights/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("menuitem", { name: /ferries & transfers/i })).not.toBeInTheDocument();

      // Mobile accordion
      const mobileToggle = screen.getByRole("button", {
        name: /toggle navigation menu/i,
      });
      fireEvent.click(mobileToggle);
      const mobileServicesBtn = screen.getByRole("button", {
        name: /travel services partners menu/i,
      });
      fireEvent.click(mobileServicesBtn);

      expect(screen.getAllByText(/no travel services available/i).length).toBeGreaterThanOrEqual(2);
    });
  });

  it("renders and toggles mobile menu", async () => {
    const user = userEvent.setup();
    renderWithStore(<Header />);

    const mobileMenuButton = screen.getByRole("button", {
      name: /toggle navigation menu/i,
    });
    expect(mobileMenuButton).toHaveAttribute("aria-expanded", "false");

    await user.click(mobileMenuButton);
    expect(mobileMenuButton).toHaveAttribute("aria-expanded", "true");

    await user.click(mobileMenuButton);
    expect(mobileMenuButton).toHaveAttribute("aria-expanded", "false");
  });

  describe("Conditional Book Now Visibility", () => {
    it("renders Book Now on home route '/'", () => {
      currentMockPathname = "/";
      renderWithStore(<Header />);
      const bookNowLinks = screen.getAllByRole("link", { name: /book now/i });
      expect(bookNowLinks.length).toBeGreaterThan(0);
      expect(bookNowLinks[0]).toHaveAttribute("href", "/tours");
    });

    it("hides Book Now button when on the exact tours listing route '/tours'", () => {
      currentMockPathname = "/tours";
      renderWithStore(<Header />);
      expect(
        screen.queryByRole("link", { name: /book now/i })
      ).not.toBeInTheDocument();
    });

    it("renders Book Now on tour details route '/tours/phuket-speedboat-123'", () => {
      currentMockPathname = "/tours/phuket-speedboat-123";
      renderWithStore(<Header />);
      const bookNowLinks = screen.getAllByRole("link", { name: /book now/i });
      expect(bookNowLinks.length).toBeGreaterThan(0);
      expect(bookNowLinks[0]).toHaveAttribute("href", "/tours");
    });

    it("renders Book Now on '/about' and '/contact'", () => {
      currentMockPathname = "/about";
      const { unmount } = renderWithStore(<Header />);
      expect(
        screen.getAllByRole("link", { name: /book now/i }).length
      ).toBeGreaterThan(0);
      unmount();

      currentMockPathname = "/contact";
      renderWithStore(<Header />);
      expect(
        screen.getAllByRole("link", { name: /book now/i }).length
      ).toBeGreaterThan(0);
    });
  });

  describe("Authentication Controls & State in Header", () => {
    it("renders only Sign In control when unauthenticated, and Sign Up is absent", () => {
      renderWithStore(<Header />);

      expect(
        screen.getByRole("link", { name: /^sign in$/i })
      ).toHaveAttribute("href", "/sign-in");
      expect(
        screen.queryByRole("link", { name: /sign up/i })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: /create an account/i })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /^account$/i })
      ).not.toBeInTheDocument();
    });

    it("renders Account dropdown trigger with user initials when authenticated as customer", async () => {
      const user = userEvent.setup();
      renderWithStore(<Header />, (s) => {
        s.dispatch(
          setCredentials({
            id: "cust-1",
            name: "Somchai Saetang",
            email: "somchai@example.com",
            role: "customer",
          })
        );
      });

      // Desktop Account dropdown trigger
      const accountTrigger = screen.getByRole("button", {
        name: /^account$/i,
      });
      expect(accountTrigger).toBeInTheDocument();
      expect(accountTrigger).toHaveAttribute("aria-expanded", "false");
      expect(accountTrigger).toHaveTextContent("SS");

      // Sign In is hidden
      expect(
        screen.queryByRole("link", { name: /^sign in$/i })
      ).not.toBeInTheDocument();

      // Open dropdown
      await user.click(accountTrigger);
      expect(accountTrigger).toHaveAttribute("aria-expanded", "true");

      const menu = screen.getByRole("menu", { name: /account options/i });
      expect(menu).toBeInTheDocument();

      // Dashboard link -> /dashboard
      const dashboardLink = screen.getByRole("menuitem", { name: /dashboard/i });
      expect(dashboardLink).toHaveAttribute("href", "/dashboard");

      // My Profile link -> /dashboard/settings
      const profileLink = screen.getByRole("menuitem", { name: /my profile/i });
      expect(profileLink).toHaveAttribute("href", "/dashboard/settings");

      // Sign Out action is available inside menu
      expect(
        screen.getByRole("menuitem", { name: /sign out/i })
      ).toBeInTheDocument();
    });

    it("renders correct dropdown links for Admin role", async () => {
      const user = userEvent.setup();
      renderWithStore(<Header />, (s) => {
        s.dispatch(
          setCredentials({
            id: "admin-1",
            name: "Elena Rostova",
            email: "admin@phukettours.com",
            role: "admin",
          })
        );
      });

      const accountTrigger = screen.getByRole("button", { name: /^account$/i });
      await user.click(accountTrigger);

      expect(
        screen.getByRole("menuitem", { name: /dashboard/i })
      ).toHaveAttribute("href", "/dashboard/admin");

      expect(
        screen.getByRole("menuitem", { name: /my profile/i })
      ).toHaveAttribute("href", "/dashboard/admin/settings");
    });

    it("renders correct dropdown links for Staff role", async () => {
      const user = userEvent.setup();
      renderWithStore(<Header />, (s) => {
        s.dispatch(
          setCredentials({
            id: "staff-1",
            name: "David Staff",
            email: "staff@phukettours.com",
            role: "staff",
          })
        );
      });

      const accountTrigger = screen.getByRole("button", { name: /^account$/i });
      await user.click(accountTrigger);

      expect(
        screen.getByRole("menuitem", { name: /dashboard/i })
      ).toHaveAttribute("href", "/dashboard/staff");

      expect(
        screen.getByRole("menuitem", { name: /my profile/i })
      ).toHaveAttribute("href", "/dashboard/staff/settings");
    });

    it("renders correct dropdown links for Agent role", async () => {
      const user = userEvent.setup();
      renderWithStore(<Header />, (s) => {
        s.dispatch(
          setCredentials({
            id: "agent-1",
            name: "Alex Agent",
            email: "agent@phukettours.com",
            role: "agent",
          })
        );
      });

      const accountTrigger = screen.getByRole("button", { name: /^account$/i });
      await user.click(accountTrigger);

      expect(
        screen.getByRole("menuitem", { name: /dashboard/i })
      ).toHaveAttribute("href", "/dashboard/agent");

      expect(
        screen.getByRole("menuitem", { name: /my profile/i })
      ).toHaveAttribute("href", "/dashboard/agent/profile");
    });

    it("renders correct role navigation items in mobile drawer", async () => {
      const user = userEvent.setup();
      renderWithStore(<Header />, (s) => {
        s.dispatch(
          setCredentials({
            id: "agent-1",
            name: "Alex Agent",
            email: "agent@phukettours.com",
            role: "agent",
          })
        );
      });

      const mobileMenuButton = screen.getByRole("button", {
        name: /toggle navigation menu/i,
      });
      await user.click(mobileMenuButton);

      // Verify mobile drawer Dashboard & My Profile links
      const mobileDashboard = screen.getByRole("link", { name: /dashboard/i });
      expect(mobileDashboard).toHaveAttribute("href", "/dashboard/agent");

      const mobileProfile = screen.getByRole("link", { name: /my profile/i });
      expect(mobileProfile).toHaveAttribute("href", "/dashboard/agent/profile");

      // Verify Sign In is absent in mobile drawer when logged in
      expect(screen.queryByRole("link", { name: /^sign in$/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /create an account/i })).not.toBeInTheDocument();
    });

    it("executes logout action from account dropdown: clears Redux state and redirects to /sign-in", async () => {
      const user = userEvent.setup();
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        json: async () => ({
          success: true,
          message: "Logged out successfully",
          data: null,
        }),
        clone() {
          return this;
        },
      } as unknown as Response);

      const { store: activeStore } = renderWithStore(<Header />, (s) => {
        s.dispatch(
          setCredentials({
            id: "cust-1",
            name: "John Traveler",
            email: "john@example.com",
            role: "customer",
          })
        );
      });

      expect(selectIsAuthenticated(activeStore.getState())).toBe(true);

      const accountTrigger = screen.getByRole("button", { name: /^account$/i });
      await user.click(accountTrigger);

      const signOutButton = screen.getByRole("menuitem", { name: /sign out/i });
      await user.click(signOutButton);

      await waitFor(() => {
        expect(selectIsAuthenticated(activeStore.getState())).toBe(false);
        expect(mockPush).toHaveBeenCalledWith("/sign-in");
      });
    });

    it("resiliently clears Redux state and redirects even if logout network request fails", async () => {
      const user = userEvent.setup();
      globalThis.fetch = vi.fn().mockRejectedValue(new Error("Network failed"));

      const { store: activeStore } = renderWithStore(<Header />, (s) => {
        s.dispatch(
          setCredentials({
            id: "cust-1",
            name: "John Traveler",
            email: "john@example.com",
            role: "customer",
          })
        );
      });

      const accountTrigger = screen.getByRole("button", { name: /^account$/i });
      await user.click(accountTrigger);

      const signOutButton = screen.getByRole("menuitem", { name: /sign out/i });
      await user.click(signOutButton);

      await waitFor(() => {
        expect(selectIsAuthenticated(activeStore.getState())).toBe(false);
        expect(mockPush).toHaveBeenCalledWith("/sign-in");
      });
    });
  });
});
