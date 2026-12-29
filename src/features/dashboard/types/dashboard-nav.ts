import * as React from "react";
import {
  LayoutDashboard,
  CalendarCheck,
  Heart,
  Settings,
  Compass,
  ClipboardList,
  Users,
  Sliders,
  Image as ImageIcon,
  Percent,
  Building2,
  CreditCard,
  Tag,
  UserCheck,
  Briefcase,
  Globe,
  Layers,
  Link2,
  MousePointerClick,
  Wallet,
  FileBarChart,
  Share2,
  History as HistoryIcon,
  MessageCircle,
  Landmark,
  Star,
  HelpCircle,
  BookOpen,
} from "lucide-react";

import type { PermissionId } from "@/features/admin/types/admin-permissions";

export interface DashboardNavSubItem {
  title: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: string;
  exact?: boolean;
  permission?: PermissionId | PermissionId[];
  adminOnly?: boolean;
}

export interface DashboardNavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  exact?: boolean;
  /** Optional uppercase sidebar section heading for logical grouping. */
  group?: string;
  /** Any one of these permissions grants visibility (admin always bypasses). */
  permission?: PermissionId | PermissionId[];
  /** Every one of these permissions is required for visibility (admin always bypasses). */
  permissions?: PermissionId[];
  adminOnly?: boolean;
  /** Collapsible child routes */
  children?: DashboardNavSubItem[];
}

export interface DashboardNavConfig {
  role: "user" | "admin" | "staff" | "agent" | "affiliate";
  roleLabel: string;
  portalTitle: string;
  items: DashboardNavItem[];
}

/**
 * Staff Overview requires only `reports.view`. `dashboard.view` is no longer
 * a mandatory Staff Portal entry permission; module access alone is sufficient.
 */
export const STAFF_OVERVIEW_PERMISSIONS: PermissionId[] = ["reports.view"];

const ADMIN_OVERVIEW_PERMISSIONS: PermissionId[] = ["reports.view"];

/**
 * Settings access is granted by `settings.view` or any of the
 * settings-management sub-permissions supported by the backend.
 */
export const SETTINGS_ACCESS_PERMISSIONS: PermissionId[] = [
  "settings.view",
  "settings.general.manage",
  "settings.payment.manage",
  "settings.webhook.manage",
  "settings.cloudinary.manage",
  "settings.smtp.manage",
];

export const userNavConfig: DashboardNavConfig = {
  role: "user",
  roleLabel: "User Portal",
  portalTitle: "My Phuket Experience",
  items: [
    {
      title: "Overview",
      href: "/dashboard",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      title: "My Bookings",
      href: "/dashboard/bookings",
      icon: CalendarCheck,
    },
    {
      title: "Messages",
      href: "/dashboard/messages",
      icon: MessageCircle,
    },
    {
      title: "Payment History",
      href: "/dashboard/payments",
      icon: CreditCard,
    },
    {
      title: "My Favorites",
      href: "/dashboard/favorites",
      icon: Heart,
    },
    {
      title: "Profile Settings",
      href: "/dashboard/settings",
      icon: Settings,
    },
  ],
};

export const adminNavConfig: DashboardNavConfig = {
  role: "admin",
  roleLabel: "Admin Portal",
  portalTitle: "PhuketTours Admin",
  items: [
    // OVERVIEW
    {
      title: "Dashboard",
      href: "/dashboard/admin",
      icon: LayoutDashboard,
      exact: true,
      group: "OVERVIEW",
      permissions: ADMIN_OVERVIEW_PERMISSIONS,
    },

    // OPERATIONS
    {
      title: "Tours Management",
      href: "/dashboard/admin/tours",
      icon: Compass,
      group: "OPERATIONS",
      permission: "tours.view",
    },
    {
      title: "Bookings Management",
      href: "/dashboard/admin/bookings",
      icon: ClipboardList,
      group: "OPERATIONS",
      permission: "bookings.view",
      children: [
        {
          title: "All Bookings",
          href: "/dashboard/admin/bookings",
          icon: Layers,
          exact: true,
        },
        {
          title: "Staff Bookings",
          href: "/dashboard/admin/bookings/staff",
          icon: UserCheck,
        },
        {
          title: "Agent Bookings",
          href: "/dashboard/admin/bookings/agents",
          icon: Briefcase,
        },
        {
          title: "Direct Bookings",
          href: "/dashboard/admin/bookings/direct",
          icon: Globe,
        },
        {
          title: "Operations Schedule",
          href: "/dashboard/admin/schedule",
          icon: CalendarCheck,
        },
      ],
    },
    {
      title: "Messages",
      href: "/dashboard/admin/messages",
      icon: MessageCircle,
      group: "OPERATIONS",
      permission: "bookings.view",
    },
    {
      title: "Media Library",
      href: "/dashboard/admin/media",
      icon: ImageIcon,
      group: "OPERATIONS",
      permission: "media.view",
    },

    // FINANCE
    {
      title: "Payments Management",
      href: "/dashboard/admin/payments",
      icon: CreditCard,
      group: "FINANCE",
      permission: "payments.view",
    },
    {
      title: "Commissions Management",
      href: "/dashboard/admin/commissions",
      icon: Percent,
      group: "FINANCE",
      adminOnly: true,
    },
    {
      title: "Accounting",
      href: "/dashboard/admin/accounting",
      icon: Landmark,
      group: "FINANCE",
      adminOnly: true,
    },

    // MARKETING & GROWTH
    {
      title: "Affiliate Management",
      href: "/dashboard/admin/affiliates",
      icon: Share2,
      group: "MARKETING & GROWTH",
      adminOnly: true,
      children: [
        {
          title: "Affiliate Overview",
          href: "/dashboard/admin/affiliates",
          icon: LayoutDashboard,
          exact: true,
        },
        {
          title: "Applications",
          href: "/dashboard/admin/affiliates/applications",
          icon: UserCheck,
        },
        {
          title: "All Affiliates",
          href: "/dashboard/admin/affiliates/all",
          icon: Users,
        },
        {
          title: "Commission Settings",
          href: "/dashboard/admin/affiliates/settings",
          icon: Percent,
        },
        {
          title: "Affiliate Bookings",
          href: "/dashboard/admin/affiliates/bookings",
          icon: ClipboardList,
        },
        {
          title: "Commission Ledger",
          href: "/dashboard/admin/affiliates/commissions",
          icon: Layers,
        },
        {
          title: "Payout Requests",
          href: "/dashboard/admin/affiliates/payouts",
          icon: Wallet,
        },
        {
          title: "Affiliate Reports",
          href: "/dashboard/admin/affiliates/reports",
          icon: FileBarChart,
        },
      ],
    },
    // CONTENT & SUPPORT
    {
      title: "Featured Tours",
      href: "/dashboard/admin/featured-tours",
      icon: Star,
      group: "CONTENT & SUPPORT",
      permission: "tours.view",
    },
    {
      title: "Homepage Categories",
      href: "/dashboard/admin/homepage-categories",
      icon: Layers,
      group: "CONTENT & SUPPORT",
      permission: "tours.view",
    },
    {
      title: "WhatsApp Management",
      href: "/dashboard/admin/whatsapp",
      icon: MessageCircle,
      group: "CONTENT & SUPPORT",
      permission: "settings.view",
    },
    {
      title: "FAQ Management",
      href: "/dashboard/admin/faq",
      icon: HelpCircle,
      group: "CONTENT & SUPPORT",
      adminOnly: true,
    },
    {
      title: "Travel Services",
      href: "/dashboard/admin/travel-services",
      icon: Globe,
      group: "CONTENT & SUPPORT",
      adminOnly: true,
    },

    // SYSTEM
    {
      title: "Users Management",
      href: "/dashboard/admin/users",
      icon: Users,
      group: "SYSTEM",
      permission: "users.view",
    },
    {
      title: "Settings",
      href: "/dashboard/admin/settings",
      icon: Sliders,
      group: "SYSTEM",
      permission: "settings.view",
    },
  ],
};

export const staffNavConfig: DashboardNavConfig = {
  role: "staff",
  roleLabel: "Staff Portal",
  portalTitle: "PhuketTours Staff",
  items: [
    {
      title: "Overview",
      href: "/dashboard/staff",
      icon: LayoutDashboard,
      exact: true,
      permissions: STAFF_OVERVIEW_PERMISSIONS,
    },
    {
      title: "Tours Management",
      href: "/dashboard/staff/tours",
      icon: Compass,
      permission: "tours.view",
    },
    {
      title: "Media Library",
      href: "/dashboard/staff/media",
      icon: ImageIcon,
      permission: "media.view",
    },
    {
      title: "Bookings Management",
      href: "/dashboard/staff/bookings",
      icon: ClipboardList,
      permission: "bookings.view",
      children: [
        {
          title: "My Bookings",
          href: "/dashboard/staff/bookings",
          icon: CalendarCheck,
          exact: true,
          permission: "bookings.view",
        },
        {
          title: "All Bookings",
          href: "/dashboard/staff/bookings/all",
          icon: Layers,
          permission: "bookings.view",
        },
      ],
    },
    {
      title: "Operations Schedule",
      href: "/dashboard/staff/schedule",
      icon: CalendarCheck,
      permission: "bookings.view",
    },
    {
      title: "Messages",
      href: "/dashboard/staff/messages",
      icon: MessageCircle,
      permission: "bookings.view",
    },
    {
      title: "Payments Management",
      href: "/dashboard/staff/payments",
      icon: CreditCard,
      permission: "payments.view",
    },
    {
      title: "Accounting",
      href: "/dashboard/admin/accounting",
      icon: Landmark,
      adminOnly: true,
    },
    {
      title: "Users Management",
      href: "/dashboard/staff/users",
      icon: Users,
      permission: "users.view",
    },
    {
      title: "Settings",
      href: "/dashboard/staff/settings",
      icon: Sliders,
      permissions: SETTINGS_ACCESS_PERMISSIONS,
    },
  ],
};

export const affiliateNavConfig: DashboardNavConfig = {
  role: "affiliate",
  roleLabel: "Affiliate Portal",
  portalTitle: "PhuketTours Affiliate Portal",
  items: [
    {
      title: "Overview",
      href: "/dashboard/affiliate",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      title: "My Affiliate Links",
      href: "/dashboard/affiliate/links",
      icon: Link2,
    },
    {
      title: "Click Analytics",
      href: "/dashboard/affiliate/clicks",
      icon: MousePointerClick,
    },
    {
      title: "Referred Bookings",
      href: "/dashboard/affiliate/bookings",
      icon: CalendarCheck,
    },
    {
      title: "Commission History",
      href: "/dashboard/affiliate/commissions",
      icon: Percent,
    },
    {
      title: "Payout Requests",
      href: "/dashboard/affiliate/payouts",
      icon: Wallet,
    },
    {
      title: "Payment Details",
      href: "/dashboard/affiliate/payment-details",
      icon: CreditCard,
    },
    {
      title: "Profile & Settings",
      href: "/dashboard/affiliate/profile",
      icon: Settings,
    },
    {
      title: "Customer Dashboard",
      href: "/dashboard",
      icon: Compass,
      exact: true,
    },
  ],
};

export const agentNavConfig: DashboardNavConfig = {
  role: "agent",
  roleLabel: "Agent Portal",
  portalTitle: "PhuketTours Agent Portal",
  items: [
    {
      title: "Overview",
      href: "/dashboard/agent",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      title: "My Bookings",
      href: "/dashboard/agent/bookings",
      icon: CalendarCheck,
    },
    {
      title: "My Commissions",
      href: "/dashboard/agent/commissions",
      icon: Percent,
    },
    {
      title: "Agency Profile",
      href: "/dashboard/agent/profile",
      icon: Building2,
    },
  ],
};

/**
 * Accurately determines if a navigation item is active based on the current pathname.
 * If item.exact is true, requires an exact match to avoid marking root overviews
 * active when navigating to nested subpages.
 */
export function isNavItemActive(pathname: string, item: DashboardNavItem | DashboardNavSubItem): boolean {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/**
 * Returns clean breadcrumb segments for topbar display.
 */
export function getBreadcrumbInfo(
  pathname: string,
  config: DashboardNavConfig
): { portal: string; current: string } {
  const activeItem = config.items.find((item) => isNavItemActive(pathname, item));
  return {
    portal: config.roleLabel,
    current: activeItem?.title ?? "Dashboard",
  };
}

export interface StaffAdminRouteRule {
  href: string;
  permissions: PermissionId[];
  adminOnly?: boolean;
  exact?: boolean;
}

/**
 * Authoritative Staff routing table for the admin portal.
 *
 * Unknown admin routes are intentionally absent so that they default-deny.
 * Action-only permissions (for example tours.create) never grant module entry.
 */
export const staffAdminRouteRules: StaffAdminRouteRule[] = [
  {
    href: "/dashboard/staff",
    permissions: STAFF_OVERVIEW_PERMISSIONS,
    exact: true,
  },
  { href: "/dashboard/staff/tours/create", permissions: ["tours.view", "tours.create"] },
  { href: "/dashboard/staff/tours/create-standard", permissions: ["tours.view", "tours.create"] },
  { href: "/dashboard/staff/tours/create-aquathrill", permissions: ["tours.view", "tours.create"] },
  { href: "/dashboard/staff/tours/create-jetski", permissions: ["tours.view", "tours.create"] },
  { href: "/dashboard/staff/tours/create-sirey-elephants", permissions: ["tours.view", "tours.create"] },
  { href: "/dashboard/staff/tours/edit-standard", permissions: ["tours.view", "tours.edit"] },
  { href: "/dashboard/staff/tours/edit-aquathrill", permissions: ["tours.view", "tours.edit"] },
  { href: "/dashboard/staff/tours/edit-jetski", permissions: ["tours.view", "tours.edit"] },
  { href: "/dashboard/staff/tours/edit-sirey-elephants", permissions: ["tours.view", "tours.edit"] },
  { href: "/dashboard/staff/tours", permissions: ["tours.view"] },
  { href: "/dashboard/staff/media", permissions: ["media.view"] },
  { href: "/dashboard/staff/bookings/all", permissions: ["bookings.view"] },
  { href: "/dashboard/staff/bookings", permissions: ["bookings.view"] },
  { href: "/dashboard/staff/schedule", permissions: ["bookings.view"] },
  { href: "/dashboard/staff/messages", permissions: ["bookings.view"] },
  { href: "/dashboard/staff/payments", permissions: ["payments.view"] },
  {
    // Commissions is Admin-only and is not present in the Staff portal, so the
    // rule is absent from the staff allow-list (unknown staff routes default-deny).
    href: "/dashboard/staff/commissions",
    permissions: [],
    adminOnly: true,
  },
  { href: "/dashboard/staff/users", permissions: ["users.view"] },
  {
    href: "/dashboard/staff/settings",
    permissions: SETTINGS_ACCESS_PERMISSIONS,
  },
];

export function isAdminPortalPath(pathname: string): boolean {
  return pathname === "/dashboard/admin" || pathname.startsWith("/dashboard/admin/");
}

/**
 * True when the pathname is inside the Staff Portal (/dashboard/staff*).
 * The Staff portal mirrors the Admin portal's module set but is addressed at
 * its own URL prefix so Staff URLs never read "/dashboard/admin".
 */
export function isStaffPortalPath(pathname: string): boolean {
  return (
    pathname === "/dashboard/staff" || pathname.startsWith("/dashboard/staff/")
  );
}

export function hasAllPermissions(
  granted: readonly string[],
  required: readonly PermissionId[]
): boolean {
  return required.every((permission) => granted.includes(permission));
}

export function getStaffAdminRouteRule(
  pathname: string
): StaffAdminRouteRule | undefined {
  return staffAdminRouteRules.find((rule) =>
    rule.exact
      ? pathname === rule.href
      : pathname === rule.href || pathname.startsWith(`${rule.href}/`)
  );
}

/**
 * Staff may enter a known staff-portal route only when every permission
 * listed for it is granted. Commissions is admin-only and all unknown routes
 * default-deny. `hasAllPermissions` returns true for an empty required list,
 * but the `adminOnly` flag is checked separately, so that case is handled.
 */
export function canAccessStaffAdminRoute(
  pathname: string,
  granted: readonly string[]
): boolean {
  const rule = getStaffAdminRouteRule(pathname);
  if (!rule || rule.adminOnly) return false;
  return hasAllPermissions(granted, rule.permissions);
}

/**
 * Returns the first module a Staff member can enter, in navigation order.
 * Overview is excluded because it is an analytics landing page, not a module.
 */
export function getFirstPermittedModule(
  granted: readonly string[]
): string | null {
  for (const item of staffNavConfig.items) {
    if (item.href === "/dashboard/staff" || item.adminOnly) continue;
    if (item.permissions && !hasAllPermissions(granted, item.permissions)) {
      continue;
    }
    if (item.permission) {
      const required = Array.isArray(item.permission)
        ? item.permission
        : [item.permission];
      if (!required.some((permission) => granted.includes(permission))) {
        continue;
      }
    }
    return item.href;
  }
  return null;
}

export function canViewStaffOverview(granted: readonly string[]): boolean {
  return hasAllPermissions(granted, STAFF_OVERVIEW_PERMISSIONS);
}
