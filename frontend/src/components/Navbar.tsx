"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Menu, Sparkles, UserCheck, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/discover", label: "Discover" },
  { href: "/career-dna", label: "Career DNA" },
  { href: "/careerverse", label: "CareerVerse" },
  { href: "/constellation", label: "Constellation" },
  { href: "/explore", label: "Explore" },
  { href: "/stream-advisor", label: "Streams" },
  { href: "/my-space", label: "My Space" },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, logout } = useAuth();
  const headerRef = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    // Feature-detect Popover API before loading polyfill
    if (
      typeof HTMLElement !== "undefined" &&
      !Object.hasOwn(HTMLElement.prototype, "popover")
    ) {
      void import("@oddbird/popover-polyfill");
    }
  }, []);

  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const menu = menuRef.current;
    if (!header || !inner || !menu) return;

    let lastWidth = header.getBoundingClientRect().width;
    let rafId = 0;

    const measure = (forceInlineCheck = true) => {
      const currentlyWide = header.classList.contains("is-wide");
      const currentWidth = header.getBoundingClientRect().width;
      const grew = currentWidth > lastWidth;
      lastWidth = currentWidth;

      if (!currentlyWide && !grew && !forceInlineCheck) {
        return;
      }

      let wasOpen = false;
      try {
        wasOpen = menu.matches(":popover-open");
      } catch {
        wasOpen = menu.classList.contains(":popover-open");
      }

      header.classList.add("is-measuring");
      header.classList.add("is-wide");
      menu.removeAttribute("popover");

      const fits = inner.scrollWidth <= inner.clientWidth + 1;

      if (fits) {
        header.classList.add("is-wide");
        menu.removeAttribute("popover");
      } else {
        header.classList.remove("is-wide");
        menu.setAttribute("popover", "auto");
        if (wasOpen) {
          try {
            (menu as HTMLElement & { showPopover?: () => void }).showPopover?.();
          } catch {
            // ignore if not currently attachable
          }
        }
      }

      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        header.classList.remove("is-measuring");
      });
    };

    measure(true);

    const observer = new ResizeObserver(() => {
      const currentlyWide = header.classList.contains("is-wide");
      measure(currentlyWide);
    });

    observer.observe(header);
    observer.observe(menu);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [user]);

  const closeMenuIfPopover = () => {
    const menu = menuRef.current as
      | (HTMLUListElement & { hidePopover?: () => void })
      | null;
    if (!menu || headerRef.current?.classList.contains("is-wide")) return;
    try {
      menu.hidePopover?.();
    } catch {
      // ignore
    }
  };

  return (
    <header ref={headerRef} className="site-header">
      <div ref={innerRef} className="header-inner">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-950 no-underline group"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-amber-400 shadow-sm transition-transform group-hover:scale-105">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight">
            PATHFINDER
          </span>
        </Link>

        <nav className="site-nav flex items-center gap-3" aria-label="Primary">
          <button
            className="menu-button text-slate-800"
            type="button"
            popoverTarget="site-menu"
            popoverTargetAction="toggle"
            aria-controls="site-menu"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>Menu</span>
          </button>

          <ul ref={menuRef} id="site-menu" className="site-menu" popover="auto">
            {NAV_ITEMS.map((item) => {
              const isCurrent =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isCurrent ? "page" : undefined}
                    onClick={closeMenuIfPopover}
                  >
                    {item.label === "CareerVerse" && (
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    )}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-stone-100"
              >
                <UserCheck className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                <span>{user.name.split(" ")[0]}</span>
                {profile?.current_class && (
                  <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-900">
                    {profile.current_class}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white p-2 text-slate-600 hover:bg-stone-100 hover:text-slate-900"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
            >
              Get Started
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
