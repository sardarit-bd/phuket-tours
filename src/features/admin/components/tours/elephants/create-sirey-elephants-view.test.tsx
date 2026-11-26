import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { CreateSireyElephantsView, CONTRACT_ELEPHANT_PROGRAMS, CONTRACT_SURCHARGE_ZONES } from "./create-sirey-elephants-view";
import * as adminApiModule from "@/features/admin/api/admin-api";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/dashboard/admin/tours/create-sirey-elephants",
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

describe("CreateSireyElephantsView Contract Alignment", () => {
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
    render(<CreateSireyElephantsView />);

    const backLink = screen.getByRole("link", { name: /Back to Tours Management/i });
    expect(backLink).toBeInTheDocument();
    expect(backLink).toHaveAttribute("href", "/dashboard/admin/tours");

    expect(screen.queryByText(/Back to Tour Type Selection/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Back to Tour Type Selection/i })).not.toBeInTheDocument();
  });

  it("renders editor header and links directly to Tours Management in edit mode", () => {
    render(<CreateSireyElephantsView tourId="tour-elephant-1" isEditMode={true} />);

    const backLink = screen.getByRole("link", { name: /Back to Tours Management/i });
    expect(backLink).toBeInTheDocument();
    expect(backLink).toHaveAttribute("href", "/dashboard/admin/tours");

    expect(screen.getByRole("heading", { level: 1, name: "Edit Sirey Elephants Sanctuary Package" })).toBeInTheDocument();
  });

  it("defines exactly the two contract programs with contract selling & net prices", () => {
    expect(CONTRACT_ELEPHANT_PROGRAMS).toHaveLength(2);

    const prog1 = CONTRACT_ELEPHANT_PROGRAMS[0];
    expect(prog1.name).toBe("Program 1: Feed and Care");
    expect(prog1.adultPrice).toBe(900);
    expect(prog1.childPrice).toBe(900);
    expect(prog1.netPriceAdult).toBe(600);
    expect(prog1.netPriceChild).toBe(600);
    expect(prog1.transferIncluded).toBe(false);

    const prog2 = CONTRACT_ELEPHANT_PROGRAMS[1];
    expect(prog2.name).toBe("Program 2: Feed and Bathe at the Private Beach");
    expect(prog2.adultPrice).toBe(2900);
    expect(prog2.childPrice).toBe(2500);
    expect(prog2.netPriceAdult).toBe(1500);
    expect(prog2.netPriceChild).toBe(1200);
    expect(prog2.transferIncluded).toBe(true);
  });

  it("defines the 8 contract surcharge zones with 250 THB/pax and min 2 pax", () => {
    expect(CONTRACT_SURCHARGE_ZONES).toHaveLength(8);
    const zoneNames = CONTRACT_SURCHARGE_ZONES.map((z) => z.zoneName);
    expect(zoneNames).toEqual([
      "Layan",
      "Paklok",
      "Yamu",
      "Ao Por",
      "Naithon",
      "Airport (HKT)",
      "Naiyang",
      "Maikhao",
    ]);

    CONTRACT_SURCHARGE_ZONES.forEach((zone) => {
      expect(zone.surchargeAmount).toBe(250);
      expect(zone.surchargeUnit).toBe("PER_PERSON");
      expect(zone.minPax).toBe(2);
    });
  });
});
