"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react";
import { mainNav, travelServicesNav, type TravelServiceItem } from "@/config/navigation";
import { useGetPublicTravelServicesQuery } from "@/features/travel-services/api/travel-services-api";
import { getTravelServiceIcon } from "@/features/travel-services/lib/travel-service-icons";
import { Button } from "@/components/ui/button";
import { Container } from "./container";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectCurrentUser,
  selectIsAuthenticated,
  clearCredentials,
} from "@/features/auth/slices/auth-slice";
import { useLogoutMutation } from "@/features/auth/api/auth-api";
import { baseApi } from "@/lib/api/base-api";
import { getInitials } from "@/features/auth/utils/avatar";

export function Header() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const rawPathname = usePathname();
  const pathname = rawPathname ?? "/";
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const [accountDropdownOpen, setAccountDropdownOpen] = React.useState(false);
  const accountDropdownRef = React.useRef<HTMLDivElement>(null);

  const [travelServicesDropdownOpen, setTravelServicesDropdownOpen] = React.useState(false);
  const travelServicesDropdownRef = React.useRef<HTMLDivElement>(null);
  const travelServicesTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const [mobileTravelServicesOpen, setMobileTravelServicesOpen] = React.useState(false);

  const handleTravelServicesMouseEnter = () => {
    if (travelServicesTimeoutRef.current) {
      clearTimeout(travelServicesTimeoutRef.current);
      travelServicesTimeoutRef.current = null;
    }
    setTravelServicesDropdownOpen(true);
  };

  const handleTravelServicesMouseLeave = () => {
    if (travelServicesTimeoutRef.current) {
      clearTimeout(travelServicesTimeoutRef.current);
    }
    travelServicesTimeoutRef.current = setTimeout(() => {
      setTravelServicesDropdownOpen(false);
    }, 150);
  };

  React.useEffect(() => {
    return () => {
      if (travelServicesTimeoutRef.current) {
        clearTimeout(travelServicesTimeoutRef.current);
      }
    };
  }, []);

  const user = useAppSelector(selectCurrentUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
  const {
    data: travelServicesResponse,
    isLoading: isTravelServicesLoading,
    isError: isTravelServicesError,
    isSuccess: isTravelServicesSuccess,
  } = useGetPublicTravelServicesQuery();

  const resolvedTravelServices = React.useMemo<TravelServiceItem[]>(() => {
    if (
      isTravelServicesLoading ||
      isTravelServicesError ||
      !isTravelServicesSuccess
    ) {
      return travelServicesNav;
    }
    const items = travelServicesResponse?.data;
    if (!Array.isArray(items)) {
      return travelServicesNav;
    }
    return items.map((service) => ({
      id: service.id,
      title: service.title,
      provider: service.provider,
      href: service.href,
      description: service.description,
      icon: service.icon,
    }));
  }, [
    isTravelServicesLoading,
    isTravelServicesError,
    isTravelServicesSuccess,
    travelServicesResponse,
  ]);

  const handleLogout = async () => {
    try {
      await logout().unwrap();
    } catch {
      // Resilient cleanup even if network fails or session was already invalid
    } finally {
      dispatch(clearCredentials());
      dispatch(baseApi.util.resetApiState());
      setAccountDropdownOpen(false);
      setMobileMenuOpen(false);
      router.push("/sign-in");
    }
  };

  // Close menus on click outside
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        accountDropdownRef.current &&
        !accountDropdownRef.current.contains(event.target as Node)
      ) {
        setAccountDropdownOpen(false);
      }
      if (
        travelServicesDropdownRef.current &&
        !travelServicesDropdownRef.current.contains(event.target as Node)
      ) {
        setTravelServicesDropdownOpen(false);
      }
    }
    if (accountDropdownOpen || travelServicesDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [accountDropdownOpen, travelServicesDropdownOpen]);

  // Handle escape key
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setAccountDropdownOpen(false);
        setTravelServicesDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const getDashboardDestination = (role?: string) => {
    switch (role) {
      case "admin":
        return "/dashboard/admin";
      case "staff":
        return "/dashboard/staff";
      case "agent":
        return "/dashboard/agent";
      case "customer":
      default:
        return "/dashboard";
    }
  };

  const getProfileDestination = (role?: string) => {
    switch (role) {
      case "admin":
        return "/dashboard/admin/settings";
      case "staff":
        return "/dashboard/staff/settings";
      case "agent":
        return "/dashboard/agent/profile";
      case "customer":
      default:
        return "/dashboard/settings";
    }
  };

  const dashboardHref = getDashboardDestination(user?.role);
  const profileHref = getProfileDestination(user?.role);
  const showBookNow =
    pathname !== "/tours" &&
    !pathname.startsWith("/tours/") &&
    pathname !== "/checkout" &&
    !pathname.startsWith("/checkout/");

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#E5EAED] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)] transition-all">
      <Container className="max-w-[1320px] lg:px-0 flex h-[var(--navbar-height,5rem)] items-center justify-between">
        {/* Left: Official Discover Phuket Tours Logo */}
        <Link
          href="/"
          className="inline-flex items-center shrink-0 transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
          aria-label="Discover Phuket Tours Homepage"
        >
          <Image
            src="/images/logo/Discover-PhuketTours-Logo.png"
            alt="Discover Phuket Tours"
            width={208}
            height={48}
            priority
            className="h-11 w-auto sm:h-12 object-contain"
          />
        </Link>

        {/* Center: Desktop Navigation */}
        <nav
          className="hidden lg:flex items-center gap-8 xl:gap-10"
          aria-label="Main Navigation"
        >
          {mainNav.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "text-[15px] font-medium transition-colors py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md",
                  isActive
                    ? "text-primary font-semibold"
                    : "text-[#263238] hover:text-primary"
                )}
              >
                {item.title}
              </Link>
            );
          })}

          {/* Travel Services Dropdown */}
          <div
            className="relative"
            ref={travelServicesDropdownRef}
            onMouseEnter={handleTravelServicesMouseEnter}
            onMouseLeave={handleTravelServicesMouseLeave}
          >
            <button
              type="button"
              onClick={() => {
                if (travelServicesTimeoutRef.current) {
                  clearTimeout(travelServicesTimeoutRef.current);
                  travelServicesTimeoutRef.current = null;
                }
                setTravelServicesDropdownOpen((prev) => !prev);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
                  if (!travelServicesDropdownOpen) {
                    e.preventDefault();
                    setTravelServicesDropdownOpen(true);
                  }
                }
              }}
              className={cn(
                "inline-flex items-center gap-1.5 text-[15px] font-medium transition-colors py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md cursor-pointer select-none",
                travelServicesDropdownOpen
                  ? "text-primary font-semibold"
                  : "text-[#263238] hover:text-primary"
              )}
              aria-expanded={travelServicesDropdownOpen}
              aria-haspopup="menu"
              aria-label="Travel Services"
            >
              <span>Travel Services</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-[#74818A] transition-transform duration-200",
                  travelServicesDropdownOpen && "rotate-180 text-primary"
                )}
                aria-hidden="true"
              />
            </button>

            {travelServicesDropdownOpen && (
              <div
                className="absolute left-0 top-full pt-1.5 z-50"
                onMouseEnter={handleTravelServicesMouseEnter}
                onMouseLeave={handleTravelServicesMouseLeave}
              >
                <div
                  role="menu"
                  aria-label="Travel Services options"
                  className="w-72 rounded-2xl border border-[#E5EAED] bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-150 focus:outline-none"
                >
                <div className="px-3 pt-2 pb-1.5 border-b border-[#E5EAED]/80 mb-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#74818A]">
                    Partner Travel Services
                  </p>
                </div>

                <div className="flex flex-col gap-1">
                  {resolvedTravelServices.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-[#74818A]">
                      No travel services available.
                    </div>
                  ) : (
                    resolvedTravelServices.map((service) => {
                      const IconComponent = getTravelServiceIcon(
                        service.icon ??
                          (service.category === "hotels-flights" ? "hotel" : "car")
                      );

                      return (
                        <a
                          key={service.id ?? service.provider}
                          href={service.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          role="menuitem"
                          onClick={() => setTravelServicesDropdownOpen(false)}
                          className="group flex items-start gap-3 rounded-xl p-2.5 transition-all hover:bg-[#FAFEFF] hover:border hover:border-primary/20 border border-transparent"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white mt-0.5">
                            <IconComponent className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-[#18282A] group-hover:text-primary transition-colors">
                                {service.title}
                              </span>
                              <span className="inline-flex items-center rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-[#74818A] group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                {service.provider}
                              </span>
                              <ExternalLink className="ml-auto h-3 w-3 text-[#74818A] opacity-60 group-hover:opacity-100 group-hover:text-primary transition-all" />
                            </div>
                            {service.description && (
                              <p className="text-[11px] text-[#74818A] line-clamp-1 mt-0.5">
                                {service.description}
                              </p>
                            )}
                          </div>
                        </a>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>

        {/* Right: Auth Controls & CTA */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Dynamic Desktop Auth Controls */}
          {isAuthenticated && user ? (
            <div className="relative hidden sm:block" ref={accountDropdownRef}>
              <button
                type="button"
                onClick={() => setAccountDropdownOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full border border-[#E5EAED] bg-[#FAFEFF] px-3.5 py-1.5 text-xs font-semibold text-[#18282A] hover:border-primary/40 hover:bg-primary/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer select-none"
                aria-expanded={accountDropdownOpen}
                aria-haspopup="menu"
                aria-label="Account"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name || "User"}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-primary text-[10px] font-bold">
                    {getInitials(user.name)}
                  </span>
                )}
                <span>Account</span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-[#74818A] transition-transform duration-200",
                    accountDropdownOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>

              {/* Desktop Account Dropdown Menu */}
              {accountDropdownOpen && (
                <div
                  role="menu"
                  aria-label="Account options"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E5EAED] bg-white p-1.5 shadow-lg animate-in fade-in zoom-in-95 duration-150 z-50 focus:outline-none"
                >
                  <div className="px-3 py-2 border-b border-[#E5EAED] mb-1">
                    <p className="text-xs font-semibold text-[#18282A] truncate">
                      {user.name}
                    </p>
                    <p className="text-[11px] text-[#74818A] truncate">
                      {user.email}
                    </p>
                  </div>

                  <Link
                    href={dashboardHref}
                    role="menuitem"
                    onClick={() => setAccountDropdownOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#263238] hover:bg-muted hover:text-primary transition-colors focus-visible:outline-none focus-visible:bg-muted"
                  >
                    <LayoutDashboard className="h-4 w-4 text-primary shrink-0" />
                    <span>Dashboard</span>
                  </Link>

                  <Link
                    href={profileHref}
                    role="menuitem"
                    onClick={() => setAccountDropdownOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#263238] hover:bg-muted hover:text-primary transition-colors focus-visible:outline-none focus-visible:bg-muted"
                  >
                    <User className="h-4 w-4 text-primary shrink-0" />
                    <span>My Profile</span>
                  </Link>

                  <div className="border-t border-[#E5EAED] my-1 pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      disabled={isLoggingOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer text-left focus-visible:outline-none focus-visible:bg-red-50 disabled:opacity-50"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center">
              <Link
                href="/sign-in"
                className="inline-flex items-center text-xs sm:text-sm font-semibold text-[#263238] hover:text-primary transition-colors px-3 py-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Sign In
              </Link>
            </div>
          )}

          {/* Book Now CTA Button */}
          {showBookNow && (
            <Button
              asChild
              size="default"
              className="hidden sm:inline-flex group rounded-full bg-primary hover:bg-primary-dark text-white font-medium px-5 sm:px-6 h-10 sm:h-11 text-sm shadow-sm transition-all items-center gap-2 cursor-pointer"
            >
              <Link href="/tours">
                <span>Book Now</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </Button>
          )}

          {/* Mobile hamburger menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#263238] hover:bg-muted lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>
        </div>
      </Container>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="border-b border-[#E5EAED] bg-white px-4 py-6 shadow-xl lg:hidden animate-in slide-in-from-top-2 duration-150">
          <nav className="flex flex-col space-y-2">
            {/* Authenticated user identity in mobile drawer */}
            {isAuthenticated && user && (
              <div className="flex items-center gap-3 rounded-xl border border-[#E5EAED] bg-[#FAFEFF] p-3 mb-2">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary font-bold text-sm">
                  {getInitials(user.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#18282A]">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-[#74818A]">{user.email}</p>
                </div>
              </div>
            )}

            {mainNav.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-[#263238] hover:bg-muted"
                  )}
                >
                  <span>{item.title}</span>
                </Link>
              );
            })}

            {/* Mobile Travel Services Accordion / Dropdown */}
            <div className="rounded-xl border border-[#E5EAED] overflow-hidden">
              <button
                type="button"
                onClick={() => setMobileTravelServicesOpen(!mobileTravelServicesOpen)}
                className="flex w-full items-center justify-between px-4 py-3 text-base font-medium text-[#263238] hover:bg-muted transition-colors"
                aria-expanded={mobileTravelServicesOpen}
                aria-label="Travel Services partners menu"
              >
                <span className="flex items-center gap-2">
                  <span>Travel Services</span>
                  <span className="text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                    Partners
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-[#74818A] transition-transform duration-200",
                    mobileTravelServicesOpen && "rotate-180 text-primary"
                  )}
                />
              </button>

              {mobileTravelServicesOpen && (
                <div className="bg-[#FAFEFF] px-3 py-2 space-y-1.5 border-t border-[#E5EAED]">
                  {resolvedTravelServices.length === 0 ? (
                    <div className="px-2 py-3 text-center text-xs text-[#74818A]">
                      No travel services available.
                    </div>
                  ) : (
                    resolvedTravelServices.map((service) => {
                      const IconComponent = getTravelServiceIcon(
                        service.icon ??
                          (service.category === "hotels-flights" ? "hotel" : "car")
                      );

                      return (
                        <a
                          key={service.id ?? service.provider}
                          href={service.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-white transition-colors border border-transparent hover:border-[#E5EAED]"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <IconComponent className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-semibold text-[#18282A]">
                                {service.title}
                              </span>
                              <span className="text-[10px] text-[#74818A] bg-slate-100 px-1.5 py-0.5 rounded-full">
                                {service.provider}
                              </span>
                            </div>
                            {service.description && (
                              <p className="text-xs text-[#74818A] truncate">
                                {service.description}
                              </p>
                            )}
                          </div>
                          <ExternalLink className="h-3.5 w-3.5 text-[#74818A] shrink-0" />
                        </a>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Mobile Auth Actions */}
            {isAuthenticated && user ? (
              <div className="pt-2 border-t border-[#E5EAED] flex flex-col gap-1">
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-[#263238] hover:bg-muted transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <LayoutDashboard className="h-5 w-5 text-primary" />
                    <span>Dashboard</span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#74818A]" />
                </Link>

                <Link
                  href={profileHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-[#263238] hover:bg-muted transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <User className="h-5 w-5 text-primary" />
                    <span>My Profile</span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#74818A]" />
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="flex w-full items-center gap-2.5 rounded-xl px-4 py-3 text-base font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer text-left disabled:opacity-50"
                >
                  <LogOut className="h-5 w-5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="pt-2 border-t border-[#E5EAED] flex flex-col gap-1">
                <Link
                  href="/sign-in"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-[#263238] hover:bg-muted transition-colors"
                >
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4 text-[#74818A]" />
                </Link>
              </div>
            )}

            {showBookNow && (
              <div className="pt-4 border-t border-[#E5EAED]">
                <Button asChild size="lg" className="w-full rounded-full">
                  <Link href="/tours" onClick={() => setMobileMenuOpen(false)}>
                    <span>Book Now</span>
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
