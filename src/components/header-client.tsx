"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Bookmark,
  ChevronDown,
  Command,
  LayoutGrid,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Shield,
  User,
  X,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { CommandPalette } from "@/components/command-palette";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import type { SessionUser } from "@/lib/types";

const nav = [
  { href: "/explore", label: "Explore" },
  { href: "/topics", label: "Topics" },
  { href: "/about", label: "About" },
];

export function HeaderClient({
  user,
  unread,
}: {
  user: SessionUser | null;
  unread: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointer(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [menuOpen]);

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setMenuOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header className="site-header">
        <div className="shell header-inner">
          <Logo showTag />
          <nav className="site-nav" aria-label="Primary">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="nav-link"
                data-active={isActive(item.href)}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <button
              type="button"
              className="search-trigger"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search HATCH"
            >
              <Search size={14} />
              <span>Search the commons</span>
              <kbd className="kbd">
                <Command size={8} /> K
              </kbd>
            </button>
            <ThemeToggle />
            {user ? (
              <>
                <Link
                  href="/notifications"
                  className="icon-button"
                  aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
                  title="Notifications"
                >
                  <Bell size={16} />
                  {unread > 0 ? (
                    <span className="header-unread">{unread > 9 ? "9+" : unread}</span>
                  ) : null}
                </Link>
                <Link href="/submit" className="btn btn-primary btn-sm header-submit">
                  <Plus size={12} />
                  Submit
                </Link>
                <div className="header-user" ref={menuRef}>
                  <button
                    type="button"
                    className="avatar-button"
                    onClick={() => setMenuOpen((open) => !open)}
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                    aria-label="Account menu"
                  >
                    <Avatar
                      name={user.displayName}
                      src={user.avatarUrl}
                      size="sm"
                      sample={false}
                    />
                    <ChevronDown size={12} />
                  </button>
                  {menuOpen ? (
                    <div className="user-popover" role="menu">
                      <div className="user-popover-head">
                        <div className="user-popover-name">{user.displayName}</div>
                        <div className="user-popover-handle">@{user.username}</div>
                      </div>
                      <Link href={`/u/${user.username}`} className="menu-link" role="menuitem">
                        <User size={13} />
                        Your profile
                      </Link>
                      <Link href="/studio" className="menu-link" role="menuitem">
                        <LayoutGrid size={13} />
                        Studio
                      </Link>
                      <Link href="/saved" className="menu-link" role="menuitem">
                        <Bookmark size={13} />
                        Saved work
                      </Link>
                      <Link href="/notifications" className="menu-link" role="menuitem">
                        <Bell size={13} />
                        Notifications
                        {unread > 0 ? <span className="menu-badge">{unread}</span> : null}
                      </Link>
                      <Link href="/settings" className="menu-link" role="menuitem">
                        <Settings size={13} />
                        Settings
                      </Link>
                      {user.role === "admin" ? (
                        <>
                          <div className="menu-separator" />
                          <Link href="/admin" className="menu-link" role="menuitem">
                            <Shield size={13} />
                            Moderation
                          </Link>
                        </>
                      ) : null}
                      <div className="menu-separator" />
                      <button
                        type="button"
                        className="menu-button"
                        onClick={signOut}
                        disabled={signingOut}
                        role="menuitem"
                      >
                        <LogOut size={13} />
                        {signingOut ? "Signing out…" : "Sign out"}
                      </button>
                    </div>
                  ) : null}
                </div>
              </>
            ) : (
              <>
                <Link href="/login" className="nav-link header-login">
                  Log in
                </Link>
                <Link href="/signup" className="btn btn-primary btn-sm header-submit">
                  Join HATCH
                </Link>
              </>
            )}
            <button
              type="button"
              className="icon-button mobile-toggle"
              onClick={() => setDrawerOpen((open) => !open)}
              aria-expanded={drawerOpen}
              aria-label={drawerOpen ? "Close menu" : "Open menu"}
            >
              {drawerOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </div>
      </header>

      {drawerOpen ? (
        <div className="mobile-drawer" id="mobile-menu">
          <nav className="mobile-nav" aria-label="Mobile navigation">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="mobile-nav-link">
                <span>{item.label}</span>
                <span>↗</span>
              </Link>
            ))}
            {user ? (
              <>
                <Link href="/studio" className="mobile-nav-link">
                  <span>Studio</span>
                  <span>↗</span>
                </Link>
                <Link href="/saved" className="mobile-nav-link">
                  <span>Saved</span>
                  <span>↗</span>
                </Link>
                <Link href="/settings" className="mobile-nav-link">
                  <span>Settings</span>
                  <span>↗</span>
                </Link>
                {user.role === "admin" ? (
                  <Link href="/admin" className="mobile-nav-link">
                    <span>Moderation</span>
                    <span>↗</span>
                  </Link>
                ) : null}
              </>
            ) : null}
          </nav>
          <div className="mobile-drawer-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setDrawerOpen(false);
                setPaletteOpen(true);
              }}
            >
              <Search size={12} />
              Search
            </button>
            {user ? (
              <>
                <Link href="/submit" className="btn btn-primary">
                  <Plus size={12} />
                  Submit
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={signOut}
                  disabled={signingOut}
                  style={{ gridColumn: "1 / -1" }}
                >
                  <LogOut size={12} />
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="btn btn-secondary">
                  Log in
                </Link>
                <Link href="/signup" className="btn btn-primary">
                  Join HATCH
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
